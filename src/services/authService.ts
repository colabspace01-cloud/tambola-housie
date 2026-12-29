import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { get, limitToLast, orderByChild, query, ref, set } from 'firebase/database';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices, isFirebaseConfigured } from './firebase';
import { pickAvatarColor } from '@/core/roomUtils';
import type { GameHistoryEntry, PlayerProfile, PlayerStats } from '@/types/auth';

export function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'That email address format is invalid.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication yet.';
    default:
      return (err as Error)?.message || 'Authentication failed. Please try again.';
  }
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  const services = getFirebaseServices();
  if (!services) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(services.auth, callback);
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not configured.');
  const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  await ensureRemoteProfile(cred.user);
  return cred.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not configured.');
  const cred = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: displayName.trim() });
  await ensureRemoteProfile(cred.user, displayName.trim());
  return cred.user;
}

export async function signInAsGuest(displayName?: string): Promise<User> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not configured.');
  const cred = await signInAnonymously(services.auth);
  const name = displayName?.trim() || `Guest ${cred.user.uid.slice(0, 4).toUpperCase()}`;
  await ensureRemoteProfile(cred.user, name);
  return cred.user;
}

export async function resetUserPassword(email: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not configured.');
  await sendPasswordResetEmail(services.auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export async function ensureRemoteProfile(
  user: User,
  overrideDisplayName?: string,
): Promise<PlayerProfile> {
  const services = getFirebaseServices();
  if (!services) throw new Error('Firebase is not configured.');

  const profileRef = ref(services.db, `users/${user.uid}/profile`);
  const snap = await get(profileRef);
  const now = Date.now();

  if (snap.exists() && !overrideDisplayName) {
    return { uid: user.uid, ...(snap.val() as Omit<PlayerProfile, 'uid'>) };
  }

  const displayName =
    overrideDisplayName?.trim() ||
    user.displayName?.trim() ||
    (user.isAnonymous ? `Guest ${user.uid.slice(0, 4).toUpperCase()}` : 'Player');

  const existing = snap.exists() ? (snap.val() as Partial<PlayerProfile>) : null;
  const profilePayload = {
    displayName: displayName.slice(0, 32),
    email: user.email ?? '',
    isGuest: user.isAnonymous,
    avatarColor: existing?.avatarColor ?? pickAvatarColor(user.uid),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await set(profileRef, profilePayload);
  return { uid: user.uid, ...profilePayload };
}

export async function saveRemoteProfile(
  uid: string,
  displayName: string,
  avatarColor: string,
  isGuest: boolean,
  email?: string,
): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  try {
    const syncFn = httpsCallable<
      { displayName: string; avatarColor: string },
      PlayerProfile
    >(services.functions, 'syncUserProfile');
    await syncFn({ displayName: displayName.trim().slice(0, 32), avatarColor });
  } catch {
    // Fallback to rules-validated direct write if Functions emulator/deployment isn't active yet
    const profileRef = ref(services.db, `users/${uid}/profile`);
    await set(profileRef, {
      displayName: displayName.trim().slice(0, 32),
      avatarColor,
      isGuest,
      email: email ?? '',
      updatedAt: Date.now(),
    });
  }
}

export async function fetchRemoteHistory(uid: string): Promise<GameHistoryEntry[]> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured) return [];
  const historyRef = query(
    ref(services.db, `users/${uid}/history`),
    orderByChild('playedAt'),
    limitToLast(30),
  );
  const snap = await get(historyRef);
  if (!snap.exists()) return [];
  const entries: GameHistoryEntry[] = [];
  snap.forEach((child) => {
    entries.push(child.val() as GameHistoryEntry);
  });
  return entries.sort((a, b) => b.playedAt - a.playedAt);
}

export async function fetchRemoteStats(uid: string): Promise<PlayerStats | null> {
  const services = getFirebaseServices();
  if (!services || !isFirebaseConfigured) return null;
  const snap = await get(ref(services.db, `users/${uid}/stats`));
  if (!snap.exists()) return null;
  return snap.val() as PlayerStats;
}

export async function recordOfflineGameToRemote(
  uid: string,
  entry: GameHistoryEntry,
): Promise<void> {
  const services = getFirebaseServices();
  if (!services || (entry.mode !== 'computer' && entry.mode !== 'practice')) return;
  await set(ref(services.db, `users/${uid}/history/${entry.id}`), entry);
}
