import React from 'react';
import { Grid3X3 } from 'lucide-react';

interface NumberBoardProps {
  pickedNumbers: number[];
  currentNumber: number | null;
}

const ALL_90 = Array.from({ length: 90 }, (_, i) => i + 1);

export const NumberBoard: React.FC<NumberBoardProps> = ({ pickedNumbers, currentNumber }) => {
  const calledSet = new Set(pickedNumbers);

  return (
    <div className="gold-frame rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-saffron-200">
          <Grid3X3 className="h-4 w-4 text-saffron-400" />
          90-Number Board
        </h3>
        <div className="flex items-center gap-3 text-[10px] font-semibold text-parchment-200/70">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-saffron-400" /> Current
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Called
          </span>
        </div>
      </div>

      <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
        {ALL_90.map((num) => {
          const isCurrent = num === currentNumber;
          const isCalled = calledSet.has(num);

          return (
            <div
              key={num}
              className={`flex aspect-square items-center justify-center rounded-md text-[11px] font-bold transition-all duration-300 sm:text-xs ${
                isCurrent
                  ? 'scale-105 bg-gradient-to-br from-saffron-300 to-saffron-500 text-maroon-950 shadow-gold ring-2 ring-parchment-50'
                  : isCalled
                    ? 'bg-gradient-to-br from-emerald-600 to-emerald-800 text-parchment-50 shadow-inner ring-1 ring-emerald-400/50'
                    : 'bg-maroon-950/65 text-parchment-200/40 ring-1 ring-saffron-400/10'
              }`}
              aria-label={`Number ${num}${isCalled ? ' called' : ''}`}
            >
              {num}
            </div>
          );
        })}
      </div>
    </div>
  );
};
