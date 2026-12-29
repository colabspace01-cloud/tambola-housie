import React from 'react';
import { ArrowLeft, User, Volume2, VolumeX } from 'lucide-react';
import { getInitials } from '@/core/roomUtils';
import type { PlayerProfile } from '@/types/auth';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenVoice: () => void;
  onOpenProfile: () => void;
  profile: PlayerProfile;
  isFirebaseConfigured: boolean;
  isAuthenticated: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'TAMBOLA',
  subtitle = 'Traditional Housie',
  showBack = false,
  onBack,
  muted,
  onToggleMute,
  onOpenVoice,
  onOpenProfile,
  profile,
  isFirebaseConfigured,
  isAuthenticated,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-saffron-500/70 bg-gradient-to-r from-[#6e0f1e] via-[#8b1528] to-[#6e0f1e] shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-saffron-400/30 bg-maroon-900/80 text-saffron-200 transition hover:bg-maroon-800"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-saffron-300 via-saffron-500 to-saffron-700 font-display text-sm font-extrabold text-maroon-950 shadow-gold ring-1 ring-saffron-200">
              90
            </div>
          )}
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-bold tracking-wider text-saffron-200 sm:text-lg">
              {title}
            </h1>
            <p className="truncate text-[11px] font-medium text-parchment-200/70">{subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              muted
                ? 'border-rose-400/40 bg-rose-950/70 text-rose-200'
                : 'border-saffron-400/30 bg-maroon-900/80 text-saffron-200 hover:bg-maroon-800'
            }`}
            title={muted ? 'Unmute Voice' : 'Mute Voice'}
            aria-label={muted ? 'Unmute voice announcements' : 'Mute voice announcements'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenVoice}
            className="hidden h-9 items-center gap-1.5 rounded-xl border border-saffron-400/30 bg-maroon-900/80 px-3 text-xs font-semibold text-saffron-100 transition hover:bg-maroon-800 sm:inline-flex"
          >
            <span className="font-telugu">తెలుగు</span>
            <span className="opacity-50">/</span>
            <span>EN</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="flex h-9 items-center gap-2 rounded-xl border border-saffron-400/30 bg-maroon-900/80 pl-1.5 pr-2.5 text-xs font-semibold text-parchment-50 transition hover:bg-maroon-800"
            aria-label="Open player profile and history"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold text-white shadow-inner"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {getInitials(profile.displayName) || <User className="h-3.5 w-3.5" />}
            </span>
            <span className="hidden max-w-[100px] truncate sm:inline">{profile.displayName}</span>
            <span
              className={`h-2 w-2 rounded-full ${
                isFirebaseConfigured && isAuthenticated ? 'bg-emerald-400' : 'bg-saffron-400/70'
              }`}
              title={
                isFirebaseConfigured && isAuthenticated
                  ? 'Signed in to Firebase'
                  : 'Local / Guest mode'
              }
            />
          </button>
        </div>
      </div>
    </header>
  );
};
