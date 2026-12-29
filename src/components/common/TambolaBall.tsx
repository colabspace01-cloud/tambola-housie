import React from 'react';
import { getColumnForNumber } from '@/core/ticketGenerator';

interface TambolaBallProps {
  number: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
  className?: string;
}

const BALL_PALETTES = [
  'from-red-400 via-red-600 to-red-900',        // 1-9
  'from-amber-300 via-amber-500 to-amber-800',  // 10-19
  'from-emerald-300 via-emerald-600 to-emerald-900', // 20-29
  'from-sky-300 via-sky-600 to-sky-900',        // 30-39
  'from-orange-300 via-orange-600 to-orange-900', // 40-49
  'from-purple-300 via-purple-600 to-purple-900', // 50-59
  'from-pink-300 via-pink-600 to-pink-900',     // 60-69
  'from-teal-300 via-teal-600 to-teal-900',     // 70-79
  'from-yellow-200 via-amber-500 to-maroon-800', // 80-90
];

const SIZE_CLASSES: Record<NonNullable<TambolaBallProps['size']>, { outer: string; inner: string; text: string }> = {
  xs: { outer: 'w-7 h-7', inner: 'w-[18px] h-[18px]', text: 'text-[10px]' },
  sm: { outer: 'w-9 h-9', inner: 'w-6 h-6', text: 'text-xs' },
  md: { outer: 'w-12 h-12', inner: 'w-8 h-8', text: 'text-sm' },
  lg: { outer: 'w-20 h-20', inner: 'w-12 h-12', text: 'text-2xl' },
  xl: { outer: 'w-28 h-28 sm:w-32 sm:h-32', inner: 'w-[72px] h-[72px] sm:w-[82px] sm:h-[82px]', text: 'text-4xl sm:text-5xl' },
};

export const TambolaBall: React.FC<TambolaBallProps> = ({
  number,
  size = 'md',
  animate = false,
  className = '',
}) => {
  const palette = BALL_PALETTES[getColumnForNumber(number)] ?? BALL_PALETTES[0];
  const dims = SIZE_CLASSES[size];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${palette} shadow-ball ring-2 ring-saffron-200/50 ${dims.outer} ${animate ? 'animate-pop-in' : ''} ${className}`}
      aria-label={`Number ${number}`}
    >
      {/* Glossy top-left reflection */}
      <span className="pointer-events-none absolute left-[18%] top-[14%] h-[22%] w-[26%] -rotate-12 rounded-full bg-white/45 blur-[1px]" />
      {/* Inner ivory disc */}
      <span
        className={`relative flex items-center justify-center rounded-full bg-gradient-to-b from-parchment-50 to-parchment-200 font-display font-extrabold text-maroon-950 shadow-inner ${dims.inner} ${dims.text}`}
      >
        {number}
      </span>
    </div>
  );
};
