import type {
  ClaimValidationResult,
  TicketGrid,
  WinningPatternId,
  WinningPatternMeta,
} from '@/types/tambola';

export const WINNING_PATTERNS: ReadonlyArray<WinningPatternMeta> = [
  {
    id: 'earlyFive',
    label: 'Early Five',
    teluguLabel: 'మొదటి ఐదు',
    description: 'First 5 called numbers on your ticket',
    requiredCount: 5,
    points: 100,
  },
  {
    id: 'topLine',
    label: 'Top Line',
    teluguLabel: 'పై లైన్',
    description: 'All 5 numbers in the top row',
    requiredCount: 5,
    points: 150,
  },
  {
    id: 'middleLine',
    label: 'Middle Line',
    teluguLabel: 'మధ్య లైన్',
    description: 'All 5 numbers in the middle row',
    requiredCount: 5,
    points: 150,
  },
  {
    id: 'bottomLine',
    label: 'Bottom Line',
    teluguLabel: 'క్రింది లైన్',
    description: 'All 5 numbers in the bottom row',
    requiredCount: 5,
    points: 150,
  },
  {
    id: 'fullHouse',
    label: 'Full House',
    teluguLabel: 'ఫుల్ హౌస్',
    description: 'All 15 numbers on your ticket',
    requiredCount: 15,
    points: 350,
  },
] as const;

export const PATTERN_MAP: Record<WinningPatternId, WinningPatternMeta> = WINNING_PATTERNS.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<WinningPatternId, WinningPatternMeta>,
);

export function getRowNumbers(grid: TicketGrid, rowIndex: 0 | 1 | 2): number[] {
  return grid[rowIndex].filter((cell): cell is number => cell !== null);
}

export function getAllTicketNumbers(grid: TicketGrid): number[] {
  const nums: number[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      const value = grid[r][c];
      if (value !== null) nums.push(value);
    }
  }
  return nums;
}

/**
 * Strictly validates a player's winning claim against BOTH their assigned ticket
 * and the authoritative announced numbers list.
 */
export function validateClaim(
  pattern: WinningPatternId,
  grid: TicketGrid,
  announcedNumbers: ReadonlyArray<number>,
): ClaimValidationResult {
  const announcedSet = new Set(announcedNumbers);

  if (pattern === 'earlyFive') {
    const ticketNums = getAllTicketNumbers(grid);
    const matched = ticketNums.filter((n) => announcedSet.has(n));
    const valid = matched.length >= 5;
    return {
      valid,
      pattern,
      matchedNumbers: matched.slice(0, 5).sort((a, b) => a - b),
      missingNumbers: [],
      reason: valid
        ? 'Valid Early Five! 5 numbers on your ticket have been called.'
        : `Only ${matched.length} of 5 required numbers have been called on your ticket.`,
    };
  }

  let targetNumbers: number[];
  let friendlyName: string;

  switch (pattern) {
    case 'topLine':
      targetNumbers = getRowNumbers(grid, 0);
      friendlyName = 'Top Line';
      break;
    case 'middleLine':
      targetNumbers = getRowNumbers(grid, 1);
      friendlyName = 'Middle Line';
      break;
    case 'bottomLine':
      targetNumbers = getRowNumbers(grid, 2);
      friendlyName = 'Bottom Line';
      break;
    case 'fullHouse':
      targetNumbers = getAllTicketNumbers(grid);
      friendlyName = 'Full House';
      break;
  }

  const matched = targetNumbers.filter((n) => announcedSet.has(n));
  const missing = targetNumbers.filter((n) => !announcedSet.has(n));
  const expected = pattern === 'fullHouse' ? 15 : 5;
  const valid = targetNumbers.length === expected && missing.length === 0;

  return {
    valid,
    pattern,
    matchedNumbers: matched.sort((a, b) => a - b),
    missingNumbers: missing.sort((a, b) => a - b),
    reason: valid
      ? `Valid ${friendlyName}! Every required number has been announced.`
      : `${friendlyName} incomplete: missing ${missing.length} number${missing.length === 1 ? '' : 's'} (${missing.slice(0, 5).join(', ')}${missing.length > 5 ? '…' : ''}).`,
  };
}

export function getPatternProgress(
  pattern: WinningPatternId,
  grid: TicketGrid,
  announcedNumbers: ReadonlyArray<number>,
): { matched: number; required: number; ready: boolean } {
  const announcedSet = new Set(announcedNumbers);
  if (pattern === 'earlyFive') {
    const matched = getAllTicketNumbers(grid).filter((n) => announcedSet.has(n)).length;
    return { matched: Math.min(matched, 5), required: 5, ready: matched >= 5 };
  }
  const target =
    pattern === 'topLine'
      ? getRowNumbers(grid, 0)
      : pattern === 'middleLine'
        ? getRowNumbers(grid, 1)
        : pattern === 'bottomLine'
          ? getRowNumbers(grid, 2)
          : getAllTicketNumbers(grid);
  const matched = target.filter((n) => announcedSet.has(n)).length;
  return { matched, required: target.length, ready: matched === target.length && target.length > 0 };
}
