import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { getNumberName } from '@/core/numberNames';
import type { AvailableVoice, VoiceSettings } from '@/types/voice';

const SETTINGS_KEY = 'tambola_voice_settings_v1';

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  mode: 'te-en',
  muted: false,
  rate: 0.92,
  includeClassicCall: false,
  preferredTeluguVoiceURI: '',
  preferredEnglishVoiceURI: '',
};

interface SpeechSegment {
  text: string;
  lang: string;
  rate: number;
  voiceURI?: string;
}

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    return { ...DEFAULT_VOICE_SETTINGS, ...(JSON.parse(raw) as Partial<VoiceSettings>) };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

class TambolaVoiceEngine {
  private isNativeAndroid = Capacitor.isNativePlatform();
  private queue: SpeechSegment[] = [];
  private isSpeaking = false;
  private generationToken = 0;
  private lastAnnouncedKey: string | null = null;
  private voicesCache: AvailableVoice[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    if (!this.isNativeAndroid && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.refreshVoices();
      });
    } else if (this.isNativeAndroid) {
      void this.refreshVoices();
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  isSupported(): boolean {
    if (this.isNativeAndroid) return true;
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  async refreshVoices(): Promise<AvailableVoice[]> {
    if (this.isNativeAndroid) {
      try {
        const result = await TextToSpeech.getSupportedVoices();
        this.voicesCache = (result.voices || []).map((v) => ({
          uri: v.voiceURI || v.name,
          name: v.name,
          lang: v.lang,
          localService: v.localService ?? true,
        }));
      } catch {
        this.voicesCache = [];
      }
      this.emit();
      return this.voicesCache;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return [];
    }

    const raw = window.speechSynthesis.getVoices();
    this.voicesCache = raw.map((v) => ({
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    }));
    this.emit();
    return this.voicesCache;
  }

  getVoices(): AvailableVoice[] {
    return this.voicesCache;
  }

  getTeluguVoices(): AvailableVoice[] {
    return this.voicesCache.filter((v) => v.lang.toLowerCase().startsWith('te'));
  }

  getEnglishVoices(): AvailableVoice[] {
    return this.voicesCache.filter((v) => v.lang.toLowerCase().startsWith('en'));
  }

  hasTeluguVoice(): boolean {
    return this.getTeluguVoices().length > 0;
  }

  resetAnnouncementGuard(): void {
    this.lastAnnouncedKey = null;
  }

  stop(): void {
    this.generationToken += 1;
    this.queue = [];
    this.isSpeaking = false;

    if (this.isNativeAndroid) {
      void TextToSpeech.stop().catch(() => undefined);
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors
      }
    }
  }

  /**
   * Announces a picked number exactly once per announcementKey (e.g. "round1-25").
   * Use forceRepeat = true for the "Repeat Last Number" button.
   */
  announceNumber(
    number: number,
    settings: VoiceSettings,
    announcementKey: string,
    forceRepeat = false,
  ): boolean {
    if (settings.muted || !this.isSupported()) return false;
    if (!forceRepeat && this.lastAnnouncedKey === announcementKey) {
      return false;
    }
    this.lastAnnouncedKey = announcementKey;

    const info = getNumberName(number);
    const segments: SpeechSegment[] = [];
    const teluguAvailable = this.hasTeluguVoice();

    if (settings.mode === 'te' || settings.mode === 'te-en') {
      if (teluguAvailable) {
        segments.push({
          text: info.telugu,
          lang: 'te-IN',
          rate: Math.max(0.7, Math.min(1.15, settings.rate)),
          voiceURI: settings.preferredTeluguVoiceURI || undefined,
        });
      } else if (settings.mode === 'te') {
        // Graceful fallback: speak transliterated Telugu with Indian English voice if Telugu TTS is missing
        segments.push({
          text: info.teluguTranslit,
          lang: 'en-IN',
          rate: Math.max(0.75, Math.min(1.15, settings.rate)),
          voiceURI: settings.preferredEnglishVoiceURI || undefined,
        });
      }
    }

    if (settings.mode === 'en' || settings.mode === 'te-en') {
      const englishText = settings.includeClassicCall
        ? `${info.classicCall}. ${info.english}`
        : info.english;
      segments.push({
        text: englishText,
        lang: 'en-IN',
        rate: Math.max(0.75, Math.min(1.25, settings.rate)),
        voiceURI: settings.preferredEnglishVoiceURI || undefined,
      });
    }

    if (segments.length === 0) return false;

    // Stop any previous utterance to prevent overlapping speech
    this.stop();
    const token = this.generationToken;
    this.queue = segments;
    void this.drainQueue(token);
    return true;
  }

  announceWinner(message: string, settings: VoiceSettings): void {
    if (settings.muted || !this.isSupported()) return;
    this.stop();
    const token = this.generationToken;
    this.queue = [
      {
        text: message,
        lang: 'en-IN',
        rate: 0.98,
        voiceURI: settings.preferredEnglishVoiceURI || undefined,
      },
    ];
    void this.drainQueue(token);
  }

  testVoice(settings: VoiceSettings): void {
    this.announceNumber(25, { ...settings, muted: false }, `test-${Date.now()}`, true);
  }

  private async drainQueue(token: number): Promise<void> {
    if (this.isSpeaking) return;
    this.isSpeaking = true;

    try {
      while (this.queue.length > 0 && token === this.generationToken) {
        const segment = this.queue.shift()!;
        await this.speakSegment(segment, token);
        if (this.queue.length > 0 && token === this.generationToken) {
          await new Promise((resolve) => setTimeout(resolve, 220));
        }
      }
    } finally {
      if (token === this.generationToken) {
        this.isSpeaking = false;
      }
    }
  }

  private async speakSegment(segment: SpeechSegment, token: number): Promise<void> {
    if (token !== this.generationToken) return;

    if (this.isNativeAndroid) {
      try {
        await TextToSpeech.speak({
          text: segment.text,
          lang: segment.lang,
          rate: segment.rate,
          pitch: 1.0,
          volume: 1.0,
          category: 'ambient',
        });
      } catch {
        // Fallback: retry with en-US if te-IN not available on Android TTS engine
        if (segment.lang.startsWith('te')) {
          try {
            await TextToSpeech.speak({
              text: segment.text,
              lang: 'en-IN',
              rate: segment.rate,
            });
          } catch {
            // silent graceful fail
          }
        }
      }
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    await new Promise<void>((resolve) => {
      try {
        const utterance = new SpeechSynthesisUtterance(segment.text);
        utterance.lang = segment.lang;
        utterance.rate = segment.rate;
        utterance.pitch = 1;

        const allVoices = window.speechSynthesis.getVoices();
        let chosen: SpeechSynthesisVoice | undefined;
        if (segment.voiceURI) {
          chosen = allVoices.find((v) => v.voiceURI === segment.voiceURI);
        }
        if (!chosen) {
          chosen =
            allVoices.find((v) => v.lang.toLowerCase() === segment.lang.toLowerCase()) ||
            allVoices.find((v) =>
              v.lang.toLowerCase().startsWith(segment.lang.slice(0, 2).toLowerCase()),
            );
        }
        if (chosen) {
          utterance.voice = chosen;
          utterance.lang = chosen.lang;
        }

        const safetyTimer = window.setTimeout(resolve, 5500);
        const done = () => {
          window.clearTimeout(safetyTimer);
          resolve();
        };
        utterance.onend = done;
        utterance.onerror = done;

        window.speechSynthesis.speak(utterance);
      } catch {
        resolve();
      }
    });
  }
}

export const voiceEngine = new TambolaVoiceEngine();
