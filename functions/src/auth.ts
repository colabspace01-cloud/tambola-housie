import { getDatabase } from 'firebase-admin/database';
import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { REGION, sanitizeColor, sanitizeText } from './validation';

export interface VerifiedCaller {
  uid: string;
  email: string;
  isGuest: boolean;
  tokenName: string;
}

/**
 * Verifies the Firebase ID token automatically validated by Cloud Functions v2 callable runtime.
 * Rejects unauthenticated callers with HTTP 401 / HttpsError('unauthenticated').
 */
export function requireVerifiedAuth(request: CallableRequest<unknown>): VerifiedCaller {
  const auth = request.auth;
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'You must be signed in to perform this action.');
  }

  const signInProvider = auth.token?.firebase?.sign_in_provider;
  return {
    uid: auth.uid,
    email: typeof auth.token?.email === 'string' ? auth.token.email : '',
    isGuest: signInProvider === 'anonymous',
    tokenName: typeof auth.token?.name === 'string' ? auth.token.name : '',
  };
}

/**
 * Callable: syncUserProfile
 * Reads or updates the authenticated user's profile securely on the server.
 */
export const syncUserProfile = onCall({ region: REGION }, async (request) => {
  const caller = requireVerifiedAuth(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const db = getDatabase();
  const profileRef = db.ref(`users/${caller.uid}/profile`);
  const existingSnap = await profileRef.get();
  const existing = (existingSnap.val() ?? {}) as Record<string, unknown>;
  const now = Date.now();

  const requestedName = sanitizeText(data.displayName, 32);
  const displayName =
    requestedName.length >= 2
      ? requestedName
      : typeof existing.displayName === 'string' && existing.displayName.length >= 2
        ? existing.displayName
        : caller.tokenName || (caller.isGuest ? `Guest ${caller.uid.slice(0, 4).toUpperCase()}` : 'Player');

  const avatarColor = data.avatarColor
    ? sanitizeColor(data.avatarColor)
    : typeof existing.avatarColor === 'string'
      ? existing.avatarColor
      : '#9b1c2c';

  const profile = {
    displayName,
    email: caller.email,
    isGuest: caller.isGuest,
    avatarColor,
    createdAt: typeof existing.createdAt === 'number' ? existing.createdAt : now,
    updatedAt: now,
  };

  await profileRef.set(profile);
  return { uid: caller.uid, ...profile };
});
