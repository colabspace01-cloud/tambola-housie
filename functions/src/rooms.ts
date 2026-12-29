import { getDatabase } from 'firebase-admin/database';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { requireVerifiedAuth } from './auth';
import { generateServerTicket } from './tickets';
import {
  enforceRateLimit,
  generateRoomId,
  generateSecureRoomPassword,
  hashPassword,
  MAX_PLAYERS,
  normalizeRoomId,
  parseSpeed,
  REGION,
  sanitizeColor,
  sanitizeText,
  validatePasswordLengthOrThrow,
  validateRoomNameOrThrow,
  verifyPassword,
  type PasswordHashRecord,
} from './validation';

const STALE_ROOM_AGE_MS = 1000 * 60 * 60 * 12; // 12 hours
const HOST_OFFLINE_TRANSFER_MS = 1000 * 45; // 45 seconds offline before eligible transfer

async function allocateUniqueRoomId(): Promise<string> {
  const db = getDatabase();
  for (let i = 0; i < 12; i++) {
    const candidate = generateRoomId();
    const existsSnap = await db.ref(`rooms/${candidate}/meta`).get();
    if (!existsSnap.exists()) return candidate;
  }
  throw new HttpsError('internal', 'Could not allocate a unique Room ID. Please retry.');
}

export const createRoom = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const db = getDatabase();

  await enforceRateLimit(db, uid, 'createRoom', 2000);

  const name = validateRoomNameOrThrow(data.name);
  const visibility = data.visibility === 'private' ? 'private' : 'public';
  const displayName = sanitizeText(data.displayName, 32) || 'Host';
  const avatarColor = sanitizeColor(data.avatarColor);
  const intervalSeconds = parseSpeed(data.intervalSeconds);
  const roomId = await allocateUniqueRoomId();
  const now = Date.now();

  let generatedPassword: string | undefined;
  let passwordHash: PasswordHashRecord | undefined;

  if (visibility === 'private') {
    const supplied = validatePasswordLengthOrThrow(data.password);
    const rawPassword = supplied.length >= 4 ? supplied : generateSecureRoomPassword(8);
    if (supplied.length === 0) {
      generatedPassword = rawPassword;
    }
    passwordHash = hashPassword(rawPassword);
  }

  const ticket = generateServerTicket(new Set());

  const updates: Record<string, unknown> = {
    [`rooms/${roomId}`]: {
      meta: {
        roomId,
        name,
        visibility,
        hostUid: uid,
        hostName: displayName,
        maxPlayers: MAX_PLAYERS,
        status: 'waiting',
        createdAt: now,
        updatedAt: now,
      },
      players: {
        [uid]: {
          uid,
          displayName,
          avatarColor,
          isHost: true,
          ready: true,
          online: true,
          lastSeen: now,
          joinedAt: now,
          ticket,
          ticketSignature: ticket.signature,
          bogies: 0,
        },
      },
      game: {
        roundNumber: 1,
        currentNumber: null,
        pickedNumbers: [],
        remainingCount: 90,
        autoPick: false,
        paused: false,
        intervalSeconds,
        lastPickedAt: null,
        startedAt: null,
        endedAt: null,
        claims: {},
      },
    },
    [`roomSecrets/${roomId}`]: {
      deck: [],
      ...(passwordHash ? { passwordHash } : {}),
    },
  };

  if (visibility === 'public') {
    updates[`publicRooms/${roomId}`] = {
      roomId,
      name,
      hostName: displayName,
      hostUid: uid,
      playerCount: 1,
      maxPlayers: MAX_PLAYERS,
      status: 'waiting',
      createdAt: now,
      visibility: 'public',
    };
  }

  await db.ref().update(updates);

  return {
    roomId,
    visibility,
    ...(generatedPassword ? { generatedPassword } : {}),
  };
});

