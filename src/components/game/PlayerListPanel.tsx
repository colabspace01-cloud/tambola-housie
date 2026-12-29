import React from 'react';
import { Check, Crown, Users, Wifi, WifiOff } from 'lucide-react';
import { getInitials } from '@/core/roomUtils';
import type { RoomPlayer } from '@/types/room';

interface PlayerListPanelProps {
  players: RoomPlayer[];
  maxPlayers?: number;
  currentUid?: string | null;
}

export const PlayerListPanel: React.FC<PlayerListPanelProps> = ({
  players,
  maxPlayers = 10,
  currentUid,
}) => {
  const sorted = [...players].sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.joinedAt - b.joinedAt;
  });

  return (
    <div className="gold-frame rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-saffron-200">
          <Users className="h-4 w-4 text-saffron-400" />
          Players
        </h3>
        <span className="rounded-full bg-saffron-500/15 px-2 py-0.5 text-[11px] font-bold text-saffron-300">
          {players.length}/{maxPlayers}
        </span>
      </div>

      <ul className="space-y-2">
        {sorted.map((player) => (
          <li
            key={player.uid}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
              player.uid === currentUid
                ? 'border-saffron-400/50 bg-saffron-500/10'
                : 'border-saffron-400/15 bg-maroon-950/55'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: player.avatarColor }}
              >
                {getInitials(player.displayName)}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-maroon-950 ${
                    player.online ? 'bg-emerald-400' : 'bg-stone-500'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-bold text-parchment-50 sm:text-sm">
                    {player.displayName}
                    {player.uid === currentUid && (
                      <span className="ml-1 text-[10px] font-semibold text-saffron-300">(You)</span>
                    )}
                  </span>
                  {player.isHost && (
                    <Crown className="h-3.5 w-3.5 shrink-0 text-saffron-400" aria-label="Host" />
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-parchment-200/65">
                  <span className="inline-flex items-center gap-0.5">
                    {player.online ? (
                      <>
                        <Wifi className="h-3 w-3 text-emerald-400" /> Online
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-3 w-3 text-stone-400" /> Offline
                      </>
                    )}
                  </span>
                  {player.ticket && (
                    <span className="font-mono text-saffron-200/75">#{player.ticket.id}</span>
                  )}
                </div>
              </div>
            </div>

            {player.ready && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <Check className="h-3 w-3" /> Ready
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
