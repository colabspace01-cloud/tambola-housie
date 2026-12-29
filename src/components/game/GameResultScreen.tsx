import React from 'react';
import { Award, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { WINNING_PATTERNS } from '@/core/winningPatterns';
import type { ClaimRecord, WinningPatternId } from '@/types/tambola';

interface GameResultScreenProps {
  claims: Partial<Record<WinningPatternId, ClaimRecord>>;
  calledCount: number;
  currentUid: string;
  onPlayAgain?: () => void;
  onReturnLobby: () => void;
  title?: string;
}

export const GameResultScreen: React.FC<GameResultScreenProps> = ({
  claims,
  calledCount,
  currentUid,
  onPlayAgain,
  onReturnLobby,
  title = 'Round Complete!',
}) => {
  const fullHouse = claims.fullHouse;
  const myWins = Object.values(claims).filter((c) => c && c.uid === currentUid) as ClaimRecord[];

  return (
    <div className="gold-frame mx-auto max-w-2xl rounded-3xl p-6 text-center sm:p-8">
      <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-saffron-300 via-saffron-500 to-saffron-700 text-maroon-950 shadow-gold">
        <Trophy className="h-10 w-10" />
      </div>

      <h2 className="font-display text-2xl font-extrabold text-saffron-200 sm:text-3xl">
        {title}
      </h2>
      <p className="mt-1 text-sm text-parchment-200/80">
        {fullHouse
          ? `Full House won by ${fullHouse.displayName} in ${fullHouse.calledCount} calls!`
          : `All ${calledCount} numbers were called.`}
      </p>

      {myWins.length > 0 && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-950/60 px-4 py-1.5 text-xs font-bold text-emerald-200">
          <Sparkles className="h-4 w-4 text-saffron-300" />
          You won {myWins.length} prize{myWins.length === 1 ? '' : 's'} this round!
        </div>
      )}

      <div className="mt-6 space-y-2 text-left">
        <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-saffron-300">
          Official Prize Summary
        </h3>
        {WINNING_PATTERNS.map((pattern) => {
          const winner = claims[pattern.id];
          return (
            <div
              key={pattern.id}
              className="flex items-center justify-between rounded-xl border border-saffron-400/20 bg-maroon-950/65 px-4 py-3"
            >
              <div className="flex items-center gap-2.5">
                <Award
                  className={`h-4 w-4 ${winner ? 'text-saffron-400' : 'text-parchment-200/35'}`}
                />
                <div>
                  <p className="text-sm font-bold text-parchment-50">{pattern.label}</p>
                  <p className="font-telugu text-[11px] text-saffron-200/70">
                    {pattern.teluguLabel}
                  </p>
                </div>
              </div>
              {winner ? (
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-300">{winner.displayName}</p>
                  <p className="text-[11px] text-parchment-200/60">
                    Call #{winner.calledCount}
                  </p>
                </div>
              ) : (
                <span className="text-xs font-medium text-parchment-200/45">Unclaimed</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onPlayAgain && (
          <button
            type="button"
            onClick={onPlayAgain}
            className="gold-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold transition"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        )}
        <button
          type="button"
          onClick={onReturnLobby}
          className="maroon-button inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition"
        >
          <Home className="h-4 w-4" />
          Back to Lobby
        </button>
      </div>
    </div>
  );
};
