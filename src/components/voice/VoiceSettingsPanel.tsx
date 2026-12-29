import React from 'react';
import { AlertTriangle, PlayCircle, Volume2, VolumeX } from 'lucide-react';
import type { AvailableVoice, VoiceMode, VoiceSettings } from '@/types/voice';

interface VoiceSettingsPanelProps {
  settings: VoiceSettings;
  isSupported: boolean;
  hasTeluguVoice: boolean;
  teluguVoices: AvailableVoice[];
  englishVoices: AvailableVoice[];
  onChange: (patch: Partial<VoiceSettings>) => void;
  onTest: () => void;
}

const MODES: Array<{ id: VoiceMode; label: string; sample: string }> = [
  { id: 'te-en', label: 'Telugu + English', sample: 'ఇరవై ఐదు • Twenty Five' },
  { id: 'te', label: 'Telugu Only', sample: 'ఇరవై ఐదు' },
  { id: 'en', label: 'English Only', sample: 'Twenty Five' },
];

export const VoiceSettingsPanel: React.FC<VoiceSettingsPanelProps> = ({
  settings,
  isSupported,
  hasTeluguVoice,
  teluguVoices,
  englishVoices,
  onChange,
  onTest,
}) => {
  return (
    <div className="space-y-4">
      {!isSupported && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-950/60 p-3 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            Text-to-speech is not supported in this browser. Called numbers will still be
            highlighted visually in both Telugu and English.
          </p>
        </div>
      )}

      {isSupported && !hasTeluguVoice && (settings.mode === 'te' || settings.mode === 'te-en') && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-950/60 p-3 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            No native Telugu (te-IN) voice was detected on this device/browser. Telugu text is
            still displayed on screen, and English/transliterated fallback will be spoken instead.
            Install the Telugu voice pack in Android/Windows Speech settings for native Telugu audio.
          </p>
        </div>
      )}

      {/* Language mode */}
      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-saffron-300">
          Announcement Language
        </label>
        <div className="grid gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ mode: m.id })}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                settings.mode === m.id
                  ? 'border-saffron-400 bg-saffron-500/20 text-saffron-100'
                  : 'border-saffron-400/20 bg-maroon-950/60 text-parchment-200/80 hover:border-saffron-400/40'
              }`}
            >
              <span className="text-sm font-bold">{m.label}</span>
              <span className="font-telugu text-xs text-saffron-200/90">{m.sample}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mute & Classic call toggles */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange({ muted: !settings.muted })}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
            settings.muted
              ? 'border-rose-400/50 bg-rose-950/70 text-rose-200'
              : 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
          }`}
        >
          {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          {settings.muted ? 'Voice Muted' : 'Voice Active'}
        </button>

        <button
          type="button"
          onClick={() => onChange({ includeClassicCall: !settings.includeClassicCall })}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
            settings.includeClassicCall
              ? 'border-saffron-400 bg-saffron-500/20 text-saffron-100'
              : 'border-saffron-400/20 bg-maroon-950/60 text-parchment-200/75'
          }`}
        >
          Classic Calls: {settings.includeClassicCall ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Speech Rate */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-saffron-300">Speech Speed</span>
          <span className="font-mono font-semibold text-parchment-100">
            {settings.rate.toFixed(2)}x
          </span>
        </div>
        <input
          type="range"
          min={0.7}
          max={1.25}
          step={0.05}
          value={settings.rate}
          onChange={(e) => onChange({ rate: Number(e.target.value) })}
          className="w-full accent-saffron-400"
        />
      </div>

      {/* Voice selectors */}
      {teluguVoices.length > 0 && (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-saffron-300">
            Telugu Voice
          </label>
          <select
            value={settings.preferredTeluguVoiceURI}
            onChange={(e) => onChange({ preferredTeluguVoiceURI: e.target.value })}
            className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3 py-2.5 text-xs text-parchment-50 outline-none focus:border-saffron-400"
          >
            <option value="">Auto-detect Telugu voice</option>
            {teluguVoices.map((v) => (
              <option key={v.uri} value={v.uri}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>
      )}

      {englishVoices.length > 0 && (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-saffron-300">
            English Voice
          </label>
          <select
            value={settings.preferredEnglishVoiceURI}
            onChange={(e) => onChange({ preferredEnglishVoiceURI: e.target.value })}
            className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3 py-2.5 text-xs text-parchment-50 outline-none focus:border-saffron-400"
          >
            <option value="">Auto-detect English voice</option>
            {englishVoices.map((v) => (
              <option key={v.uri} value={v.uri}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>
      )}

      <button
        type="button"
        onClick={onTest}
        disabled={!isSupported}
        className="gold-button flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold transition disabled:opacity-45"
      >
        <PlayCircle className="h-4 w-4" />
        Test Voice — Number 25 (ఇరవై ఐదు)
      </button>
    </div>
  );
};
