import React from 'react';
import { Repeat2, Volume2, VolumeX } from 'lucide-react';
import { TambolaBall } from '@/components/common/TambolaBall';
import { getNumberName } from '@/core/numberNames';

interface CurrentNumberDisplayProps {
  currentNumber: number | null;
  calledCount: number;
  remainingCount: number;
  includeClassicCall: boolean;
  muted: boolean;
  onRepeat: () => void;
  onToggleMute: () => void;
}

export const CurrentNumberDisplay: React.FC<CurrentNumberDisplayProps> = ({
  currentNumber,
  calledCount,
  remainingCount,
  includeClassicCall,
  muted,
  onRepeat,
  onToggleMute,
}) => {
  const info = currentNumber !== null ? getNumberName(currentNumber) : null;

  return (
    <div className="gold-frame relative overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          {currentNumber !== null ? (
            <TambolaBall key={currentNumber} number={currentNumber} size="xl" animate />
          ) : (
            <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-2 border-dashed border-saffron-400/40 bg-maroon-950/60 text-center sm:h-32 sm:w-32">
              <span className="font-display text-2xl font-bold text-saffron-300/60">--</span>
              <span className="text-[10px] font-medium text-parchment-200/50">Ready</span>
            </div>
          )}

          <div className="text-left">
            <span className="inline-block rounded-full border border-saffron-400/30 bg-saffron-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-saffron-300">
              Current Number
            </span>
            {info ? (
              <>
                <p className="mt-1.5 font-telugu text-xl font-bold text-saffron-200 sm:text-2xl">
                  {info.telugu}
                </p>
                <p className="text-base font-bold text-parchment-50 sm:text-lg">{info.english}</p>
                <p className="text-xs text-parchment-200/70">
                  {includeClassicCall ? info.classicCall : info.teluguTranslit}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1.5 font-display text-lg font-bold text-parchment-100">
                  Waiting to Draw
                </p>
                <p className="text-xs text-parchment-200/70">
                  Press Pick Coin or enable Auto Pick to begin.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Counters + Voice Quick Actions */}
        <div className="flex w-full flex-row items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end">
          <div className="flex gap-2">
            <div className="rounded-xl border border-saffron-400/25 bg-maroon-950/70 px-3 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-parchment-200/60">
                Called
              </p>
              <p className="font-display text-lg font-bold text-saffron-300">{calledCount}</p>
            </div>
            <div className="rounded-xl border border-saffron-400/25 bg-maroon-950/70 px-3 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-parchment-200/60">
                Left
              </p>
              <p className="font-display text-lg font-bold text-emerald-300">{remainingCount}</p>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onRepeat}
              disabled={currentNumber === null}
              className="inline-flex items-center gap-1.5 rounded-xl border border-saffron-400/35 bg-maroon-900 px-3 py-2 text-xs font-semibold text-saffron-100 transition hover:bg-maroon-800 disabled:cursor-not-allowed disabled:opacity-40"
              title="Repeat Last Number"
            >
              <Repeat2 className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">Repeat</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1.5 rounded-xl border border-saffron-400/35 bg-maroon-900 px-3 py-2 text-xs font-semibold text-saffron-100 transition hover:bg-maroon-800"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>
          </div>
        </div>
      </div>

      {/* Subtle progress bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-maroon-950/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-saffron-500 via-saffron-300 to-emerald-400 transition-all duration-500"
          style={{ width: `${Math.min(100, (calledCount / 90) * 100)}%` }}
        />
      </div>
    </div>
  );
};
