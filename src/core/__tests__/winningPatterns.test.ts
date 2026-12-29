import { describe, expect, it } from 'vitest';
import { generateTambolaTicket } from '../ticketGenerator';
import { getPatternProgress, getRowNumbers, validateClaim } from '../winningPatterns';

describe('Winning patterns validation', () => {
  it('validates Early Five strictly against announced numbers', () => {
    const ticket = generateTambolaTicket();
    expect(validateClaim('earlyFive', ticket.grid, ticket.numbers.slice(0, 4)).valid).toBe(false);
    expect(validateClaim('earlyFive', ticket.grid, ticket.numbers.slice(0, 5)).valid).toBe(true);
  });

  it('validates Top, Middle, and Bottom lines accurately', () => {
    const ticket = generateTambolaTicket();
    const top = getRowNumbers(ticket.grid, 0);
    const mid = getRowNumbers(ticket.grid, 1);
    const bot = getRowNumbers(ticket.grid, 2);

    expect(validateClaim('topLine', ticket.grid, top.slice(0, 4)).valid).toBe(false);
    expect(validateClaim('topLine', ticket.grid, top).valid).toBe(true);
    expect(validateClaim('middleLine', ticket.grid, top).valid).toBe(false);
    expect(validateClaim('middleLine', ticket.grid, mid).valid).toBe(true);
    expect(validateClaim('bottomLine', ticket.grid, bot).valid).toBe(true);
  });

  it('validates Full House only when all 15 ticket numbers are announced', () => {
    const ticket = generateTambolaTicket();
    expect(validateClaim('fullHouse', ticket.grid, ticket.numbers.slice(0, 14)).valid).toBe(false);
    expect(validateClaim('fullHouse', ticket.grid, ticket.numbers).valid).toBe(true);
  });

  it('rejects bogie claims containing numbers not announced', () => {
    const ticket = generateTambolaTicket();
    const fakeAnnounced = [99, 100, 101, 102, 103];
    expect(validateClaim('earlyFive', ticket.grid, fakeAnnounced).valid).toBe(false);
  });

  it('reports accurate pattern progress', () => {
    const ticket = generateTambolaTicket();
    const top = getRowNumbers(ticket.grid, 0);
    const progress = getPatternProgress('topLine', ticket.grid, top.slice(0, 3));
    expect(progress).toEqual({ matched: 3, required: 5, ready: false });
  });
});
