import { describe, expect, it } from 'vitest';
import {
  COLUMN_RANGES,
  generateTambolaTicket,
  generateUniqueTickets,
  validateTicketGrid,
} from '../ticketGenerator';

describe('Tambola ticket generator', () => {
  it('generates 500 consecutive strictly valid standard 3x9 tickets', () => {
    for (let i = 0; i < 500; i++) {
      const ticket = generateTambolaTicket();
      const validation = validateTicketGrid(ticket.grid);
      expect(validation.valid, validation.errors.join(' | ')).toBe(true);
      expect(ticket.numbers).toHaveLength(15);
      expect(new Set(ticket.numbers).size).toBe(15);
    }
  });

  it('enforces column ranges and ascending vertical sorting', () => {
    const ticket = generateTambolaTicket();
    for (let col = 0; col < 9; col++) {
      const [min, max] = COLUMN_RANGES[col];
      const colValues = [0, 1, 2]
        .map((r) => ticket.grid[r][col])
        .filter((v): v is number => v !== null);
      expect(colValues.length).toBeGreaterThanOrEqual(1);
      expect(colValues.length).toBeLessThanOrEqual(3);
      for (const n of colValues) {
        expect(n).toBeGreaterThanOrEqual(min);
        expect(n).toBeLessThanOrEqual(max);
      }
      for (let i = 1; i < colValues.length; i++) {
        expect(colValues[i]).toBeGreaterThan(colValues[i - 1]);
      }
    }
  });

  it('generates 10 unique tickets with distinct signatures for a multiplayer room', () => {
    const tickets = generateUniqueTickets(10);
    const sigs = new Set(tickets.map((t) => t.signature));
    expect(sigs.size).toBe(10);
    for (const t of tickets) {
      expect(validateTicketGrid(t.grid).valid).toBe(true);
    }
  });

  it('rejects tampered/invalid tickets', () => {
    const ticket = generateTambolaTicket();
    const badGrid = ticket.grid.map((row) => [...row]) as typeof ticket.grid;
    // Place an out-of-range value in col 0
    const col0Row = badGrid.findIndex((r) => r[0] !== null);
    badGrid[col0Row][0] = 88;
    const res = validateTicketGrid(badGrid);
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });
});
