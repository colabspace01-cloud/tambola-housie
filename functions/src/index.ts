import { initializeApp } from 'firebase-admin/app';
import { syncUserProfile } from './auth';
import { pickNextNumber, recordRoomHistory, startGame, updateGameControls } from './game';
import {
  claimHostIfDisconnected,
  cleanupExpiredRooms,
  createRoom,
  joinRoom,
  leaveRoom,
  reconnectRoom,
} from './rooms';
import { createSubmitClaimHandler } from './winnings';

initializeApp();

export const submitClaim = createSubmitClaimHandler(recordRoomHistory);

export {
  syncUserProfile,
  createRoom,
  joinRoom,
  leaveRoom,
  reconnectRoom,
  claimHostIfDisconnected,
  cleanupExpiredRooms,
  startGame,
  pickNextNumber,
  updateGameControls,
};
