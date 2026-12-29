import React, { useEffect, useState } from 'react';
import { Globe2, Loader2, LogIn, Plus, Users } from 'lucide-react';
import { FirebaseSetupNotice } from '@/components/setup/FirebaseSetupNotice';
import { createOnlineRoom, joinOnlineRoom, subscribePublicRooms } from '@/services/roomService';
import { validateRoomName } from '@/core/roomUtils';
import type { PublicRoomSummary } from '@/types/room';
import type { PlayerProfile } from '@/types/auth';
import type { PickerSpeedSeconds } from '@/types/tambola';

interface OnlineRoomsViewProps {
  isFirebaseConfigured: boolean;
  isAuthenticated: boolean;
  profile: PlayerProfile;
  onRequireAuth: () => void;
  onEnterRoom: (roomId: string) => void;
}

export const OnlineRoomsView: React.FC<OnlineRoomsViewProps> = ({
  isFirebaseConfigured,
  isAuthenticated,
  profile,
  onRequireAuth,
  onEnterRoom,
}) => {
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState('');
  const [speed, setSpeed] = useState<PickerSpeedSeconds>(4);

  useEffect(() => {
    if (!isFirebaseConfigured || !isAuthenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = subscribePublicRooms(
      (list) => {
        setRooms(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return unsub;
  }, [isFirebaseConfigured, isAuthenticated]);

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
          <Globe2 className="mx-auto h-12 w-12 text-saffron-400" />
          <h2 className="mt-3 font-display text-xl font-bold text-saffron-200">
            Sign In for Online Play
          </h2>
          <p className="mt-2 text-xs text-parchment-200/75">
            Sign in with email/password or continue as a Firebase Guest to browse and join live
            multiplayer rooms.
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = roomName.trim() || `${profile.displayName}'s Room`;
    const err = validateRoomName(targetName);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setCreating(true);
    try {
      const res = await createOnlineRoom({
        name: targetName,
        visibility: 'public',
        intervalSeconds: speed,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
      });
      onEnterRoom(res.roomId);
    } catch (e2) {
      setError((e2 as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (roomId: string) => {
    setError(null);
    setJoiningId(roomId);
    try {
      await joinOnlineRoom({
        roomId,
        displayName: profile.displayName,
        avatarColor: profile.avatarColor,
      });
      onEnterRoom(roomId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-3 py-6 sm:px-6">
      {/* Create Public Room */}
      <form onSubmit={(e) => void handleCreate(e)} className="gold-frame rounded-2xl p-5">
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-saffron-200">
          <Plus className="h-5 w-5 text-saffron-400" />
          Host a Public Room
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Room name (e.g., Sunday Housie Club)"
            maxLength={36}
            className="rounded-xl border border-saffron-400/30 bg-maroon-950 px-3.5 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400 sm:col-span-6"
          />
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value) as PickerSpeedSeconds)}
            className="rounded-xl border border-saffron-400/30 bg-maroon-950 px-3 py-2.5 text-sm text-parchment-50 outline-none focus:border-saffron-400 sm:col-span-3"
          >
            <option value={2}>Speed: 2s / coin</option>
            <option value={3}>Speed: 3s / coin</option>
            <option value={4}>Speed: 4s / coin</option>
            <option value={6}>Speed: 6s / coin</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold disabled:opacity-50 sm:col-span-3"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Room
          </button>
        </div>
        {error && <p className="mt-3 text-xs font-medium text-rose-300">{error}</p>}
      </form>

      {/* Public Rooms List */}
      <div className="gold-frame rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-saffron-200">
            <Globe2 className="h-5 w-5 text-emerald-400" />
            Available Public Rooms
          </h3>
          <span className="text-xs font-semibold text-parchment-200/65">
            Max 10 players per room
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-parchment-200/70">
            <Loader2 className="h-5 w-5 animate-spin text-saffron-400" />
            Loading live rooms...
          </div>
        ) : rooms.length === 0 ? (
          <div className="rounded-xl border border-saffron-400/15 bg-maroon-950/55 py-10 text-center text-xs text-parchment-200/65">
            No public rooms open yet. Create one above to invite players!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {rooms.map((r) => {
              const isFull = r.playerCount >= r.maxPlayers;
              const joinable = r.status === 'waiting' && !isFull;

              return (
                <div
                  key={r.roomId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-saffron-400/20 bg-maroon-950/65 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-saffron-100">
                      {r.name}
                    </p>
                    <p className="text-[11px] text-parchment-200/70">
                      Host: {r.hostName} • <span className="font-mono">{r.roomId}</span>
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-saffron-300">
                        <Users className="h-3.5 w-3.5" />
                        {r.playerCount}/{r.maxPlayers}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          r.status === 'waiting'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : r.status === 'active'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-stone-500/20 text-stone-300'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!joinable || joiningId === r.roomId}
                    onClick={() => void handleJoin(r.roomId)}
                    className="gold-button shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {joiningId === r.roomId
                      ? 'Joining...'
                      : isFull
                        ? 'Full'
                        : r.status !== 'waiting'
                          ? 'In Game'
                          : 'Join'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