export const joinRoom = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const roomId = normalizeRoomId(data.roomId);
  const displayName = sanitizeText(data.displayName, 32) || 'Player';
  const avatarColor = sanitizeColor(data.avatarColor);
  const db = getDatabase();

  // Protect private room passwords from brute-force attempts
  await enforceRateLimit(db, uid, 'joinRoom', 1000);

  const metaSnap = await db.ref(`rooms/${roomId}/meta`).get();
  if (!metaSnap.exists()) {
    throw new HttpsError('not-found', 'Room not found. Check the Room ID and try again.');
  }
  const meta = metaSnap.val() as {
    visibility: 'public' | 'private';
    status: string;
    maxPlayers: number;
  };

  const existingPlayerSnap = await db.ref(`rooms/${roomId}/players/${uid}`).get();
  if (existingPlayerSnap.exists()) {
    await db.ref(`rooms/${roomId}/players/${uid}`).update({
      online: true,
      lastSeen: Date.now(),
    });
    return { roomId, reconnected: true };
  }

  if (meta.status !== 'waiting') {
    throw new HttpsError('failed-precondition', 'Cannot join — this game has already started.');
  }

  if (meta.visibility === 'private') {
    const suppliedPassword = sanitizeText(data.password, 24);
    if (!suppliedPassword) {
      throw new HttpsError('permission-denied', 'A password is required for this private room.');
    }
    const secretSnap = await db.ref(`roomSecrets/${roomId}/passwordHash`).get();
    if (!secretSnap.exists()) {
      throw new HttpsError('internal', 'Room security record is missing.');
    }
    const valid = verifyPassword(suppliedPassword, secretSnap.val() as PasswordHashRecord);
    if (!valid) {
      throw new HttpsError('permission-denied', 'Incorrect room password.');
    }
  }

  const playersSnap = await db.ref(`rooms/${roomId}/players`).get();
  const currentPlayers = (playersSnap.val() ?? {}) as Record<
    string,
    { ticketSignature?: string }
  >;
  const count = Object.keys(currentPlayers).length;
  if (count >= (meta.maxPlayers || MAX_PLAYERS)) {
    throw new HttpsError('resource-exhausted', 'This room is full (maximum 10 players).');
  }

  const existingSignatures = new Set<string>();
  for (const p of Object.values(currentPlayers)) {
    if (p.ticketSignature) existingSignatures.add(p.ticketSignature);
  }

  const ticket = generateServerTicket(existingSignatures);
  const now = Date.now();

  const updates: Record<string, unknown> = {
    [`rooms/${roomId}/players/${uid}`]: {
      uid,
      displayName,
      avatarColor,
      isHost: false,
      ready: false,
      online: true,
      lastSeen: now,
      joinedAt: now,
      ticket,
      ticketSignature: ticket.signature,
      bogies: 0,
    },
    [`rooms/${roomId}/meta/updatedAt`]: now,
  };

  if (meta.visibility === 'public') {
    updates[`publicRooms/${roomId}/playerCount`] = count + 1;
  }

  await db.ref().update(updates);
  return { roomId, reconnected: false };
});

export const reconnectRoom = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const roomId = normalizeRoomId((request.data as Record<string, unknown>)?.roomId);
  const db = getDatabase();

  const playerSnap = await db.ref(`rooms/${roomId}/players/${uid}`).get();
  if (!playerSnap.exists()) {
    throw new HttpsError('permission-denied', 'You are not a member of this room.');
  }

  const now = Date.now();
  await db.ref(`rooms/${roomId}/players/${uid}`).update({
    online: true,
    lastSeen: now,
  });

  return { ok: true, roomId, reconnectedAt: now };
});

/**
 * Safely transfers host privileges to the earliest-joined online player
 * if the current host has been disconnected beyond HOST_OFFLINE_TRANSFER_MS.
 */
