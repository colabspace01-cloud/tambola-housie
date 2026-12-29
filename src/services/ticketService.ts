import {
  computeTicketSignature,
  generateTambolaTicket,
  generateUniqueTickets,
  validateTicketGrid,
} from '@/core/ticketGenerator';
import type { TambolaTicket, TicketGrid, TicketValidationResult } from '@/types/tambola';

/**
 * Frontend ticket service wrapping the pure Tambola ticket generator.
 * Used for offline Computer & Practice modes and UI validation.
 * In online/friends multiplayer, tickets are ALWAYS generated server-side by Cloud Functions.
 */
export const ticketService = {
  generateLocalTicket(existingSignatures?: ReadonlySet<string>): TambolaTicket {
    return generateTambolaTicket(Math.random, existingSignatures);
  },

  generateBatchLocalTickets(count: number, reservedSignatures?: ReadonlySet<string>): TambolaTicket[] {
    return generateUniqueTickets(count, Math.random, reservedSignatures);
  },

  validateGrid(grid: TicketGrid): TicketValidationResult {
    return validateTicketGrid(grid);
  },

  getSignature(grid: TicketGrid): string {
    return computeTicketSignature(grid);
  },

  countMatchedNumbers(ticket: TambolaTicket, calledNumbers: ReadonlyArray<number>): number {
    const calledSet = new Set(calledNumbers);
    return ticket.numbers.filter((n) => calledSet.has(n)).length;
  },
};
