import { useCallback, useEffect, useState } from 'react';
import {
  loadVoiceSettings,
  saveVoiceSettings,
  voiceEngine,
} from '@/services/voiceService';
import type { AvailableVoice, VoiceSettings } from '@/types/voice';

export function useVoice() {
  const [settings, setSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<AvailableVoice[]>(() => voiceEngine.getVoices());

  useEffect(() => {
    const unsubscribe = voiceEngine.subscribe(() => {
      setVoices([...voiceEngine.getVoices()]);
    });
    void voiceEngine.refreshVoices();
    return unsubscribe;
  }, []);

  const updateSettings = useCallback((patch: Partial<VoiceSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveVoiceSettings(next);
      if (next.muted) {
        voiceEngine.stop();
      }
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveVoiceSettings(next);
      if (next.muted) {
        voiceEngine.stop();
      }
      return next;
    });
  }, []);

  const announce = useCallback(
    (num: number, key: string, forceRepeat = false) => {
      return voiceEngine.announceNumber(num, settings, key, forceRepeat);
    },
    [settings],
  );

  const announceWinner = useCallback(
    (message: string) => {
      voiceEngine.announceWinner(message, settings);
    },
    [settings],
  );

  const testVoice = useCallback(() => {
    voiceEngine.testVoice(settings);
  }, [settings]);

  const stopVoice = useCallback(() => {
    voiceEngine.stop();
  }, []);

  const resetGuard = useCallback(() => {
    voiceEngine.resetAnnouncementGuard();
  }, []);

  const teluguVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('te'));
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));

  return {
    settings,
    updateSettings,
    toggleMute,
    announce,
    announceWinner,
    testVoice,
    stopVoice,
    resetGuard,
    isSupported: voiceEngine.isSupported(),
    hasTeluguVoice: teluguVoices.length > 0,
    teluguVoices,
    englishVoices,
  };
}
