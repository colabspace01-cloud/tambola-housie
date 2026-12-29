# Firebase Setup & Deployment Guide

Follow these steps to connect Online Multiplayer, Friends Private Rooms, Authentication, and Cloud History.

## 1. Create a Firebase Project & Billing Plan Note
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (e.g. `tambola-housie-prod`).
2. **Free-Tier (Spark) vs Blaze Plan:**
   - **Firebase Hosting, Authentication, and Realtime Database** all include free quotas on the **Spark (free) plan**.
   - **Cloud Functions v2** (used here for server-authoritative draws, password hashing, and claim verification) **requires upgrading to the Blaze (pay-as-you-go) plan**. Blaze includes a generous monthly free tier (e.g., 2M function invocations/month free), so small-to-medium free-to-play games typically cost \$0, and you can set a budget alert in Google Cloud Console.
   - **Computer Mode, Practice Mode, Ticket Generator, and Voice Announcements** work 100% locally with **no Firebase account or billing needed**.

## 2. Enable Authentication
1. Go to **Build → Authentication → Sign-in method**.
2. Enable **Email/Password**.
3. Enable **Anonymous** (for Guest Mode).

## 3. Create Realtime Database
1. Go to **Build → Realtime Database → Create Database**.
2. Choose a nearby region (recommended: `asia-southeast1` or `us-central1`).
3. Start in **locked mode** (we will deploy `database.rules.json` next).

## 4. Register a Web App & Configure `.env`
1. Project Settings → General → Your apps → Add Web App (`</>`).
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Paste your Firebase Web App config values into `.env`.
   - Never commit `.env` or any service account JSON key to Git.

## 5. Install Firebase CLI & Deploy
```bash
npm install -g firebase-tools
firebase login

# Copy and edit .firebaserc.example -> .firebaserc with your project ID
cp .firebaserc.example .firebaserc

# Install & build Cloud Functions
npm --prefix functions install
npm --prefix functions run build

# Build frontend
npm run build

# Deploy database rules, Cloud Functions, and Hosting
firebase deploy --only database,functions,hosting
```

## 6. Local Emulator Testing (Optional)
Set `VITE_USE_FIREBASE_EMULATOR=true` in `.env`, then run:
```bash
firebase emulators:start --only auth,database,functions
```
And in a second terminal:
```bash
npm run dev
```

## 7. Security Notes
- `roomSecrets/{roomId}` has `.read: false` and `.write: false` for all clients.
- Private room passwords are never saved in plaintext — only a random 16-byte salt + `scrypt` hash.
- Tickets and called numbers can only be generated/mutated by Cloud Functions.
- For production hardening, consider enabling **Firebase App Check** on Functions and RTDB.
