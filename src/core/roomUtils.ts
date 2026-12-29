export const MAX_PLAYERS_PER_ROOM = 10;
export const MIN_ROOM_NAME_LEN = 3;
export const MAX_ROOM_NAME_LEN = 36;
export const MIN_PASSWORD_LEN = 4;
export const MAX_PASSWORD_LEN = 24;

export const AVATAR_COLORS: ReadonlyArray<string> = [
  '#b45309',
  '#047857',
  '#9f1239',
  '#1d4ed8',
  '#7e22ce',
  '#0f766e',
  '#c2410c',
  '#4338ca',
  '#a16207',
  '#be123c',
];

export function sanitizeRoomId(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function isValidRoomId(input: string): boolean {
  return /^TMB-[A-Z0-9]{5,8}$/.test(sanitizeRoomId(input));
}

export function validateRoomName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < MIN_ROOM_NAME_LEN) {
    return `Room name must be at least ${MIN_ROOM_NAME_LEN} characters.`;
  }
  if (trimmed.length > MAX_ROOM_NAME_LEN) {
    return `Room name must be ${MAX_ROOM_NAME_LEN} characters or fewer.`;
  }
  return null;
}

export function validateRoomPassword(password: string): string | null {
  const trimmed = password.trim();
  if (trimmed.length < MIN_PASSWORD_LEN) {
    return `Room password must be at least ${MIN_PASSWORD_LEN} characters.`;
  }
  if (trimmed.length > MAX_PASSWORD_LEN) {
    return `Room password must be ${MAX_PASSWORD_LEN} characters or fewer.`;
  }
  return null;
}

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return 'Display name must be at least 2 characters.';
  if (trimmed.length > 32) return 'Display name must be 32 characters or fewer.';
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateAccountPassword(password: string): string | null {
  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
