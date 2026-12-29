import { describe, expect, it } from 'vitest';
import { getNumberName, NUMBER_NAMES } from '../numberNames';

describe('Telugu and English number dictionary (1-90)', () => {
  it('defines non-empty Telugu, English, transliteration, and classic calls for 1..90', () => {
    for (let n = 1; n <= 90; n++) {
      const entry = NUMBER_NAMES[n];
      expect(entry).toBeDefined();
      expect(entry.english.length).toBeGreaterThan(0);
      expect(entry.telugu.length).toBeGreaterThan(0);
      expect(entry.teluguTranslit.length).toBeGreaterThan(0);
      expect(entry.classicCall.length).toBeGreaterThan(0);
    }
  });

  it('matches standard Telugu and English wording for key numbers', () => {
    expect(getNumberName(1).telugu).toBe('ఒకటి');
    expect(getNumberName(25).telugu).toBe('ఇరవై ఐదు');
    expect(getNumberName(25).english).toBe('Twenty Five');
    expect(getNumberName(50).telugu).toBe('యాభై');
    expect(getNumberName(90).telugu).toBe('తొంభై');
    expect(getNumberName(90).english).toBe('Ninety');
  });
});
