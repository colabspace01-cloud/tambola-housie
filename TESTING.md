# Testing Instructions

## 1. Automated Unit Tests (Vitest)
Tests verify:
- Standard 3×9 Tambola ticket validity across 500 consecutive generated tickets
- Exact column ranges (`1–9` … `80–90`), 5 numbers per row, 15 per ticket, vertical ascending sorting
- Uniqueness of 10 generated tickets per multiplayer room
- Tampered ticket rejection
- 1–90 coin picker completeness & zero duplicates
- All 5 winning patterns (positive, incomplete, and bogie cases)
- Complete 1–90 Telugu & English number dictionary

Run:
```bash
npm test
```

## 2. TypeScript & Build Verification
```bash
npm run typecheck
npm run build
npm --prefix functions run build
```

## 3. Manual Single-Player Verification
1. Open `npm run dev` in a browser (and mobile viewport in DevTools).
2. Enter **Play with Computer**:
   - Confirm valid 3×9 ticket renders with 15 numbers (5 per row).
   - Pick coins manually & toggle Auto Pick / Pause / Resume / speed (`2s`–`6s`).
   - Confirm no duplicate number is ever drawn and the 90-number board updates accurately.
   - Open **Voice Settings** → test `Telugu + English`, `Telugu Only`, `English Only`, Repeat Last, Mute/Unmute.
   - Test a premature claim → confirm **Bogie** error toast.
   - Wait until a pattern is ready → claim → confirm success toast and winner badge.
   - Complete Full House → verify Game Result screen and Profile → Game History.
3. Enter **Practice Mode**: test New Ticket button, Auto-Mark ON/OFF manual daubing.

## 4. Multi-User Multiplayer Verification Checklist (Required Before Production Launch)
> Do not treat multiplayer as verified until tested with **at least 2–3 independent Firebase user accounts** (e.g., Chrome normal + Incognito + Android phone).

1. Configure `.env` and deploy rules & functions (`firebase deploy --only database,functions`).
2. **Online Public Room**:
   - User A signs in & creates a public room.
   - User B signs in (different browser/device) → sees room in list → joins.
   - Verify presence (online indicator turns green; closing User B's tab marks offline).
   - Host starts game → verify both players receive **different** valid tickets.
   - Verify called numbers synchronize in real time with zero duplicates.
   - Verify only host can draw/pause; User B attempting a draw via console is rejected.
   - Verify claiming a false pattern returns a bogie; claiming a completed pattern awards winner to the first valid claimant only.
3. **Friends Private Room**:
   - User A creates private room with auto-generated password → copy invite.
   - User C tries joining with wrong password → rejected (`Incorrect room password`).
   - User C joins with correct password → enters lobby & receives unique ticket.
   - Confirm `roomSecrets/{roomId}` cannot be read directly from the client SDK.
   - Test max-10-players limit rejection on player #11.
4. **Security Rules Test**:
   - Attempt to write directly to `rooms/{roomId}/game/pickedNumbers` from client → must fail (`PERMISSION_DENIED`).
   - Attempt to modify `rooms/{roomId}/players/{uid}/ticket` from client → must fail (`PERMISSION_DENIED`).
   - Attempt to read `rooms/{roomId}` as a non-member → must fail (`PERMISSION_DENIED`).
