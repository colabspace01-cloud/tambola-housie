# Backend API Reference — Firebase Cloud Functions

All callable functions run in region `asia-south1`, verify the caller's Firebase ID token automatically (`requireVerifiedAuth`), validate inputs on the server, and operate on server-authoritative Realtime Database state.

---

## 1. `syncUserProfile`
- **Source:** `functions/src/auth.ts`
- **Auth:** Required (Email/Password or Anonymous Guest)
- **Input:** `{ displayName?: string, avatarColor?: string }`
- **Output:** `{ uid, displayName, email, isGuest, avatarColor, createdAt, updatedAt }`
- **Errors:** `unauthenticated`

## 2. `createRoom`
- **Source:** `functions/src/rooms.ts`
- **Auth:** Required
- **Rate Limit:** 1 request / 2 seconds per user
- **Input:**
  ```json
  {
    "name": "Family Night",
    "visibility": "public | private",
    "password": "(optional for private; auto-generated if omitted)",
    "intervalSeconds": 4,
    "displayName": "Host",
    "avatarColor": "#9b1c2c"
  }
  ```
- **Output:** `{ roomId: "TMB-XXXXXX", visibility, generatedPassword?: string }`
  - `generatedPassword` is returned **once** only when auto-generated for a private room; only its salted `scrypt` hash is stored in `roomSecrets/{roomId}`.
- **Errors:** `unauthenticated`, `invalid-argument`, `resource-exhausted`, `internal`

## 3. `joinRoom`
- **Source:** `functions/src/rooms.ts`
- **Auth:** Required
- **Rate Limit:** 1 request / 1 second per user (brute-force protection)
- **Input:** `{ roomId, password?, displayName, avatarColor }`
- **Output:** `{ roomId, reconnected: boolean }`
- **Behavior:**
  - Enforces max **10 players** per room
  - Rejects joining if game already started (existing members reconnect cleanly)
  - Verifies private room password using `crypto.scryptSync` + `crypto.timingSafeEqual`
  - Assigns a unique valid 3×9 Tambola ticket (signature checked against existing players)
- **Errors:** `unauthenticated`, `invalid-argument`, `not-found`, `failed-precondition`, `permission-denied`, `resource-exhausted`

## 4. `reconnectRoom`
- **Source:** `functions/src/rooms.ts`
- **Auth:** Required (must be existing room member)
- **Input:** `{ roomId }`
- **Output:** `{ ok: true, roomId, reconnectedAt }`
- **Errors:** `unauthenticated`, `invalid-argument`, `permission-denied`

## 5. `claimHostIfDisconnected`
- **Source:** `functions/src/rooms.ts`
- **Auth:** Required (must be existing room member)
- **Input:** `{ roomId }`
- **Output:** `{ transferred: boolean, hostUid: string, hostName?: string }`
- **Behavior:** Transfers host role to the earliest-joined online player if the current host has been offline ≥ 45 seconds.
- **Errors:** `unauthenticated`, `not-found`, `permission-denied`

## 6. `leaveRoom`
- **Source:** `functions/src/rooms.ts`
- **Auth:** Required
- **Input:** `{ roomId }`
- **Output:** `{ ok: true, roomClosed?: boolean }`
- **Behavior:** Removes player; safely transfers host if host leaves; deletes room & secrets when last player exits.

## 7. `startGame`
- **Source:** `functions/src/game.ts`
- **Auth:** Required (Host only)
- **Input:** `{ roomId }`
- **Output:** `{ ok: true, roundNumber: number }`
- **Behavior:** Creates a fresh cryptographically shuffled 1–90 deck in server-only `roomSecrets/{roomId}/deck` and assigns fresh unique valid tickets to every player.
- **Errors:** `unauthenticated`, `not-found`, `permission-denied`, `failed-precondition`

## 8. `pickNextNumber`
- **Source:** `functions/src/game.ts`
- **Auth:** Required (Host only)
- **Rate Limit:** 1 request / 800 ms per user
- **Input:** `{ roomId }`
- **Output:** `{ picked: number | null, remainingCount: number }`
- **Behavior:** Atomically pops the next coin from `roomSecrets/{roomId}/deck` using an RTDB transaction. Never repeats a number. Records completion history when exhausted.
- **Errors:** `unauthenticated`, `not-found`, `permission-denied`, `failed-precondition`, `resource-exhausted`

## 9. `updateGameControls`
- **Source:** `functions/src/game.ts`
- **Auth:** Required (Host only)
- **Input:** `{ roomId, autoPick?: boolean, paused?: boolean, intervalSeconds?: 2 | 3 | 4 | 6 }`
- **Output:** `{ ok: true }`

## 10. `submitClaim`
- **Source:** `functions/src/winnings.ts`
- **Auth:** Required (Room member with assigned ticket)
- **Rate Limit:** 1 request / 500 ms per user
- **Input:** `{ roomId, pattern: "earlyFive" | "topLine" | "middleLine" | "bottomLine" | "fullHouse" }`
- **Output:** `{ valid: boolean, pattern, matchedNumbers: number[], missingNumbers: number[], reason: string }`
- **Behavior:**
  - Strictly validates claim against server-stored ticket & called numbers
  - Logs attempt under `rooms/{roomId}/claimAttempts`
  - Uses atomic RTDB transaction to prevent duplicate winners for any pattern
  - Increments player's `bogies` counter on invalid claims
  - Marks game `completed` and writes user history/stats when `fullHouse` is won

## 11. `cleanupExpiredRooms` (Scheduled)
- **Source:** `functions/src/rooms.ts`
- **Schedule:** Every 6 hours (`asia-south1`)
- **Behavior:** Cleans up inactive rooms, secrets, and public room listings older than 12 hours.
