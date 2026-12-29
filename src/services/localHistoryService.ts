import type { GameHistoryEntry, PlayerProfile, PlayerStats } from '@/types/auth';
import { pickAvatarColor } from '@/core/roomUtils';

const PROFILE_KEY = 'tambola_local_profile_v1';
const HISTORY_KEY = 'tambola_local_history_v1';
const STATS_KEY = 'tambola_local_stats_v1';
const MAX_HISTORY_ITEMS = 40;

const DEFAULT_STATS: PlayerStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  totalClaims: 0,
  fullHouseWins: 0,
  bogies: 0,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function getOrCreateLocalProfile(): PlayerProfile {
  const existing = safeReadJson<PlayerProfile | null>(PROFILE_KEY, null);
  if (existing && existing.uid) return existing;

  const uid = `local-${Math.random().toString(36).slice(2, 10)}`;
  const now = Date.now();
  const profile: PlayerProfile = {
    uid,
    displayName: 'Tambola Player',
    isGuest: true,
    avatarColor: pickAvatarColor(uid),
    createdAt: now,
    updatedAt: now,
  };
  safeWriteJson(PROFILE_KEY, profile);
  return profile;
}

export function updateLocalProfile(patch: Partial<Pick<PlayerProfile, 'displayName' | 'avatarColor'>>): PlayerProfile {
  const current = getOrCreateLocalProfile();
  const updated: PlayerProfile = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  safeWriteJson(PROFILE_KEY, updated);
  return updated;
}

export function getLocalHistory(): GameHistoryEntry[] {
  return safeReadJson<GameHistoryEntry[]>(HISTORY_KEY, []).sort((a, b) => b.playedAt - a.playedAt);
}

export function addLocalHistory(entry: GameHistoryEntry): GameHistoryEntry[] {
  const existing = getLocalHistory().filter((item) => item.id !== entry.id);
  const next = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);
  safeWriteJson(HISTORY_KEY, next);

  const stats = getLocalStats();
  stats.gamesPlayed += 1;
  if (entry.patternsWon.length > 0) {
    stats.gamesWon += 1;
    stats.totalClaims += entry.patternsWon.length;
    if (entry.patternsWon.includes('fullHouse')) {
      stats.fullHouseWins += 1;
    }
  }
  safeWriteJson(STATS_KEY, stats);

  return next;
}

export function getLocalStats(): PlayerStats {
  return { ...DEFAULT_STATS, ...safeReadJson<Partial<PlayerStats>>(STATS_KEY, {}) };
}

export function incrementLocalBogies(): PlayerStats {
  const stats = getLocalStats();
  stats.bogies += 1;
  safeWriteJson(STATS_KEY, stats);
  return stats;
}

export function clearLocalHistory(): void {
  safeWriteJson(HISTORY_KEY, []);
  safeWriteJson(STATS_KEY, DEFAULT_STATS);
}
