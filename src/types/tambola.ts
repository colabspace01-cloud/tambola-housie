export type TicketCell = number | null;

/**
 * Standard Indian Tambola 3x9 ticket grid.
 * Exactly 3 rows, 9 columns, 15 numbers total, 5 numbers per row.
 */
export type TicketGrid = [
  [TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell],
  [TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell],
  [TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell, TicketCell],
];

export interface TambolaTicket {
  id: string;
  grid: TicketGrid;
  numbers: number[];
  signature: string;
  createdAt: number;
}

export type WinningPatternId =
  | 'earlyFive'
  | 'topLine'
  | 'middleLine'
  | 'bottomLine'
  | 'fullHouse';

export interface WinningPatternMeta {
  id: WinningPatternId;
  label: string;
  teluguLabel: string;
  description: string;
  requiredCount: number;
  points: number;
}

export interface ClaimRecord {
  pattern: WinningPatternId;
  uid: string;
  displayName: string;
  claimedAt: number;
  winningNumbers: number[];
  calledCount: number;
}

export interface ClaimValidationResult {
  valid: boolean;
  pattern: WinningPatternId;
  matchedNumbers: number[];
  missingNumbers: number[];
  reason: string;
}

export type GameMode = 'computer' | 'practice' | 'online' | 'friends';

export type GameStatus = 'waiting' | 'active' | 'paused' | 'completed';

export type PickerSpeedSeconds = 2 | 3 | 4 | 6;

export interface TicketValidationResult {
  valid: boolean;
  errors: string[];
}
