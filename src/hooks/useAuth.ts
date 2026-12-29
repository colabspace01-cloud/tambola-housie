import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ensureRemoteProfile,
  fetchRemoteHistory,
  fetchRemoteStats,
  logoutUser,
  mapAuthError,
  recordOfflineGameToRemote,
  registerWithEmail,
  resetUserPassword,
  saveRemoteProfile,
  signInAsGuest,
  signInWithEmail,
  subscribeToAuthState,
} from '@/services/authService';
import { isFirebaseConfigured } from '@/services/firebase';
import {
  addLocalHistory,
  clearLocalHistory,
  getLocalHistory,
  getLocalStats,
  getOrCreateLocalProfile,
  incrementLocalBogies,
  updateLocalProfile,
} from '@/services/localHistoryService';
import type { GameHistoryEntry, PlayerProfile, PlayerStats } from '@/types/auth';

export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile>(() => getOrCreateLocalProfile());
  const [history, setHistory] = useState<GameHistoryEntry[]>(() => getLocalHistory());
  const [stats, setStats] = useState<PlayerStats>(() => getLocalStats());
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadRemoteData = useCallback(async (user: User) => {
    try {
      const [remoteProfile, remoteHistory, remoteStats] = await Promise.all([
        ensureRemoteProfile(user),
        fetchRemoteHistory(user.uid),
        fetchRemoteStats(user.uid),
      ]);
      setProfile(remoteProfile);
      if (remoteHistory.length > 0) {
        setHistory(remoteHistory);
      } else {
        setHistory(getLocalHistory());
      }
      if (remoteStats) {
        setStats(remoteStats);
      } else {
        setStats(getLocalStats());
      }
    } catch {
      // Fallback gracefully if RTDB rules or connectivity aren't deployed yet
      setProfile(getOrCreateLocalProfile());
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToAuthState((user) => {
      setFirebaseUser(user);
      if (user) {
        void loadRemoteData(user).finally(() => setLoading(false));
      } else {
        setProfile(getOrCreateLocalProfile());
        setHistory(getLocalHistory());
        setStats(getLocalStats());
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [loadRemoteData]);

  const clearError = useCallback(() => setAuthError(null), []);

  const login = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setLoading(true);
    try {
      await signInWithEmail(email, password);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    setLoading(true);
    try {
      await registerWithEmail(email, password, displayName);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginGuest = useCallback(async (displayName?: string) => {
    setAuthError(null);
    if (!isFirebaseConfigured) {
      const updated = updateLocalProfile({ displayName: displayName?.trim() || 'Guest Player' });
      setProfile(updated);
      return true;
    }
    setLoading(true);
    try {
      await signInAsGuest(displayName);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await resetUserPassword(email);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await logoutUser();
    setFirebaseUser(null);
    setProfile(getOrCreateLocalProfile());
  }, []);

  const updateProfileInfo = useCallback(
    async (displayName: string, avatarColor: string) => {
      const trimmed = displayName.trim();
      if (firebaseUser && isFirebaseConfigured) {
        await saveRemoteProfile(
          firebaseUser.uid,
          trimmed,
          avatarColor,
          firebaseUser.isAnonymous,
          firebaseUser.email ?? undefined,
        );
        setProfile((prev) => ({
          ...prev,
          displayName: trimmed,
          avatarColor,
          updatedAt: Date.now(),
        }));
      } else {
        setProfile(updateLocalProfile({ displayName: trimmed, avatarColor }));
      }
    },
    [firebaseUser],
  );

  const recordGame = useCallback(
    (entry: GameHistoryEntry) => {
      const next = addLocalHistory(entry);
      setHistory(next);
      setStats(getLocalStats());
      if (firebaseUser && isFirebaseConfigured && (entry.mode === 'computer' || entry.mode === 'practice')) {
        void recordOfflineGameToRemote(firebaseUser.uid, entry).catch(() => undefined);
      }
    },
    [firebaseUser],
  );

  const recordBogie = useCallback(() => {
    setStats(incrementLocalBogies());
  }, []);

  const resetLocalHistory = useCallback(() => {
    clearLocalHistory();
    setHistory([]);
    setStats(getLocalStats());
  }, []);

  return {
    firebaseUser,
    isAuthenticated: Boolean(firebaseUser),
    isFirebaseConfigured,
    profile,
    history,
    stats,
    loading,
    authError,
    clearError,
    login,
    register,
    loginGuest,
    sendResetEmail,
    logout,
    updateProfileInfo,
    recordGame,
    recordBogie,
    resetLocalHistory,
    refreshRemote: () => (firebaseUser ? loadRemoteData(firebaseUser) : Promise.resolve()),
  };
}
