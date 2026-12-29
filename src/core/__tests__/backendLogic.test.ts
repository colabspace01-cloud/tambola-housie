import { describe, expect, it } from 'vitest';
import {
  createServerShuffledDeck,
  generateServerTicket,
  validateServerTicketGrid,
} from '../../../functions/src/tickets';
import { validateServerClaim } from '../../../functions/src/winnings';
import {
  generateRoomId,
  generateSecureRoomPassword,
  hashPassword,
  MAX_PLAYERS,
  verifyPassword,
} from '../../../functions/src/validation';

describe('Backend server-authoritative game & security modules', () => {
  it('generates valid unique server tickets for a full 10-player room', () => {
    const usedSigs = new Set<string>();
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const ticket = generateServerTicket(usedSigs);
      expect(validateServerTicketGrid(ticket.grid)).toBe(true);
      expect(ticket.numbers).toHaveLength(15);
      expect(usedSigs.has(ticket.signature)).toBe(false);
      usedSigs.add(ticket.signature);
    }
    expect(usedSigs.size).toBe(MAX_PLAYERS);
  });

  it('creates a complete non-repeating shuffled 1..90 server deck', () => {
    const deck = createServerShuffledDeck();
    expect(deck).toHaveLength(90);
    expect(new Set(deck).size).toBe(90);
    expect(Math.min(...deck)).toBe(1);
    expect(Math.max(...deck)).toBe(90);
  });

  it('hashes and verifies private room passwords with scrypt + timingSafeEqual', () => {
    const pw = generateSecureRoomPassword(8);
    expect(pw).toHaveLength(8);
    const record = hashPassword(pw);
    expect(record.hash).not.toBe(pw);
    expect(record.salt.length).toBeGreaterThan(10);
    expect(verifyPassword(pw, record)).toBe(true);
    expect(verifyPassword(pw + 'x', record)).toBe(false);
    expect(verifyPassword('wrongpass', record)).toBe(false);
  });

  it('generates well-formed Room IDs', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const id = generateRoomId();
      expect(id).toMatch(/^TMB-[A-Z0-9]{6}$/);
      ids.add(id);
    }
    expect(ids.size).toBe(50);
  });

  it('validates all 5 winning patterns strictly on the server', () => {
    const ticket = generateServerTicket(new Set());
    const top = ticket.grid[0].filter((v): v is number => v !== null);
    const mid = ticket.grid[1].filter((v): v is number => v !== null);
    const bot = ticket.grid[2].filter((v): v is number => v !== null);

    expect(validateServerClaim('earlyFive', ticket.grid, ticket.numbers.slice(0, 4)).valid).toBe(false);
    expect(validateServerClaim('earlyFive', ticket.grid, ticket.numbers.slice(0, 5)).valid).toBe(true);
    expect(validateServerClaim('topLine', ticket.grid, top).valid).toBe(true);
    expect(validateServerClaim('topLine', ticket.grid, mid).valid).toBe(false);
    expect(validateServerClaim('middleLine', ticket.grid, mid).valid).toBe(true);
    expect(validateServerClaim('bottomLine', ticket.grid, bot).valid).toBe(true);
    expect(validateServerClaim('fullHouse', ticket.grid, ticket.numbers.slice(0, 14)).valid).toBe(false);
    expect(validateServerClaim('fullHouse', ticket.grid, ticket.numbers).valid).toBe(true);
  });
});
