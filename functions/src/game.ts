import { getDatabase, ServerValue } from 'firebase-admin/database';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { requireVerifiedAuth } from './auth';
import {
  createServerShuffledDeck,
  generateServerTicket,
  type ServerTambolaTicket,
} from './tickets';
import type { WinningPatternId } from './winnings';
import { enforceRateLimit, normalizeRoomId, parseSpeed, REGION } from './validation';

export async function recordRoomHistory(roomId: string): Promise<void> {
  const db = getDatabase();
  const snap = await db.ref(`rooms/${roomId}`).get();
  if (!snap.exists()) return;

  const room = snap.val() as {
    meta: { name: string; visibility: 'public' | 'private' };
    players?: Record<string, { uid: string }>;
    game?: {
      roundNumber?: number;
      pickedNumbers?: number[];
      claims?: Partial<Record<WinningPatternId, { uid: string; displayName: string }>>;
    };
  };

  const playerIds = Object.keys(room.players ?? {});
  const claims = room.game?.claims ?? {};
  const calledCount = Array.isArray(room.game?.pickedNumbers)
    ? room.game!.pickedNumbers.length
    : Object.values(room.game?.pickedNumbers ?? {}).length;
  const entryId = `${roomId}-r${room.game?.roundNumber ?? 1}`;
  const now = Date.now();
  const updates: Record<string, unknown> = {};

  for (const pid of playerIds) {
    const wonPatterns = (Object.entries(claims) as Array<[WinningPatternId, { uid: string }]>)
      .filter(([, c]) => c && c.uid === pid)
      .map(([pat]) => pat);

    updates[`users/${pid}/history/${entryId}`] = {
      id: entryId,
      mode: room.meta.visibility === 'private' ? 'friends' : 'online',
      roomId,
      roomName: room.meta.name,
      playedAt: now,
      calledCount,
      patternsWon: wonPatterns,
      result: wonPatterns.length > 0 ? 'won' : 'completed',
      totalPlayers: playerIds.length,
    };
    updates[`users/${pid}/stats/gamesPlayed`] = ServerValue.increment(1);
    if (wonPatterns.length > 0) {
      updates[`users/${pid}/stats/gamesWon`] = ServerValue.increment(1);
      updates[`users/${pid}/stats/totalClaims`] = ServerValue.increment(wonPatterns.length);
      if (wonPatterns.includes('fullHouse')) {
        updates[`users/${pid}/stats/fullHouseWins`] = ServerValue.increment(1);
      }
    }
  }

  if (Object.keys(updates).length > 0) {
    await db.ref().update(updates);
  }
}

export const startGame = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const roomId = normalizeRoomId((request.data as Record<string, unknown>)?.roomId);
  const db = getDatabase();

  const roomSnap = await db.ref(`rooms/${roomId}`).get();
  if (!roomSnap.exists()) throw new HttpsError('not-found', 'Room not found.');

  const room = roomSnap.val() as {
    meta: { hostUid: string; visibility: 'public' | 'private'; status: string };
    players?: Record<string, { uid: string; ticket?: ServerTambolaTicket }>;
    game?: { roundNumber?: number; intervalSeconds?: number };
  };

  if (room.meta.hostUid !== uid) {
    throw new HttpsError('permission-denied', 'Only the room host can start the game.');
  }

  const playerIds = Object.keys(room.players ?? {});
  if (playerIds.length === 0) {
    throw new HttpsError('failed-precondition', 'Cannot start an empty room.');
  }

  const usedSigs = new Set<string>();
  const now = Date.now();
  const nextRound = room.meta.status === 'completed' ? (room.game?.roundNumber ?? 1) + 1 : 1;
  const deck = createServerShuffledDeck();

  const updates: Record<string, unknown> = {
    [`rooms/${roomId}/meta/status`]: 'active',
    [`rooms/${roomId}/meta/updatedAt`]: now,
    [`rooms/${roomId}/game`]: {
      roundNumber: nextRound,
      currentNumber: null,
      pickedNumbers: [],
      remainingCount: 90,
      autoPick: true,
      paused: false,
      intervalSeconds: parseSpeed(room.game?.intervalSeconds),
      lastPickedAt: null,
      startedAt: now,
      endedAt: null,
      claims: {},
    },
    [`roomSecrets/${roomId}/deck`]: deck,
  };

  // Assign fresh unique valid tickets to every player for this round
  for (const pid of playerIds) {
    const ticket = generateServerTicket(usedSigs);
    usedSigs.add(ticket.signature);
    updates[`rooms/${roomId}/players/${pid}/ticket`] = ticket;
    updates[`rooms/${roomId}/players/${pid}/ticketSignature`] = ticket.signature;
    updates[`rooms/${roomId}/players/${pid}/bogies`] = 0;
  }

  if (room.meta.visibility === 'public') {
    updates[`publicRooms/${roomId}/status`] = 'active';
  }

  await db.ref().update(updates);
  return { ok: true, roundNumber: nextRound };
});

