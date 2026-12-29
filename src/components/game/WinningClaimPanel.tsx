import React from 'react';
import { Award, CheckCircle2, Trophy } from 'lucide-react';
import { getPatternProgress, WINNING_PATTERNS } from '@/core/winningPatterns';
import type { ClaimRecord, TicketGrid, WinningPatternId } from '@/types/tambola';

interface WinningClaimPanelProps {
  grid: TicketGrid;
  pickedNumbers: number[];
  claims: Partial<Record<WinningPatternId, ClaimRecord>>;
  onClaim: (pattern: WinningPatternId) => void;
  disabled?: boolean;
  busy?: boolean;
}

export const WinningClaimPanel: React.FC<WinningClaimPanelProps> = ({
  grid,
  pickedNumbers,
  claims,
  onClaim,
  disabled = false,
  busy = false,
}) => {
  return (
    <div className="gold-frame rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-saffron-200">
          <Trophy className="h-4 w-4 text-saffron-400" />
          Winning Claims
        </h3>
        <span className="text-[11px] font-semibold text-parchment-200/65">
          {Object.keys(claims).length}/{WINNING_PATTERNS.length} won
        </span>
      </div>

      <div className="space-y-2">
        {WINNING_PATTERNS.map((pattern) => {
          const claimedBy = claims[pattern.id];
          const progress = getPatternProgress(pattern.id, grid, pickedNumbers);

          return (
            <div
              key={pattern.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                claimedBy
                  ? 'border-emerald-400/35 bg-emerald-950/45'
                  : progress.ready
                    ? 'border-saffron-400/70 bg-saffron-500/15 shadow-gold'
                    : 'border-saffron-400/15 bg-maroon-950/55'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {claimedBy ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Award
                      className={`h-4 w-4 shrink-0 ${
                        progress.ready ? 'text-saffron-300' : 'text-parchment-200/45'
                      }`}
                    />
                  )}
                  <span className="truncate text-sm font-bold text-parchment-50">
                    {pattern.label}
                  </span>
                  <span className="hidden font-telugu text-[11px] text-saffron-200/80 sm:inline">
                    ({pattern.teluguLabel})
                  </span>
                </div>
                {claimedBy ? (
                  <p className="mt-0.5 truncate pl-5 text-[11px] font-medium text-emerald-300">
                    Won by {claimedBy.displayName} (at #{claimedBy.calledCount})
                  </p>
                ) : (
                  <div className="mt-1 flex items-center gap-2 pl-5">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-maroon-900">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progress.ready ? 'bg-saffron-400' : 'bg-saffron-600/70'
                        }`}
                        style={{ width: `${(progress.matched / progress.required) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-parchment-200/70">
                      {progress.matched}/{progress.required}
                    </span>
                  </div>
                )}
              </div>

              {claimedBy ? (
                <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  Claimed
                </span>
              ) : (
                <button
                  type="button"
                  disabled={disabled || busy}
                  onClick={() => onClaim(pattern.id)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    progress.ready
                      ? 'gold-button animate-pulse'
                      : 'border border-saffron-400/30 bg-maroon-900 text-saffron-100 hover:bg-maroon-800'
                  } disabled:cursor-not-allowed disabled:opacity-45`}
                >
                  {progress.ready ? 'CLAIM!' : 'Claim'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
