import type {
  TambolaTicket,
  TicketCell,
  TicketGrid,
  TicketValidationResult,
} from '@/types/tambola';

export type RandomFloatFn = () => number;

/**
 * Standard Tambola column ranges:
 * Col 0: 1..9   (9 numbers)
 * Col 1: 10..19 (10 numbers)
 * ...
 * Col 7: 70..79 (10 numbers)
 * Col 8: 80..90 (11 numbers)
 */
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

export const TICKET_ROWS = 3;
export const TICKET_COLS = 9;
export const NUMBERS_PER_ROW = 5;
export const NUMBERS_PER_TICKET = 15;

export function getColumnForNumber(num: number): number {
  if (num < 1 || num > 90 || !Number.isInteger(num)) {
    throw new RangeError(`Tambola number must be an integer between 1 and 90, got ${num}`);
  }
  if (num === 90) return 8;
  return Math.floor(num / 10);
}

function randomInt(min: number, maxInclusive: number, rng: RandomFloatFn): number {
  const span = maxInclusive - min + 1;
  const val = Math.floor(rng() * span);
  return min + Math.min(val, span - 1);
}

function shuffleInPlace<T>(items: T[], rng: RandomFloatFn): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i, rng);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

function createEmptyGrid(): TicketGrid {
  return [
    [null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null, null],
  ];
}

function createColumnCounts(rng: RandomFloatFn): number[] {
  // Every column gets at least 1 number (9 total). Distribute remaining 6 across columns (max 3 per col).
  const counts = Array<number>(TICKET_COLS).fill(1);
  let remaining = NUMBERS_PER_TICKET - TICKET_COLS;

  while (remaining > 0) {
    const col = randomInt(0, TICKET_COLS - 1, rng);
    if (counts[col] < TICKET_ROWS) {
      counts[col] += 1;
      remaining -= 1;
    }
  }
  return counts;
}

function assignRowMask(colCounts: number[], rng: RandomFloatFn): boolean[][] | null {
  const mask: boolean[][] = Array.from({ length: TICKET_ROWS }, () =>
    Array<boolean>(TICKET_COLS).fill(false),
  );
  const rowCounts = [0, 0, 0];

  // Process columns with count 3 first, then 2, then 1 (randomized within each group).
  const columnsByPriority = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  shuffleInPlace(columnsByPriority, rng);
  columnsByPriority.sort((a, b) => colCounts[b] - colCounts[a]);

  for (const col of columnsByPriority) {
    const needed = colCounts[col];
    if (needed === 3) {
      for (let r = 0; r < TICKET_ROWS; r++) {
        if (rowCounts[r] >= NUMBERS_PER_ROW) return null;
        mask[r][col] = true;
        rowCounts[r] += 1;
      }
      continue;
    }

    // Choose rows with capacity, strongly preferring rows with fewer items so we stay balanced.
    const availableRows = [0, 1, 2].filter((r) => rowCounts[r] < NUMBERS_PER_ROW);
    if (availableRows.length < needed) return null;

    if (needed === 2) {
      // Pick the two least-filled rows (breaking ties randomly).
      shuffleInPlace(availableRows, rng);
      availableRows.sort((a, b) => rowCounts[a] - rowCounts[b]);
      for (let i = 0; i < 2; i++) {
        const r = availableRows[i];
        mask[r][col] = true;
        rowCounts[r] += 1;
      }
    } else {
      shuffleInPlace(availableRows, rng);
      availableRows.sort((a, b) => rowCounts[a] - rowCounts[b]);
      // Among rows tied for min count, pick randomly (shuffle already broke ties).
      const r = availableRows[0];
      mask[r][col] = true;
      rowCounts[r] += 1;
    }
  }

  return rowCounts.every((c) => c === NUMBERS_PER_ROW) ? mask : null;
}

export function computeTicketSignature(grid: TicketGrid): string {
  const flat: number[] = [];
  for (let r = 0; r < TICKET_ROWS; r++) {
    for (let c = 0; c < TICKET_COLS; c++) {
      const value = grid[r][c];
      if (value !== null) {
        flat.push(value);
      }
    }
  }
  flat.sort((a, b) => a - b);
  return flat.join('-');
}

export function extractTicketNumbers(grid: TicketGrid): number[] {
  const nums: number[] = [];
  for (let r = 0; r < TICKET_ROWS; r++) {
    for (let c = 0; c < TICKET_COLS; c++) {
      const cell = grid[r][c];
      if (cell !== null) nums.push(cell);
    }
  }
  return nums.sort((a, b) => a - b);
}

