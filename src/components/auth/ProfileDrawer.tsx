import React, { useState } from 'react';
import { History, LogIn, LogOut, Save, Trash2, Trophy } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { AVATAR_COLORS, formatRelativeTime, getInitials, validateDisplayName } from '@/core/roomUtils';
import type { GameHistoryEntry, PlayerProfile, PlayerStats } from '@/types/auth';

interface ProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  stats: PlayerStats;
  history: GameHistoryEntry[];
  isAuthenticated: boolean;
  isFirebaseConfigured: boolean;
  onOpenAuth: () => void;
  onLogout: () => Promise<void>;
  onSaveProfile: (displayName: string, avatarColor: string) => Promise<void>;
  onClearLocalHistory: () => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  open,
  onClose,
  profile,
  stats,
  history,
  isAuthenticated,
  isFirebaseConfigured,
  onOpenAuth,
  onLogout,
  onSaveProfile,
  onClearLocalHistory,
}) => {
  const [name, setName] = useState(profile.displayName);
  const [color, setColor] = useState(profile.avatarColor);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  React.useEffect(() => {
    if (open) {
      setName(profile.displayName);
      setColor(profile.avatarColor);
      setError(null);
      setSaved(false);
    }
  }, [open, profile]);

  const handleSave = async () => {
    const err = validateDisplayName(name);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    await onSaveProfile(name, color);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Player Profile & History"
      subtitle={
        isFirebaseConfigured && isAuthenticated
          ? profile.isGuest
            ? 'Signed in as Firebase Guest'
            : profile.email || 'Signed in with Email'
          : 'Playing locally in Guest / Offline mode'
      }
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        {/* Profile Editor */}
        <div className="rounded-2xl border border-saffron-400/20 bg-maroon-950/60 p-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-lg font-extrabold text-white ring-2 ring-saffron-300/60"
              style={{ backgroundColor: color }}
            >
              {getInitials(name)}
            </div>
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-saffron-300">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                className="w-full rounded-lg border border-saffron-400/30 bg-maroon-900 px-3 py-1.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {AVATAR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                className={`h-6 w-6 rounded-full transition ${
                  color === hex ? 'scale-110 ring-2 ring-saffron-200' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Choose avatar color ${hex}`}
              />
            ))}
          </div>

          {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleSave()}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition"
            >
              <Save className="h-3.5 w-3.5" />
              {saved ? 'Saved!' : 'Save Profile'}
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-950/60 px-4 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-900/60"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="maroon-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Register
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'Played', value: stats.gamesPlayed, color: 'text-saffron-200' },
            { label: 'Games Won', value: stats.gamesWon, color: 'text-emerald-300' },
            { label: 'Claims', value: stats.totalClaims, color: 'text-saffron-300' },
            { label: 'Full House', value: stats.fullHouseWins, color: 'text-amber-300' },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-saffron-400/20 bg-maroon-950/65 p-3 text-center"
            >
              <p className={`font-display text-xl font-extrabold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-parchment-200/60">
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* History */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-saffron-200">
              <History className="h-4 w-4 text-saffron-400" />
              Game History
            </h3>
            {history.length > 0 && !isAuthenticated && (
              <button
                type="button"
                onClick={onClearLocalHistory}
                className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:underline"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="rounded-xl border border-saffron-400/15 bg-maroon-950/45 py-6 text-center text-xs text-parchment-200/60">
              No games recorded yet. Play a round to build your history!
            </p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-saffron-400/15 bg-maroon-950/60 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-bold capitalize text-parchment-50">
                      {item.patternsWon.length > 0 && (
                        <Trophy className="h-3.5 w-3.5 text-saffron-400" />
                      )}
                      {item.roomName || `${item.mode} Mode`}
                    </p>
                    <p className="text-[11px] text-parchment-200/65">
                      {formatRelativeTime(item.playedAt)} • {item.calledCount} calls
                      {item.totalPlayers > 1 ? ` • ${item.totalPlayers} players` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.patternsWon.length > 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-maroon-800 text-parchment-200/70'
                    }`}
                  >
                    {item.patternsWon.length > 0 ? `${item.patternsWon.length} Win` : 'Played'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