export const pickNextNumber = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const roomId = normalizeRoomId((request.data as Record<string, unknown>)?.roomId);
  const db = getDatabase();

  await enforceRateLimit(db, uid, 'pickNextNumber', 800);

  const metaSnap = await db.ref(`rooms/${roomId}/meta`).get();
  if (!metaSnap.exists()) throw new HttpsError('not-found', 'Room not found.');
  const meta = metaSnap.val() as {
    hostUid: string;
    status: string;
    visibility: 'public' | 'private';
  };

  if (meta.hostUid !== uid) {
    throw new HttpsError('permission-denied', 'Only the room host can pick numbers.');
  }
  if (meta.status !== 'active') {
    throw new HttpsError('failed-precondition', 'Game is not currently active.');
  }

  const gameSnap = await db.ref(`rooms/${roomId}/game`).get();
  const game = (gameSnap.val() ?? {}) as {
    paused?: boolean;
    pickedNumbers?: number[];
  };
  if (game.paused) {
    return {
      picked: null,
      remainingCount: 90 - (Array.isArray(game.pickedNumbers) ? game.pickedNumbers.length : 0),
    };
  }

  let picked: number | null = null;
  let remainingDeckLength = 0;
  await db.ref(`roomSecrets/${roomId}/deck`).transaction((currentDeck: number[] | null) => {
    if (!Array.isArray(currentDeck) || currentDeck.length === 0) {
      picked = null;
      remainingDeckLength = 0;
      return currentDeck;
    }
    const [next, ...rest] = currentDeck;
    picked = next;
    remainingDeckLength = rest.length;
    return rest;
  });

  if (picked === null) {
    const endUpdates: Record<string, unknown> = {
      [`rooms/${roomId}/meta/status`]: 'completed',
      [`rooms/${roomId}/game/autoPick`]: false,
      [`rooms/${roomId}/game/remainingCount`]: 0,
      [`rooms/${roomId}/game/endedAt`]: Date.now(),
    };
    if (meta.visibility === 'public') {
      endUpdates[`publicRooms/${roomId}/status`] = 'completed';
    }
    await db.ref().update(endUpdates);
    await recordRoomHistory(roomId);
    return { picked: null, remainingCount: 0 };
  }

  const existingPicked: number[] = Array.isArray(game.pickedNumbers)
    ? game.pickedNumbers
    : (Object.values(game.pickedNumbers ?? {}) as number[]);
  const nextPicked = existingPicked.includes(picked)
    ? existingPicked
    : [...existingPicked, picked];

  await db.ref(`rooms/${roomId}/game`).update({
    currentNumber: picked,
    pickedNumbers: nextPicked,
    remainingCount: remainingDeckLength,
    lastPickedAt: Date.now(),
  });

  return { picked, remainingCount: remainingDeckLength };
});

export const updateGameControls = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const roomId = normalizeRoomId(data.roomId);
  const db = getDatabase();

  const metaSnap = await db.ref(`rooms/${roomId}/meta`).get();
  if (!metaSnap.exists()) throw new HttpsError('not-found', 'Room not found.');
  const meta = metaSnap.val() as { hostUid: string };
  if (meta.hostUid !== uid) {
    throw new HttpsError('permission-denied', 'Only the room host can change game controls.');
  }

  const patch: Record<string, unknown> = {};
  if (typeof data.autoPick === 'boolean') patch.autoPick = data.autoPick;
  if (typeof data.paused === 'boolean') patch.paused = data.paused;
  if (data.intervalSeconds !== undefined) patch.intervalSeconds = parseSpeed(data.intervalSeconds);

  if (Object.keys(patch).length > 0) {
    await db.ref(`rooms/${roomId}/game`).update(patch);
  }
  return { ok: true };
});
