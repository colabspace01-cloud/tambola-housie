import type { ClaimRecord, GameStatus, PickerSpeedSeconds, TambolaTicket, WinningPatternId } from './tambola';

export type RoomVisibility = 'public' | 'private';

export interface PublicRoomSummary {
  roomId: string;
  name: string;
  hostName: string;
  hostUid: string;
  playerCount: number;
  maxPlayers: number;
  status: GameStatus;
  createdAt: number;
  visibility: RoomVisibility;
}

export interface RoomPlayer {
  uid: string;
  displayName: string;
  avatarColor: string;
  isHost: boolean;
  ready: boolean;
  online: boolean;
  lastSeen: number;
  joinedAt: number;
  ticket?: TambolaTicket;
  ticketSignature?: string;
  bogies?: number;
}

export interface RoomGameState {
  roundNumber: number;
  currentNumber: number | null;
  pickedNumbers: number[];
  remainingCount: number;
  autoPick: boolean;
  paused: boolean;
  intervalSeconds: PickerSpeedSeconds;
  lastPickedAt: number | null;
  startedAt: number | null;
  endedAt: number | null;
  claims: Partial<Record<WinningPatternId, ClaimRecord>>;
}

export interface RoomMeta {
  roomId: string;
  name: string;
  visibility: RoomVisibility;
  hostUid: string;
  hostName: string;
  maxPlayers: number;
  status: GameStatus;
  createdAt: number;
  updatedAt: number;
}

export interface TambolaRoom {
  meta: RoomMeta;
  players: Record<string, RoomPlayer>;
  game: RoomGameState;
}