export function validateTicketGrid(grid: TicketGrid): TicketValidationResult {
  const errors: string[] = [];

  if (!Array.isArray(grid) || grid.length !== TICKET_ROWS) {
    return { valid: false, errors: [`Ticket must have exactly ${TICKET_ROWS} rows.`] };
  }

  const seen = new Set<number>();
  let totalNumbers = 0;

  for (let r = 0; r < TICKET_ROWS; r++) {
    const row = grid[r];
    if (!Array.isArray(row) || row.length !== TICKET_COLS) {
      errors.push(`Row ${r + 1} must have exactly ${TICKET_COLS} columns.`);
      continue;
    }
    let rowCount = 0;
    for (let c = 0; c < TICKET_COLS; c++) {
      const cell = row[c];
      if (cell === null) continue;
      if (typeof cell !== 'number' || !Number.isInteger(cell)) {
        errors.push(`Invalid value at row ${r + 1}, col ${c + 1}.`);
        continue;
      }
      const [min, max] = COLUMN_RANGES[c];
      if (cell < min || cell > max) {
        errors.push(`Number ${cell} at row ${r + 1}, col ${c + 1} is outside [${min}..${max}].`);
      }
      if (seen.has(cell)) {
        errors.push(`Duplicate number ${cell} found on ticket.`);
      }
      seen.add(cell);
      rowCount += 1;
      totalNumbers += 1;
    }
    if (rowCount !== NUMBERS_PER_ROW) {
      errors.push(`Row ${r + 1} must contain ${NUMBERS_PER_ROW} numbers, found ${rowCount}.`);
    }
  }

  if (totalNumbers !== NUMBERS_PER_TICKET) {
    errors.push(`Ticket must contain ${NUMBERS_PER_TICKET} numbers, found ${totalNumbers}.`);
  }

  for (let c = 0; c < TICKET_COLS; c++) {
    const colNums: number[] = [];
    for (let r = 0; r < TICKET_ROWS; r++) {
      const cell = grid[r][c];
      if (cell !== null) colNums.push(cell);
    }
    if (colNums.length < 1) {
      errors.push(`Column ${c + 1} must have at least 1 number.`);
    }
    for (let i = 1; i < colNums.length; i++) {
      if (colNums[i] <= colNums[i - 1]) {
        errors.push(`Column ${c + 1} is not strictly sorted ascending: ${colNums.join(', ')}.`);
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function generateTicketId(rng: RandomFloatFn): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'TKT-';
  for (let i = 0; i < 6; i++) {
    out += chars[randomInt(0, chars.length - 1, rng)];
  }
  return out;
}

/**
 * Generates a guaranteed-valid traditional Indian Tambola 3x9 ticket.
 */
export function generateTambolaTicket(
  rng: RandomFloatFn = Math.random,
  existingSignatures?: ReadonlySet<string>,
): TambolaTicket {
  const maxAttempts = 120;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const colCounts = createColumnCounts(rng);
    const mask = assignRowMask(colCounts, rng);
    if (!mask) continue;

    const grid = createEmptyGrid();

    for (let c = 0; c < TICKET_COLS; c++) {
      const [min, max] = COLUMN_RANGES[c];
      const pool: number[] = [];
      for (let n = min; n <= max; n++) {
        pool.push(n);
      }
      shuffleInPlace(pool, rng);
      const selected = pool.slice(0, colCounts[c]).sort((a, b) => a - b);

      let idx = 0;
      for (let r = 0; r < TICKET_ROWS; r++) {
        if (mask[r][c]) {
          grid[r][c] = selected[idx] as TicketCell;
          idx += 1;
        }
      }
    }

    const validation = validateTicketGrid(grid);
    if (!validation.valid) continue;

    const signature = computeTicketSignature(grid);
    if (existingSignatures && existingSignatures.has(signature) && attempt < maxAttempts - 1) {
      continue;
    }

    return {
      id: generateTicketId(rng),
      grid,
      numbers: extractTicketNumbers(grid),
      signature,
      createdAt: Date.now(),
    };
  }

  throw new Error('Failed to generate a valid unique Tambola ticket after maximum attempts.');
}

/**
 * Generates a batch of unique valid tickets for a multiplayer room (up to 10+ players).
 */
export function generateUniqueTickets(
  count: number,
  rng: RandomFloatFn = Math.random,
  reservedSignatures: ReadonlySet<string> = new Set(),
): TambolaTicket[] {
  const used = new Set<string>(reservedSignatures);
  const tickets: TambolaTicket[] = [];
  for (let i = 0; i < count; i++) {
    const ticket = generateTambolaTicket(rng, used);
    used.add(ticket.signature);
    tickets.push(ticket);
  }
  return tickets;
}
