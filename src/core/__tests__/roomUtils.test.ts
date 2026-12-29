import { describe, expect, it } from 'vitest';
import {
  isValidRoomId,
  MAX_PLAYERS_PER_ROOM,
  sanitizeRoomId,
  validateAccountPassword,
  validateDisplayName,
  validateEmail,
  validateRoomName,
  validateRoomPassword,
} from '../roomUtils';

describe('Room & input validation utilities', () => {
  it('enforces maximum 10 players per room', () => {
    expect(MAX_PLAYERS_PER_ROOM).toBe(10);
  });

  it('sanitizes and validates Room IDs', () => {
    expect(sanitizeRoomId(' tmb-7k4p9a ')).toBe('TMB-7K4P9A');
    expect(isValidRoomId('TMB-7K4P9A')).toBe(true);
    expect(isValidRoomId('TMB-AB')).toBe(false);
    expect(isValidRoomId('INVALID-123456')).toBe(false);
  });

  it('validates room name and room password constraints', () => {
    expect(validateRoomName('ab')).not.toBeNull();
    expect(validateRoomName('Family Housie')).toBeNull();
    expect(validateRoomPassword('12')).not.toBeNull();
    expect(validateRoomPassword('pass1234')).toBeNull();
  });

  it('validates user account fields', () => {
    expect(validateDisplayName('A')).not.toBeNull();
    expect(validateDisplayName('Srinivas')).toBeNull();
    expect(validateEmail('not-an-email')).not.toBeNull();
    expect(validateEmail('player@example.com')).toBeNull();
    expect(validateAccountPassword('12345')).not.toBeNull();
    expect(validateAccountPassword('strongPass99')).toBeNull();
  });
});
