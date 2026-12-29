import {
  limitToLast,
  onDisconnect,
  onValue,
  query,
  ref,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices } from './firebase';
import {
  pickNextOnlineNumber,
  startOnlineGame,
  submitOnlineClaim,
  updateOnlineGameControls,
} from './gameService';
import type { PublicRoomSummary, RoomVisibility, TambolaRoom } from '@/types/room';
import type { PickerSpeedSeconds } from '@/types/tambola';

function requireServices() {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured. Add your Firebase keys to .env to play online.');
  }
  return services;
}

export interface CreateRoomResponse {
  roomId: string;
  generatedPassword?: string;
  visibility: RoomVisibility;
}

export async function createOnlineRoom(params: {
  name: string;
  visibility: RoomVisibility;
  password?: string;
  intervalSeconds?: PickerSpeedSeconds;
  displayName: string;
  avatarColor: string;
}): Promise<CreateRoomResponse> {
  const { functions } = requireServices();
  const callable = httpsCallable<typeof params, CreateRoomResponse>(functions, 'createRoom');
  const res = await callable(params);
  return res.data;
}

export async function joinOnlineRoom(params: {
  roomId: string;
  password?: string;
  displayName: string;
  avatarColor: string;
}): Promise<{ roomId: string; reconnected?: boolean }> {
  const { functions } = requireServices();
  const callable = httpsCallable<typeof params, { roomId: string; reconnected?: boolean }>(
    functions,
    'joinRoom',
  );
  const res = await callable(params);
  return res.data;
}

export async function reconnectToRoom(roomId: string): Promise<{ ok: boolean; roomId: string }> {
  const { functions } = requireServices();
  const callable = httpsCallable<{ roomId: string }, { ok: boolean; roomId: string }>(
    functions,
    'reconnectRoom',
  );
  const res = await callable({ roomId });
  return res.data;
}

export async function claimHostIfDisconnected(
  roomId: string,
): Promise<{ transferred: boolean; hostUid: string; hostName?: string }> {
  const { functions } = requireServices();
  const callable = httpsCallable<
    { roomId: string },
    { transferred: boolean; hostUid: string; hostName?: string }
  >(functions, 'claimHostIfDisconnected');
  const res = await callable({ roomId });
  return res.data;
}

export async function leaveOnlineRoom(roomId: string): Promise<void> {
  const { functions } = requireServices();
  const callable = httpsCallable<{ roomId: string }, { ok: boolean }>(functions, 'leaveRoom');
  await callable({ roomId });
}

export async function setPlayerReady(roomId: string, uid: string, ready: boolean): Promise<void> {
  const { db } = requireServices();
  await update(ref(db, `rooms/${roomId}/players/${uid}`), {
    ready,
    lastSeen: serverTimestamp(),
  });
}

export function subscribePublicRooms(
  onRooms: (rooms: PublicRoomSummary[]) => void,
  onError: (err: Error) => void,
): () => void {
  const services = getFirebaseServices();
  if (!services) {
    onRooms([]);
    return () => undefined;
  }

  const roomsQuery = query(ref(services.db, 'publicRooms'), limitToLast(30));
  return onValue(
    roomsQuery,
    (snapshot) => {
      const list: PublicRoomSummary[] = [];
      if (snapshot.exists()) {
        snapshot.forEach((child) => {
          const val = child.val() as PublicRoomSummary;
          if (val && val.roomId) {
            list.push(val);
          }
        });
      }
      onRooms(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    (error) => onError(error),
  );
}

export function subscribeRoom(
  roomId: string,
  onRoom: (room: TambolaRoom | null) => void,
  onError: (err: Error) => void,
): () => void {
  const { db } = requireServices();
  const roomRef = ref(db, `rooms/${roomId}`);
  return onValue(
    roomRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onRoom(null);
        return;
      }
      const raw = snapshot.val() as TambolaRoom;
      onRoom({
        meta: raw.meta,
        players: raw.players ?? {},
        game: {
          ...raw.game,
          pickedNumbers: Array.isArray(raw.game?.pickedNumbers)
            ? raw.game.pickedNumbers
            : Object.values(raw.game?.pickedNumbers ?? {}),
          claims: raw.game?.claims ?? {},
        },
      });
    },
    (error) => onError(error),
  );
}

/**
 * Tracks real-time online/offline connection status using RTDB .info/connected + onDisconnect.
 */
export function attachRoomPresence(roomId: string, uid: string): () => void {
  const services = getFirebaseServices();
  if (!services) return () => undefined;

  const connectedRef = ref(services.db, '.info/connected');
  const onlineRef = ref(services.db, `rooms/${roomId}/players/${uid}/online`);
  const lastSeenRef = ref(services.db, `rooms/${roomId}/players/${uid}/lastSeen`);

  const unsubscribe = onValue(connectedRef, (snap) => {
    if (snap.val() === true) {
      void onDisconnect(onlineRef).set(false);
      void onDisconnect(lastSeenRef).set(serverTimestamp());
      void set(onlineRef, true);
      void set(lastSeenRef, serverTimestamp());
    }
  });

  return () => {
    unsubscribe();
    void set(onlineRef, false).catch(() => undefined);
  };
}

// Re-export game actions from gameService for backward compatibility
export { startOnlineGame, pickNextOnlineNumber, updateOnlineGameControls, submitOnlineClaim };
