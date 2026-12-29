import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices } from './firebase';
import { validateClaim, getPatternProgress } from '@/core/winningPatterns';
import type {
  ClaimValidationResult,
  PickerSpeedSeconds,
  TicketGrid,
  WinningPatternId,
} from '@/types/tambola';

function requireFunctions() {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured. Add your Firebase keys to .env to play online.');
  }
  return services.functions;
}

/**
 * Starts (or restarts) a server-authoritative game round. Host only.
 */
export async function startOnlineGame(roomId: string): Promise<{ ok: boolean; roundNumber: number }> {
  const functions = requireFunctions();
  const callable = httpsCallable<{ roomId: string }, { ok: boolean; roundNumber: number }>(
    functions,
    'startGame',
  );
  const res = await callable({ roomId });
  return res.data;
}

/**
 * Draws the next unique coin from the server-only shuffled deck. Host only.
 */
export async function pickNextOnlineNumber(
  roomId: string,
): Promise<{ picked: number | null; remainingCount: number }> {
  const functions = requireFunctions();
  const callable = httpsCallable<
    { roomId: string },
    { picked: number | null; remainingCount: number }
  >(functions, 'pickNextNumber');
  const res = await callable({ roomId });
  return res.data;
}

/**
 * Updates auto-pick, pause/resume, or interval speed on the server. Host only.
 */
export async function updateOnlineGameControls(
  roomId: string,
  controls: { autoPick?: boolean; paused?: boolean; intervalSeconds?: PickerSpeedSeconds },
): Promise<void> {
  const functions = requireFunctions();
  const callable = httpsCallable<{ roomId: string } & typeof controls, { ok: boolean }>(
    functions,
    'updateGameControls',
  );
  await callable({ roomId, ...controls });
}

/**
 * Submits a winning claim to be strictly verified on the server.
 */
export async function submitOnlineClaim(
  roomId: string,
  pattern: WinningPatternId,
): Promise<ClaimValidationResult> {
  const functions = requireFunctions();
  const callable = httpsCallable<
    { roomId: string; pattern: WinningPatternId },
    ClaimValidationResult
  >(functions, 'submitClaim');
  const res = await callable({ roomId, pattern });
  return res.data;
}

/**
 * Local helper for Computer & Practice modes only.
 * Multiplayer always uses `submitOnlineClaim` (server-authoritative).
 */
export function evaluateLocalClaim(
  pattern: WinningPatternId,
  grid: TicketGrid,
  calledNumbers: ReadonlyArray<number>,
): ClaimValidationResult {
  return validateClaim(pattern, grid, calledNumbers);
}

export function computePatternProgress(
  pattern: WinningPatternId,
  grid: TicketGrid,
  calledNumbers: ReadonlyArray<number>,
) {
  return getPatternProgress(pattern, grid, calledNumbers);
}
