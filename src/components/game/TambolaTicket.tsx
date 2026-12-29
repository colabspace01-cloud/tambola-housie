import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import type { TambolaTicket as TambolaTicketType } from '@/types/tambola';

interface TambolaTicketProps {
  ticket: TambolaTicketType;
  calledNumbers: ReadonlyArray<number>;
  currentNumber: number | null;
  manualMarks: ReadonlySet<number>;
  autoMark: boolean;
  onToggleMark: (num: number) => void;
  playerName?: string;
  compact?: boolean;
}

export const TambolaTicket: React.FC<TambolaTicketProps> = ({
  ticket,
  calledNumbers,
  currentNumber,
  manualMarks,
  autoMark,
  onToggleMark,
  playerName,
  compact = false,
}) => {
  const calledSet = new Set(calledNumbers);
  const markedCount = ticket.numbers.filter((n) => calledSet.has(n)).length;

  return (
    <div className="ticket-card relative overflow-hidden rounded-2xl p-3 text-maroon-950 sm:p-4">
      {/* Top ticket stub strip */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-maroon-700/35 pb-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-maroon-800 px-2 py-0.5 font-display text-[10px] font-bold tracking-widest text-saffron-200 sm:text-xs">
            TAMBOLA
          </span>
          <span className="font-mono text-[11px] font-bold text-maroon-800/80 sm:text-xs">
            #{ticket.id}
          </span>
          {playerName && (
            <span className="hidden truncate text-xs font-semibold text-maroon-900/80 sm:inline">
              • {playerName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
          <Sparkles className="h-3.5 w-3.5 text-saffron-600" />
          <span>{markedCount}/15 called</span>
        </div>
      </div>

      {/* 3x9 Standard Tambola Grid */}
      <div className="overflow-x-auto pb-1">
        <div className={`grid min-w-[300px] grid-cols-9 gap-1 sm:gap-1.5 ${compact ? '' : ''}`}>
          {ticket.grid.map((row, rowIndex) =>
            row.map((cell, colIndex) => {
              const isEmpty = cell === null;
              if (isEmpty) {
                return (
                  <div
                    key={`r${rowIndex}-c${colIndex}`}
                    className={`flex items-center justify-center rounded-lg border border-maroon-700/15 bg-gradient-to-br from-maroon-800/10 to-saffron-600/10 ${
                      compact ? 'h-10 sm:h-11' : 'h-12 sm:h-14 md:h-16'
                    }`}
                    aria-hidden="true"
                  >
                    <span className="h-1.5 w-1.5 rotate-45 bg-maroon-700/20" />
                  </div>
                );
              }

              const isCalled = calledSet.has(cell);
              const isCurrent = cell === currentNumber;
              const isManuallyMarked = manualMarks.has(cell);
              const isMarked = autoMark ? isCalled : isManuallyMarked;

              return (
                <button
                  key={`r${rowIndex}-c${colIndex}-${cell}`}
                  type="button"
                  onClick={() => onToggleMark(cell)}
                  className={`relative flex items-center justify-center rounded-lg border-2 font-display font-extrabold transition-all duration-200 ${
                    compact
                      ? 'h-10 text-sm sm:h-11 sm:text-base'
                      : 'h-12 text-base sm:h-14 sm:text-xl md:h-16 md:text-2xl'
                  } ${
                    isCurrent
                      ? 'animate-pulse-glow border-saffron-600 bg-gradient-to-br from-saffron-300 to-saffron-500 text-maroon-950 shadow-md'
                      : isMarked && isCalled
                        ? 'border-emerald-700 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-inner'
                        : isCalled && !isMarked
                          ? 'border-saffron-600 bg-saffron-100 text-maroon-950 ring-2 ring-saffron-400/70'
                          : isMarked && !isCalled
                            ? 'border-rose-500 bg-rose-100 text-rose-900 line-through'
                            : 'border-maroon-700/25 bg-white text-maroon-950 hover:border-saffron-600 hover:bg-saffron-50'
                  }`}
                  title={
                    isCalled
                      ? `${cell} has been called! Tap to ${isMarked ? 'unmark' : 'mark'}.`
                      : `${cell} (not called yet)`
                  }
                  aria-label={`Ticket number ${cell}${isCalled ? ', called' : ''}${isMarked ? ', marked' : ''}`}
                >
                  <span>{cell}</span>
                  {isMarked && isCalled && (
                    <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-saffron-300 text-maroon-950 sm:h-4 sm:w-4">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  {isCalled && !isMarked && (
                    <span
                      className="absolute right-1 top-1 h-2 w-2 rounded-full bg-saffron-600"
                      title="Announced — tap to daub"
                    />
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Column Range Legend */}
      <div className="mt-2 grid min-w-[300px] grid-cols-9 gap-1 text-center text-[9px] font-semibold text-maroon-800/55 sm:gap-1.5 sm:text-[10px]">
        <span>1-9</span>
        <span>10-19</span>
        <span>20-29</span>
        <span>30-39</span>
        <span>40-49</span>
        <span>50-59</span>
        <span>60-69</span>
        <span>70-79</span>
        <span>80-90</span>
      </div>
    </div>
  );
};
