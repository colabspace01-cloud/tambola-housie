import { useCallback, useEffect, useRef, useState } from 'react';
import { createCoinPicker, pickNextCoin, type CoinPickerState } from '@/core/coinPicker';
import { generateTambolaTicket } from '@/core/ticketGenerator';
import { PATTERN_MAP, validateClaim } from '@/core/winningPatterns';
import type {
  ClaimRecord,
  ClaimValidationResult,
  GameMode,
  GameStatus,
  PickerSpeedSeconds,
  TambolaTicket,
  WinningPatternId,
} from '@/types/tambola';

interface UseLocalGameOptions {
  mode: Extract<GameMode, 'computer' | 'practice'>;
  playerName: string;
  playerUid: string;
  onNumberPicked?: (num: number, key: string) => void;
  onWinner?: (message: string) => void;
  onGameCompleted?: (summary: {
    id: string;
    mode: 'computer' | 'practice';
    calledCount: number;
    patternsWon: WinningPatternId[];
  }) => void;
  onBogie?: () => void;
}

export function useLocalGame({
  mode,
  playerName,
  playerUid,
  onNumberPicked,
  onWinner,
  onGameCompleted,
  onBogie,
}: UseLocalGameOptions) {
  const [roundId, setRoundId] = useState<string>(() => `local-${Date.now()}`);
  const [ticket, setTicket] = useState<TambolaTicket>(() => generateTambolaTicket());
  const [picker, setPicker] = useState<CoinPickerState>(() => createCoinPicker());
  const [status, setStatus] = useState<GameStatus>('active');
  const [autoPick, setAutoPick] = useState<boolean>(mode === 'computer');
  const [intervalSeconds, setIntervalSeconds] = useState<PickerSpeedSeconds>(4);
  const [autoMark, setAutoMark] = useState<boolean>(mode === 'practice');
  const [manualMarks, setManualMarks] = useState<Set<number>>(() => new Set());
  const [claims, setClaims] = useState<Partial<Record<WinningPatternId, ClaimRecord>>>({});
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [bogies, setBogies] = useState<number>(0);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);

  const completedReportedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const pickerRef = useRef(picker);
  pickerRef.current = picker;
  const roundIdRef = useRef(roundId);
  roundIdRef.current = roundId;
  const onNumberPickedRef = useRef(onNumberPicked);
  onNumberPickedRef.current = onNumberPicked;

  const pickNext = useCallback(() => {
    const current = pickerRef.current;
    if (current.isExhausted) {
      setStatus('completed');
      setAutoPick(false);
      setEndedAt((prev) => prev ?? Date.now());
      return null;
    }

    const { nextState, picked } = pickNextCoin(current);
    setPicker(nextState);

    if (picked !== null) {
      onNumberPickedRef.current?.(picked, `${roundIdRef.current}-${picked}`);
    }

    if (nextState.isExhausted) {
      setStatus('completed');
      setAutoPick(false);
      setEndedAt(Date.now());
    }
    return picked;
  }, []);

  // Auto-pick timer
  useEffect(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (autoPick && status === 'active' && !picker.isExhausted) {
      timerRef.current = window.setInterval(() => {
        pickNext();
      }, intervalSeconds * 1000);
    }

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoPick, status, intervalSeconds, picker.isExhausted, pickNext]);

  // Report completion once
  useEffect(() => {
    if (status === 'completed' && !completedReportedRef.current) {
      completedReportedRef.current = true;
      const wonPatterns = (Object.values(claims) as ClaimRecord[])
        .filter((c) => c.uid === playerUid)
        .map((c) => c.pattern);
      onGameCompleted?.({
        id: roundId,
        mode,
        calledCount: picker.pickedNumbers.length,
        patternsWon: wonPatterns,
      });
    }
  }, [status, claims, playerUid, roundId, mode, picker.pickedNumbers.length, onGameCompleted]);

  const togglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === 'completed') return prev;
      return prev === 'paused' ? 'active' : 'paused';
    });
  }, []);

  const toggleAutoPick = useCallback(() => {
    if (status === 'completed' || picker.isExhausted) return;
    setAutoPick((prev) => !prev);
    if (status === 'paused') setStatus('active');
  }, [status, picker.isExhausted]);

  const toggleMarkNumber = useCallback((num: number) => {
    setManualMarks((prev) => {
      const next = new Set(prev);
      if (next.has(num)) {
        next.delete(num);
      } else {
        next.add(num);
      }
      return next;
    });
  }, []);

  const regenerateTicket = useCallback(() => {
    if (picker.pickedNumbers.length > 0 && mode !== 'practice') {
      setLastFeedback({
        type: 'info',
        text: 'Start a new round to change tickets once numbers are being called.',
      });
      return;
    }
    setTicket(generateTambolaTicket());
    setManualMarks(new Set());
    setLastFeedback({ type: 'info', text: 'Fresh valid Tambola ticket generated!' });
  }, [picker.pickedNumbers.length, mode]);

  const submitClaim = useCallback(
    (pattern: WinningPatternId): ClaimValidationResult => {
      if (claims[pattern]) {
        const msg = `${PATTERN_MAP[pattern].label} has already been claimed.`;
        setLastFeedback({ type: 'info', text: msg });
        return { valid: false, pattern, matchedNumbers: [], missingNumbers: [], reason: msg };
      }

      const result = validateClaim(pattern, ticket.grid, picker.pickedNumbers);
      if (result.valid) {
        const record: ClaimRecord = {
          pattern,
          uid: playerUid,
          displayName: playerName,
          claimedAt: Date.now(),
          winningNumbers: result.matchedNumbers,
          calledCount: picker.pickedNumbers.length,
        };
        const updatedClaims = { ...claims, [pattern]: record };
        setClaims(updatedClaims);
        const message = `${PATTERN_MAP[pattern].label} claimed successfully!`;
        setLastFeedback({ type: 'success', text: message });
        onWinner?.(`Congratulations ${playerName}! ${PATTERN_MAP[pattern].label} winner!`);

        if (pattern === 'fullHouse') {
          setStatus('completed');
          setAutoPick(false);
          setEndedAt(Date.now());
        }
      } else {
        setBogies((b) => b + 1);
        onBogie?.();
        setLastFeedback({ type: 'error', text: `Bogie! ${result.reason}` });
      }
      return result;
    },
    [claims, ticket.grid, picker.pickedNumbers, playerUid, playerName, onWinner, onBogie],
  );

  const newGame = useCallback(
    (keepTicket = false) => {
      completedReportedRef.current = false;
      setRoundId(`local-${Date.now()}`);
      if (!keepTicket) {
        setTicket(generateTambolaTicket());
      }
      setPicker(createCoinPicker());
      setStatus('active');
      setAutoPick(mode === 'computer');
      setManualMarks(new Set());
      setClaims({});
      setBogies(0);
      setLastFeedback(null);
      setStartedAt(Date.now());
      setEndedAt(null);
    },
    [mode],
  );

  const clearFeedback = useCallback(() => setLastFeedback(null), []);

  return {
    roundId,
    ticket,
    picker,
    status,
    autoPick,
    intervalSeconds,
    autoMark,
    manualMarks,
    claims,
    bogies,
    lastFeedback,
    startedAt,
    endedAt,
    pickNext,
    togglePause,
    toggleAutoPick,
    setIntervalSeconds,
    setAutoMark,
    toggleMarkNumber,
    regenerateTicket,
    submitClaim,
    newGame,
    clearFeedback,
  };
}
