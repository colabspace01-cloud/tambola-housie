import { describe, expect, it } from 'vitest';
import { createCoinPicker, getRecentNumbers, pickNextCoin, TOTAL_NUMBERS } from '../coinPicker';

describe('Tambola coin picker', () => {
  it('draws all 90 numbers exactly once with zero duplicates', () => {
    let state = createCoinPicker();
    expect(state.remainingCount).toBe(TOTAL_NUMBERS);
    expect(state.currentNumber).toBeNull();

    const seen = new Set<number>();
    for (let i = 0; i < TOTAL_NUMBERS; i++) {
      const { nextState, picked } = pickNextCoin(state);
      expect(picked).not.toBeNull();
      expect(picked!).toBeGreaterThanOrEqual(1);
      expect(picked!).toBeLessThanOrEqual(90);
      expect(seen.has(picked!)).toBe(false);
      seen.add(picked!);
      state = nextState;
      expect(state.remainingCount).toBe(TOTAL_NUMBERS - (i + 1));
    }

    expect(seen.size).toBe(TOTAL_NUMBERS);
    expect(state.isExhausted).toBe(true);

    const extra = pickNextCoin(state);
    expect(extra.picked).toBeNull();
    expect(extra.nextState.pickedNumbers).toHaveLength(90);
  });

  it('returns recent numbers newest-first', () => {
    expect(getRecentNumbers([5, 12, 44, 79, 90], 3)).toEqual([90, 79, 44]);
  });
});
