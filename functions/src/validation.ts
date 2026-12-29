import crypto from 'node:crypto';
import { HttpsError } from 'firebase-functions/v2/https';
import type { Database } from 'firebase-admin/database';

export const MAX_PLAYERS = 10;
export const VALID_SPEEDS = new Set([2, 3, 4, 6]);
export const REGION = 'asia-south1';

const ROOM_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export interface PasswordHashRecord {
  salt: string;
  hash: string;
}

export function generateRoomId(): string {
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += ROOM_ID_CHARS[crypto.randomInt(0, ROOM_ID_CHARS.length)];
  }
  return `TMB-${suffix}`;
}

export function generateSecureRoomPassword(length = 8): string {
  let password = '';
  for (let i = 0; i < length; i++) {
    password += PASSWORD_CHARS[crypto.randomInt(0, PASSWORD_CHARS.length)];
  }
  return password;
}

export function hashPassword(password: string): PasswordHashRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, record: PasswordHashRecord): boolean {
  if (!record?.salt || !record?.hash) return false;
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function sanitizeColor(value: unknown): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) {
    return value;
  }
  return '#9b1c2c';
}

export function normalizeRoomId(raw: unknown): string {
  const id = sanitizeText(raw, 16).toUpperCase();
  if (!/^TMB-[A-Z0-9]{5,8}$/.test(id)) {
    throw new HttpsError('invalid-argument', 'Invalid Room ID format. Expected TMB-XXXXXX.');
  }
  return id;
}

export function parseSpeed(value: unknown): number {
  const num = Number(value);
  return VALID_SPEEDS.has(num) ? num : 4;
}

export function validateRoomNameOrThrow(raw: unknown): string {
  const name = sanitizeText(raw, 36);
  if (name.length < 3) {
    throw new HttpsError('invalid-argument', 'Room name must be at least 3 characters.');
  }
  return name;
}

export function validatePasswordLengthOrThrow(raw: unknown): string {
  const password = sanitizeText(raw, 24);
  if (password.length > 0 && password.length < 4) {
    throw new HttpsError('invalid-argument', 'Room password must be at least 4 characters.');
  }
  return password;
}

/**
 * Lightweight server-side per-user rate limiter stored in server-only RTDB path.
 * Protects sensitive actions (join room password attempts, claim spam, number picks).
 */
export async function enforceRateLimit(
  db: Database,
  uid: string,
  action: string,
  minIntervalMs: number,
): Promise<void> {
  const now = Date.now();
  const limitRef = db.ref(`rateLimits/${uid}/${action}`);
  let allowed = true;

  await limitRef.transaction((lastTimestamp: number | null) => {
    if (typeof lastTimestamp === 'number' && now - lastTimestamp < minIntervalMs) {
      allowed = false;
      return lastTimestamp;
    }
    allowed = true;
    return now;
  });

  if (!allowed) {
    throw new HttpsError(
      'resource-exhausted',
      'Too many requests. Please wait a moment before trying again.',
    );
  }
}
