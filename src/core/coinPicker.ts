import type { RandomFloatFn } from './ticketGenerator';

export const TOTAL_NUMBERS = 90;

export interface CoinPickerState {
  deck: number[];
  pickedNumbers: number[];
  currentNumber: number | null;
  remainingCount: number;
  isExhausted: boolean;
}

export function createShuffledDeck(rng: RandomFloatFn = Math.random): number[] {
  const deck = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function createCoinPicker(rng: RandomFloatFn = Math.random): CoinPickerState {
  return {
    deck: createShuffledDeck(rng),
    pickedNumbers: [],
    currentNumber: null,
    remainingCount: TOTAL_NUMBERS,
    isExhausted: false,
  };
}

/**
 * Pure transition: draws the next unpicked number from 1..90 without ever repeating.
 */
export function pickNextCoin(state: CoinPickerState): {
  nextState: CoinPickerState;
  picked: number | null;
} {
  if (state.deck.length === 0) {
    return {
      nextState: { ...state, remainingCount: 0, isExhausted: true },
      picked: null,
    };
  }

  const [picked, ...rest] = state.deck;
  if (state.pickedNumbers.includes(picked)) {
    // Defensive invariant check; Fisher-Yates deck never contains duplicates.
    return pickNextCoin({
      ...state,
      deck: rest,
      remainingCount: rest.length,
      isExhausted: rest.length === 0,
    });
  }

  const pickedNumbers = [...state.pickedNumbers, picked];
  return {
    nextState: {
      deck: rest,
      pickedNumbers,
      currentNumber: picked,
      remainingCount: rest.length,
      isExhausted: rest.length === 0,
    },
    picked,
  };
}

export function getRecentNumbers(pickedNumbers: number[], count = 12): number[] {
  if (count <= 0) return [];
  return [...pickedNumbers].reverse().slice(0, count);
}
