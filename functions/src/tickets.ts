import crypto from 'node:crypto';

export type TicketCell = number | null;
export type TicketGrid = TicketCell[][];

export interface ServerTambolaTicket {
  id: string;
  grid: TicketGrid;
  numbers: number[];
  signature: string;
  createdAt: number;
}

export const COLUMN_RANGES: ReadonlyArray<readonly [number, number]> = [
  [1, 9],
  [10, 19],
  [20, 29],
  [30, 39],
  [40, 49],
  [50, 59],
  [60, 69],
  [70, 79],
  [80, 90],
] as const;

export function secureRandomInt(min: number, maxInclusive: number): number {
  return crypto.randomInt(min, maxInclusive + 1);
}

export function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = secureRandomInt(0, i);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

export function createServerShuffledDeck(): number[] {
  const deck = Array.from({ length: 90 }, (_, i) => i + 1);
  return shuffleInPlace(deck);
}

function createColumnCounts(): number[] {
  const counts = Array<number>(9).fill(1);
  let remaining = 6;
  while (remaining > 0) {
    const col = secureRandomInt(0, 8);
    if (counts[col] < 3) {
      counts[col] += 1;
      remaining -= 1;
    }
  }
  return counts;
}

function assignRowMask(colCounts: number[]): boolean[][] | null {
  const mask: boolean[][] = Array.from({ length: 3 }, () => Array<boolean>(9).fill(false));
  const rowCounts = [0, 0, 0];

  const cols = shuffleInPlace([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  cols.sort((a, b) => colCounts[b] - colCounts[a]);

  for (const col of cols) {
    const needed = colCounts[col];
    if (needed === 3) {
      for (let r = 0; r < 3; r++) {
        if (rowCounts[r] >= 5) return null;
        mask[r][col] = true;
        rowCounts[r] += 1;
      }
      continue;
    }

    const available = shuffleInPlace([0, 1, 2].filter((r) => rowCounts[r] < 5));
    available.sort((a, b) => rowCounts[a] - rowCounts[b]);
    if (available.length < needed) return null;
    for (let i = 0; i < needed; i++) {
      mask[available[i]][col] = true;
      rowCounts[available[i]] += 1;
    }
  }

  return rowCounts.every((c) => c === 5) ? mask : null;
}

export function validateServerTicketGrid(grid: TicketGrid): boolean {
  if (!Array.isArray(grid) || grid.length !== 3) return false;
  const seen = new Set<number>();
  for (let r = 0; r < 3; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== 9) return false;
    let rowCount = 0;
    for (let c = 0; c < 9; c++) {
      const val = grid[r][c];
      if (val === null) continue;
      if (typeof val !== 'number' || !Number.isInteger(val)) return false;
      const [min, max] = COLUMN_RANGES[c];
      if (val < min || val > max || seen.has(val)) return false;
      seen.add(val);
      rowCount += 1;
    }
    if (rowCount !== 5) return false;
  }
  if (seen.size !== 15) return false;
  for (let c = 0; c < 9; c++) {
    const vals = [0, 1, 2].map((r) => grid[r][c]).filter((v): v is number => v !== null);
    if (vals.length < 1) return false;
    for (let i = 1; i < vals.length; i++) {
      if (vals[i] <= vals[i - 1]) return false;
    }
  }
  return true;
}

export function generateServerTicket(existingSignatures: ReadonlySet<string>): ServerTambolaTicket {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 150; attempt++) {
    const colCounts = createColumnCounts();
    const mask = assignRowMask(colCounts);
    if (!mask) continue;

    const grid: TicketGrid = Array.from({ length: 3 }, () => Array<TicketCell>(9).fill(null));
    const numbers: number[] = [];

    for (let c = 0; c < 9; c++) {
      const [min, max] = COLUMN_RANGES[c];
      const pool: number[] = [];
      for (let n = min; n <= max; n++) pool.push(n);
      shuffleInPlace(pool);
      const chosen = pool.slice(0, colCounts[c]).sort((a, b) => a - b);
      let idx = 0;
      for (let r = 0; r < 3; r++) {
        if (mask[r][c]) {
          grid[r][c] = chosen[idx];
          numbers.push(chosen[idx]);
          idx += 1;
        }
      }
    }

    if (!validateServerTicketGrid(grid)) continue;
    numbers.sort((a, b) => a - b);
    const signature = numbers.join('-');
    if (existingSignatures.has(signature) && attempt < 149) continue;

    let id = 'TKT-';
    for (let i = 0; i < 6; i++) id += chars[secureRandomInt(0, chars.length - 1)];

    return {
      id,
      grid,
      numbers,
      signature,
      createdAt: Date.now(),
    };
  }
  throw new Error('Could not generate unique server Tambola ticket.');
}
