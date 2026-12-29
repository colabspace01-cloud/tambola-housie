import React, { useState } from 'react';
import { KeyRound, Loader2, Lock, LogIn, Plus } from 'lucide-react';
import { FirebaseSetupNotice } from '@/components/setup/FirebaseSetupNotice';
import { createOnlineRoom, joinOnlineRoom } from '@/services/roomService';
import {
  isValidRoomId,
  sanitizeRoomId,
  validateRoomName,
  validateRoomPassword,
} from '@/core/roomUtils';
import type { PlayerProfile } from '@/types/auth';
import type { PickerSpeedSeconds } from '@/types/tambola';

interface FriendsRoomViewProps {
  isFirebaseConfigured: boolean;
  isAuthenticated: boolean;
  profile: PlayerProfile;
  onRequireAuth: () => void;
  onEnterRoom: (roomId: string, hostPasswordOnce?: string) => void;
}

export const FriendsRoomView: React.FC<FriendsRoomViewProps> = ({
  isFirebaseConfigured,
  isAuthenticated,
  profile,
  onRequireAuth,
  onEnterRoom,
}) => {
  const [createName, setCreateName] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [speed, setSpeed] = useState<PickerSpeedSeconds>(4);
  const [joinId, setJoinId] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isFirebaseConfigured) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <FirebaseSetupNotice />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="gold-frame rounded-3xl p-8">
          <Lock className="mx-auto h-12 w-12 text-saffron-400" />
          <h2 className="mt-3 font-display text-xl font-bold text-saffron-200">
            Sign In for Friends Rooms
          </h2>
          <p className="mt-2 text-xs text-parchment-200/75">
            Create or join password-protected private Tambola rooms with up to 10 friends.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="gold-button mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold"
          >
            <LogIn className="h-4 w-4" />
            Sign In / Guest
          </button>
        </div>
      </div>
    );
  }

  const handleCreatePrivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = createName.trim() || `${profile.displayName}'s Friends Room`;
    const nameErr = validateRoomName(targetName);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    if (customPassword.trim().length > 0) {
      const pwErr = validateRoomPassword(customPassword);
      if (pwErr) {
        setError(pwErr);
        return;
      }
    }

    setError(null);
    setBusy('create');
    try {
      const res = await createOnlineRoom({
        name: targetName,
        visibility: 'private',
        password: customPassword.trim() || undefined,
        intervalSeconds: speed,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
      });
      onEnterRoom(res.roomId, res.generatedPassword);
    } catch (e2) {
      setError((e2 as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const handleJoinPrivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = sanitizeRoomId(joinId);
    if (!isValidRoomId(cleanId)) {
      setError('Enter a valid Room ID (example: TMB-7K4P9).');
      return;
    }
    const pwErr = validateRoomPassword(joinPassword);
    if (pwErr) {
      setError(pwErr);
      return;
    }

    setError(null);
    setBusy('join');
    try {
      await joinOnlineRoom({
        roomId: cleanId,
        password: joinPassword.trim(),
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
      });
      onEnterRoom(cleanId);
    } catch (e2) {
      setError((e2 as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-3 py-6 sm:px-6">
      {error && (
        <div className="rounded-xl border border-rose-400/50 bg-rose-950/75 px-4 py-3 text-xs font-medium text-rose-100">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Create Private Room */}
        <form onSubmit={(e) => void handleCreatePrivate(e)} className="gold-frame rounded-2xl p-5">
          <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-saffron-200">
            <Plus className="h-5 w-5 text-saffron-400" />
            Create Private Room
          </h2>
          <p className="mb-4 text-xs text-parchment-200/70">
            Generates a unique Room ID &amp; hashed access password. Max 10 players.
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">
                Room Name
              </label>
              <input
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Family Tambola Night"
                maxLength={36}
                className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">
                Room Password (optional — auto-generated if blank)
              </label>
              <input
                type="text"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                placeholder="Leave blank for secure random password"
                maxLength={24}
                className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">
                Auto-Pick Speed
              </label>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value) as PickerSpeedSeconds)}
                className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
              >
                <option value={2}>2 seconds per coin</option>
                <option value={3}>3 seconds per coin</option>
                <option value={4}>4 seconds per coin</option>
                <option value={6}>6 seconds per coin</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="gold-button flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold disabled:opacity-50"
            >
              {busy === 'create' && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Private Room
            </button>
          </div>
        </form>

        {/* Join Private Room */}
        <form onSubmit={(e) => void handleJoinPrivate(e)} className="gold-frame rounded-2xl p-5">
          <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-saffron-200">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            Join Private Room
          </h2>
          <p className="mb-4 text-xs text-parchment-200/70">
            Enter the Room ID and password shared by your host.
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">Room ID</label>
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value.toUpperCase())}
                placeholder="TMB-7K4P9"
                maxLength={12}
                required
                className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-parchment-50 outline-none focus:border-saffron-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-saffron-200">
                Room Password
              </label>
              <input
                type="password"
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Enter room password"
                maxLength={24}
                required
                className="w-full rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400"
              />
            </div>

            <button
              type="submit"
              disabled={busy !== null}
              className="maroon-button flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:opacity-50"
            >
              {busy === 'join' && <Loader2 className="h-4 w-4 animate-spin" />}
              Join with Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
