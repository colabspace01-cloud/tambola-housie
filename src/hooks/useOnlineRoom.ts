import { useCallback, useEffect, useRef, useState } from 'react';
import {
  attachRoomPresence,
  claimHostIfDisconnected,
  leaveOnlineRoom,
  reconnectToRoom,
  setPlayerReady,
  subscribeRoom,
} from '@/services/roomService';
import {
  pickNextOnlineNumber,
  startOnlineGame,
  submitOnlineClaim,
  updateOnlineGameControls,
} from '@/services/gameService';
import type { TambolaRoom } from '@/types/room';
import type { PickerSpeedSeconds, WinningPatternId } from '@/types/tambola';

interface UseOnlineRoomOptions {
  roomId: string | null;
  uid: string | null;
  onNumberPicked?: (num: number, key: string) => void;
  onWinner?: (message: string) => void;
}

export function useOnlineRoom({ roomId, uid, onNumberPicked, onWinner }: UseOnlineRoomOptions) {
  const [room, setRoom] = useState<TambolaRoom | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(roomId));
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null,
  );
  const [manualMarks, setManualMarks] = useState<Set<number>>(() => new Set());
  const [autoMark, setAutoMark] = useState<boolean>(true);

  const prevPickedCountRef = useRef<number>(0);
  const prevClaimsCountRef = useRef<number>(0);
  const onNumberPickedRef = useRef(onNumberPicked);
  onNumberPickedRef.current = onNumberPicked;
  const onWinnerRef = useRef(onWinner);
  onWinnerRef.current = onWinner;

  useEffect(() => {
    if (!roomId || !uid) {
      setRoom(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    prevPickedCountRef.current = 0;
    prevClaimsCountRef.current = 0;
    setManualMarks(new Set());

    // Notify backend on reconnection (e.g. page refresh or deep link back to /room/:roomId)
    void reconnectToRoom(roomId).catch(() => undefined);

    const unsubscribeRoom = subscribeRoom(
      roomId,
      (nextRoom) => {
        setRoom(nextRoom);
        setLoading(false);
        if (!nextRoom) {
          setError('Room no longer exists or you are not a member of this room.');
          return;
        }

        const picked = nextRoom.game?.pickedNumbers ?? [];
        const current = nextRoom.game?.currentNumber ?? null;
        if (picked.length > prevPickedCountRef.current && current !== null) {
          onNumberPickedRef.current?.(current, `${roomId}-r${nextRoom.game.roundNumber}-${current}`);
        }
        prevPickedCountRef.current = picked.length;

        const claimValues = Object.values(nextRoom.game?.claims ?? {});
        if (claimValues.length > prevClaimsCountRef.current && claimValues.length > 0) {
          const newest = claimValues.sort((a, b) => (b?.claimedAt ?? 0) - (a?.claimedAt ?? 0))[0];
          if (newest) {
            onWinnerRef.current?.(`${newest.displayName} won ${newest.pattern}!`);
          }
        }
        prevClaimsCountRef.current = claimValues.length;
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );

    const detachPresence = attachRoomPresence(roomId, uid);

    return () => {
      unsubscribeRoom();
      detachPresence();
    };
  }, [roomId, uid]);

  const isHost = Boolean(room && uid && room.meta.hostUid === uid);
  const hostPlayer = room ? room.players[room.meta.hostUid] : null;
  const hostOffline = Boolean(hostPlayer && !hostPlayer.online);
  const autoPick = Boolean(room?.game?.autoPick);
  const paused = Boolean(room?.game?.paused);
  const status = room?.meta?.status;
  const intervalSeconds = (room?.game?.intervalSeconds ?? 4) as PickerSpeedSeconds;

  useEffect(() => {
    if (!roomId || !isHost || !autoPick || paused || status !== 'active') return;

    const timer = window.setInterval(() => {
      void pickNextOnlineNumber(roomId).catch(() => undefined);
    }, intervalSeconds * 1000);

    return () => window.clearInterval(timer);
  }, [roomId, isHost, autoPick, paused, status, intervalSeconds]);

  const toggleReady = useCallback(async () => {
    if (!roomId || !uid || !room) return;
    const currentReady = Boolean(room.players[uid]?.ready);
    try {
      await setPlayerReady(roomId, uid, !currentReady);
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    }
  }, [roomId, uid, room]);

  const startGame = useCallback(async () => {
    if (!roomId) return;
    setActionBusy(true);
    try {
      await startOnlineGame(roomId);
      setManualMarks(new Set());
      setFeedback({ type: 'success', text: 'Game started! Unique tickets assigned.' });
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setActionBusy(false);
    }
  }, [roomId]);

  const pickNext = useCallback(async () => {
    if (!roomId) return;
    setActionBusy(true);
    try {
      await pickNextOnlineNumber(roomId);
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setActionBusy(false);
    }
  }, [roomId]);

  const updateControls = useCallback(
    async (controls: { autoPick?: boolean; paused?: boolean; intervalSeconds?: PickerSpeedSeconds }) => {
      if (!roomId) return;
      try {
        await updateOnlineGameControls(roomId, controls);
      } catch (err) {
        setFeedback({ type: 'error', text: (err as Error).message });
      }
    },
    [roomId],
  );

  const submitClaim = useCallback(
    async (pattern: WinningPatternId) => {
      if (!roomId) return;
      setActionBusy(true);
      try {
        const res = await submitOnlineClaim(roomId, pattern);
        setFeedback({ type: res.valid ? 'success' : 'error', text: res.reason });
      } catch (err) {
        setFeedback({ type: 'error', text: (err as Error).message });
      } finally {
        setActionBusy(false);
      }
    },
    [roomId],
  );

  const requestHostTakeover = useCallback(async () => {
    if (!roomId) return;
    setActionBusy(true);
    try {
      const res = await claimHostIfDisconnected(roomId);
      if (res.transferred) {
        setFeedback({ type: 'info', text: `${res.hostName || 'New player'} is now the host.` });
      } else {
        setFeedback({
          type: 'info',
          text: 'Host must be offline for 45 seconds before host transfer is allowed.',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setActionBusy(false);
    }
  }, [roomId]);

  const leave = useCallback(async () => {
    if (!roomId) return;
    try {
      await leaveOnlineRoom(roomId);
    } catch {
      // ignore if room already gone
    }
  }, [roomId]);

  const toggleMarkNumber = useCallback((num: number) => {
    setManualMarks((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  }, []);

  return {
    room,
    loading,
    error,
    actionBusy,
    feedback,
    clearFeedback: () => setFeedback(null),
    isHost,
    hostOffline,
    myPlayer: room && uid ? room.players[uid] ?? null : null,
    manualMarks,
    autoMark,
    setAutoMark,
    toggleMarkNumber,
    toggleReady,
    startGame,
    pickNext,
    updateControls,
    submitClaim,
    requestHostTakeover,
    leave,
  };
}
