// Backwards-compatible re-exports from modular backend files
export {
  createServerShuffledDeck,
  generateServerTicket,
  validateServerTicketGrid,
  type ServerTambolaTicket,
  type TicketCell,
  type TicketGrid,
} from './tickets';
export { validateServerClaim, type WinningPatternId } from './winnings';
