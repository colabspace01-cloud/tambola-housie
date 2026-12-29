import type { GameMode, WinningPatternId } from './tambola';

export interface PlayerProfile {
  uid: string;
  displayName: string;
  email?: string;
  isGuest: boolean;
  avatarColor: string;
  createdAt: number;
  updatedAt: number;
}

export interface PlayerStats {
  gamesPlayed: number;
  gamesWon: number;
  totalClaims: number;
  fullHouseWins: number;
  bogies: number;
}

export interface GameHistoryEntry {
  id: string;
  mode: GameMode;
  roomId?: string;
  roomName?: string;
  playedAt: number;
  calledCount: number;
  patternsWon: WinningPatternId[];
  result: 'won' | 'completed' | 'left';
  totalPlayers: number;
  winnersSummary?: string;
}
