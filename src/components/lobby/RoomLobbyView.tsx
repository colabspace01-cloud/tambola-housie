import React, { useState } from 'react';
import { Check, Copy, Lock, Play, Share2 } from 'lucide-react';
import { PlayerListPanel } from '@/components/game/PlayerListPanel';
import type { RoomPlayer, TambolaRoom } from '@/types/room';

interface RoomLobbyViewProps {
  room: TambolaRoom;
  currentUid: string;
  isHost: boolean;
  hostPasswordOnce?: string;
  actionBusy: boolean;
  onToggleReady: () => void;
  onStartGame: () => void;
  onLeave: () => void;
}

export const RoomLobbyView: React.FC<RoomLobbyViewProps> = ({
  room,
  currentUid,
  isHost,
  hostPasswordOnce,
  actionBusy,
  onToggleReady,
  onStartGame,
  onLeave,
}) => {
  const [copied, setCopied] = useState<'id' | 'invite' | null>(null);
  const players = Object.values(room.players) as RoomPlayer[];
  const me = room.players[currentUid];

  const copyText = async (text: string, type: 'id' | 'invite') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // clipboard fallback
    }
  };

  const inviteMessage = hostPasswordOnce
    ? `Join my Tambola room "${room.meta.name}"!\nRoom ID: ${room.meta.roomId}\nPassword: ${hostPasswordOnce}`
    : `Join my Tambola room "${room.meta.name}"!\nRoom ID: ${room.meta.roomId}`;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 py-6 sm:px-6">
      <div className="gold-frame rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-saffron-400/35 bg-saffron-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-saffron-200">
                {room.meta.visibility === 'private' && <Lock className="h-3 w-3" />}
                {room.meta.visibility} room
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                Waiting for players
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-saffron-100">
              {room.meta.name}
            </h2>
            <p className="mt-1 text-xs text-parchment-200/75">
              Room ID:{' '}
              <span className="rounded bg-maroon-950 px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-saffron-300">
                {room.meta.roomId}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyText(room.meta.roomId, 'id')}
              className="maroon-button inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              {copied === 'id' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'id' ? 'Copied!' : 'Copy ID'}
            </button>
            <button
              type="button"
              onClick={() => void copyText(inviteMessage, 'invite')}
              className="maroon-button inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              {copied === 'invite' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied === 'invite' ? 'Copied Invite!' : 'Copy Invite'}
            </button>
          </div>
        </div>

        {/* One-time generated password notice for host */}
        {hostPasswordOnce && isHost && (
          <div className="mt-4 rounded-xl border border-amber-400/50 bg-amber-950/60 p-3.5 text-xs text-amber-100">
            <p className="font-bold text-amber-200">
              Private Room Password (shown only to host — save or share now):
            </p>
            <p className="mt-1 font-mono text-base font-extrabold tracking-widest text-saffron-300">
              {hostPasswordOnce}
            </p>
            <p className="mt-1 text-[11px] text-amber-200/75">
              For security, the server stores only a salted scrypt hash — never the plaintext password.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-saffron-400/20 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleReady}
              className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                me?.ready
                  ? 'border-emerald-400/60 bg-emerald-700 text-white'
                  : 'border-saffron-400/35 bg-maroon-900 text-saffron-100 hover:bg-maroon-800'
              }`}
            >
              {me?.ready ? '✓ Ready!' : 'Mark Ready'}
            </button>

            {isHost && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={onStartGame}
                className="gold-button inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                {actionBusy ? 'Starting...' : 'Start Game'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onLeave}
            className="rounded-xl border border-rose-400/40 bg-rose-950/60 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/60"
          >
            Leave Room
          </button>
        </div>
      </div>

      <PlayerListPanel
        players={players}
        maxPlayers={room.meta.maxPlayers}
        currentUid={currentUid}
      />
    </div>
  );
};
