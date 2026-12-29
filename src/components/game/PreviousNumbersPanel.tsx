import React from 'react';
import { History } from 'lucide-react';
import { TambolaBall } from '@/components/common/TambolaBall';
import { getRecentNumbers } from '@/core/coinPicker';

interface PreviousNumbersPanelProps {
  pickedNumbers: number[];
  maxShown?: number;
}

export const PreviousNumbersPanel: React.FC<PreviousNumbersPanelProps> = ({
  pickedNumbers,
  maxShown = 12,
}) => {
  const recent = getRecentNumbers(pickedNumbers, maxShown);
  const previous = recent.slice(1); // exclude current ball, show history

  return (
    <div className="gold-frame rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-saffron-200">
          <History className="h-4 w-4 text-saffron-400" />
          Previous Numbers
        </h3>
        <span className="text-[11px] font-semibold text-parchment-200/60">
          Last {Math.min(previous.length, maxShown - 1)}
        </span>
      </div>

      {previous.length === 0 ? (
        <p className="py-3 text-center text-xs text-parchment-200/55">
          Previously called coins will appear here.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {previous.map((num, idx) => (
            <div key={num} className="flex flex-col items-center gap-0.5">
              <TambolaBall number={num} size="sm" className={idx === 0 ? 'ring-saffron-300' : 'opacity-90'} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
