import { getDatabase } from 'firebase-admin/database';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { requireVerifiedAuth } from './auth';
import type { ServerTambolaTicket, TicketGrid } from './tickets';
import { enforceRateLimit, normalizeRoomId, REGION } from './validation';

export type WinningPatternId =
  | 'earlyFive'
  | 'topLine'
  | 'middleLine'
  | 'bottomLine'
  | 'fullHouse';

export const VALID_PATTERNS = new Set<WinningPatternId>([
  'earlyFive',
  'topLine',
  'middleLine',
  'bottomLine',
  'fullHouse',
]);

export interface ClaimValidationOutcome {
  valid: boolean;
  pattern: WinningPatternId;
  matchedNumbers: number[];
  missingNumbers: number[];
  reason: string;
}

export function validateServerClaim(
  pattern: WinningPatternId,
  grid: TicketGrid,
  announcedNumbers: number[],
): ClaimValidationOutcome {
  const announcedSet = new Set(announcedNumbers);
  const allNums = grid.flat().filter((v): v is number => typeof v === 'number');

  if (pattern === 'earlyFive') {
    const matched = allNums.filter((n) => announcedSet.has(n));
    const valid = matched.length >= 5;
    return {
      valid,
      pattern,
      matchedNumbers: matched.slice(0, 5).sort((a, b) => a - b),
      missingNumbers: [],
      reason: valid
        ? 'Valid Early Five verified by server!'
        : `Only ${matched.length} of 5 required numbers have been called.`,
    };
  }

  const target =
    pattern === 'topLine'
      ? grid[0].filter((v): v is number => typeof v === 'number')
      : pattern === 'middleLine'
        ? grid[1].filter((v): v is number => typeof v === 'number')
        : pattern === 'bottomLine'
          ? grid[2].filter((v): v is number => typeof v === 'number')
          : allNums;

  const matched = target.filter((n) => announcedSet.has(n));
  const missing = target.filter((n) => !announcedSet.has(n));
  const expected = pattern === 'fullHouse' ? 15 : 5;
  const valid = target.length === expected && missing.length === 0;

  return {
    valid,
    pattern,
    matchedNumbers: matched.sort((a, b) => a - b),
    missingNumbers: missing.sort((a, b) => a - b),
    reason: valid
      ? `Valid ${pattern} verified by server!`
      : `Claim rejected: missing ${missing.length} required number(s).`,
  };
}

/**
 * Callable: submitClaim
 * Validates a winning claim strictly against server-stored ticket and server-called numbers.
 * Uses an atomic RTDB transaction to prevent duplicate winners for the same pattern.
 */
export function createSubmitClaimHandler(onFullHouseCompleted: (roomId: string) => Promise<void>) {
  return onCall({ region: REGION }, async (request) => {
    const { uid } = requireVerifiedAuth(request);
    const data = (request.data ?? {}) as Record<string, unknown>;
    const roomId = normalizeRoomId(data.roomId);
    const pattern = data.pattern as WinningPatternId;

    if (!VALID_PATTERNS.has(pattern)) {
      throw new HttpsError('invalid-argument', 'Unknown winning pattern.');
    }

    const db = getDatabase();
    await enforceRateLimit(db, uid, 'submitClaim', 500);

    const roomSnap = await db.ref(`rooms/${roomId}`).get();
    if (!roomSnap.exists()) {
      throw new HttpsError('not-found', 'Room not found.');
    }

    const room = roomSnap.val() as {
      meta: { status: string; visibility: 'public' | 'private'; name: string };
      players?: Record<
        string,
        { displayName: string; ticket?: ServerTambolaTicket; bogies?: number }
      >;
      game?: {
        pickedNumbers?: number[];
        claims?: Partial<Record<WinningPatternId, { uid: string; displayName: string }>>;
      };
    };

    if (room.meta.status !== 'active') {
      throw new HttpsError('failed-precondition', 'Game is not currently active.');
    }

    const player = room.players?.[uid];
    if (!player || !player.ticket) {
      throw new HttpsError('permission-denied', 'You do not have an assigned ticket in this room.');
    }

    if (room.game?.claims?.[pattern]) {
      return {
        valid: false,
        pattern,
        matchedNumbers: [],
        missingNumbers: [],
        reason: `Already claimed by ${room.game.claims[pattern]?.displayName}.`,
      };
    }

    const pickedNumbers: number[] = Array.isArray(room.game?.pickedNumbers)
      ? room.game!.pickedNumbers
      : (Object.values(room.game?.pickedNumbers ?? {}) as number[]);

    const result = validateServerClaim(pattern, player.ticket.grid, pickedNumbers);

    // Record claim attempt in audit trail
    const attemptId = db.ref(`rooms/${roomId}/claimAttempts`).push().key;
    if (attemptId) {
      await db.ref(`rooms/${roomId}/claimAttempts/${attemptId}`).set({
        uid,
        displayName: player.displayName,
        pattern,
        valid: result.valid,
        calledCount: pickedNumbers.length,
        attemptedAt: Date.now(),
      });
    }

    if (!result.valid) {
      await db.ref(`rooms/${roomId}/players/${uid}/bogies`).set((player.bogies ?? 0) + 1);
      return result;
    }

    // Atomic transaction guarantees only the first valid claimant wins
    const claimRef = db.ref(`rooms/${roomId}/game/claims/${pattern}`);
    const tx = await claimRef.transaction((existing) => {
      if (existing !== null) return;
      return {
        pattern,
        uid,
        displayName: player.displayName,
        claimedAt: Date.now(),
        winningNumbers: result.matchedNumbers,
        calledCount: pickedNumbers.length,
      };
    });

    if (!tx.committed) {
      return {
        valid: false,
        pattern,
        matchedNumbers: [],
        missingNumbers: [],
        reason: 'Another player claimed this pattern just before you.',
      };
    }

    if (pattern === 'fullHouse') {
      const updates: Record<string, unknown> = {
        [`rooms/${roomId}/meta/status`]: 'completed',
        [`rooms/${roomId}/game/autoPick`]: false,
        [`rooms/${roomId}/game/endedAt`]: Date.now(),
      };
      if (room.meta.visibility === 'public') {
        updates[`publicRooms/${roomId}/status`] = 'completed';
      }
      await db.ref().update(updates);
      await onFullHouseCompleted(roomId);
    }

    return result;
  });
}