export const claimHostIfDisconnected = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const roomId = normalizeRoomId((request.data as Record<string, unknown>)?.roomId);
  const db = getDatabase();

  const roomSnap = await db.ref(`rooms/${roomId}`).get();
  if (!roomSnap.exists()) {
    throw new HttpsError('not-found', 'Room not found.');
  }

  const room = roomSnap.val() as {
    meta: { hostUid: string; visibility: 'public' | 'private' };
    players?: Record<
      string,
      { uid: string; displayName: string; online: boolean; lastSeen: number; joinedAt: number }
    >;
  };

  const players = room.players ?? {};
  if (!players[uid]) {
    throw new HttpsError('permission-denied', 'Only room members can request host transfer.');
  }

  const currentHost = players[room.meta.hostUid];
  const now = Date.now();
  if (currentHost && (currentHost.online || now - (currentHost.lastSeen ?? 0) < HOST_OFFLINE_TRANSFER_MS)) {
    return { transferred: false, hostUid: room.meta.hostUid };
  }

  const candidates = Object.values(players)
    .filter((p) => p.online && p.uid !== room.meta.hostUid)
    .sort((a, b) => a.joinedAt - b.joinedAt);

  if (candidates.length === 0) {
    return { transferred: false, hostUid: room.meta.hostUid };
  }

  const nextHost = candidates[0];
  const updates: Record<string, unknown> = {
    [`rooms/${roomId}/meta/hostUid`]: nextHost.uid,
    [`rooms/${roomId}/meta/hostName`]: nextHost.displayName,
    [`rooms/${roomId}/meta/updatedAt`]: now,
    [`rooms/${roomId}/players/${nextHost.uid}/isHost`]: true,
  };
  if (currentHost) {
    updates[`rooms/${roomId}/players/${currentHost.uid}/isHost`] = false;
  }
  if (room.meta.visibility === 'public') {
    updates[`publicRooms/${roomId}/hostUid`] = nextHost.uid;
    updates[`publicRooms/${roomId}/hostName`] = nextHost.displayName;
  }

  await db.ref().update(updates);
  return { transferred: true, hostUid: nextHost.uid, hostName: nextHost.displayName };
});

export const leaveRoom = onCall({ region: REGION }, async (request) => {
  const { uid } = requireVerifiedAuth(request);
  const roomId = normalizeRoomId((request.data as Record<string, unknown>)?.roomId);
  const db = getDatabase();

  const roomSnap = await db.ref(`rooms/${roomId}`).get();
  if (!roomSnap.exists()) return { ok: true };

  const room = roomSnap.val() as {
    meta: { hostUid: string; visibility: 'public' | 'private' };
    players?: Record<string, { uid: string; displayName: string; joinedAt: number }>;
  };
  const players = { ...(room.players ?? {}) };
  if (!players[uid]) return { ok: true };

  delete players[uid];
  const remaining = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);

  if (remaining.length === 0) {
    await db.ref().update({
      [`rooms/${roomId}`]: null,
      [`roomSecrets/${roomId}`]: null,
      [`publicRooms/${roomId}`]: null,
    });
    return { ok: true, roomClosed: true };
  }

  const updates: Record<string, unknown> = {
    [`rooms/${roomId}/players/${uid}`]: null,
    [`rooms/${roomId}/meta/updatedAt`]: Date.now(),
  };

  if (room.meta.hostUid === uid) {
    const nextHost = remaining[0];
    updates[`rooms/${roomId}/meta/hostUid`] = nextHost.uid;
    updates[`rooms/${roomId}/meta/hostName`] = nextHost.displayName;
    updates[`rooms/${roomId}/players/${nextHost.uid}/isHost`] = true;
    if (room.meta.visibility === 'public') {
      updates[`publicRooms/${roomId}/hostUid`] = nextHost.uid;
      updates[`publicRooms/${roomId}/hostName`] = nextHost.displayName;
    }
  }

  if (room.meta.visibility === 'public') {
    updates[`publicRooms/${roomId}/playerCount`] = remaining.length;
  }

  await db.ref().update(updates);
  return { ok: true, roomClosed: false };
});

/**
 * Scheduled cleanup job removing stale rooms older than 12 hours to keep RTDB storage clean.
 */
export const cleanupExpiredRooms = onSchedule(
  { schedule: 'every 6 hours', region: REGION },
  async () => {
    const db = getDatabase();
    const roomsSnap = await db.ref('rooms').get();
    if (!roomsSnap.exists()) return;

    const cutoff = Date.now() - STALE_ROOM_AGE_MS;
    const updates: Record<string, null> = {};

    roomsSnap.forEach((child) => {
      const updatedAt = child.child('meta/updatedAt').val() as number | null;
      const roomId = child.key;
      if (roomId && typeof updatedAt === 'number' && updatedAt < cutoff) {
        updates[`rooms/${roomId}`] = null;
        updates[`roomSecrets/${roomId}`] = null;
        updates[`publicRooms/${roomId}`] = null;
      }
    });

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }
  },
);
