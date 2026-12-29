# Realtime Database Structure & Security Model

All paths are locked down by `database.rules.json` (default deny `.read: false`, `.write: false`).

## Tree Structure

```json
{
  "users": {
    "{uid}": {
      "profile": {
        "displayName": "Srinivas",
        "email": "user@example.com",
        "isGuest": false,
        "avatarColor": "#b45309",
        "createdAt": 1700000000000,
        "updatedAt": 1700000000000
      },
      "stats": {
        "gamesPlayed": 12,
        "gamesWon": 4,
        "totalClaims": 7,
        "fullHouseWins": 2,
        "bogies": 1
      },
      "history": {
        "{gameId}": {
          "id": "TMB-7K4P9A-r1",
          "mode": "friends",
          "roomId": "TMB-7K4P9A",
          "roomName": "Family Night",
          "playedAt": 1700000000000,
          "calledCount": 68,
          "patternsWon": ["topLine", "fullHouse"],
          "result": "won",
          "totalPlayers": 6
        }
      }
    }
  },

  "publicRooms": {
    "{roomId}": {
      "roomId": "TMB-9X2L4B",
      "name": "Sunday Housie Club",
      "hostName": "Ravi",
      "hostUid": "uid_host",
      "playerCount": 4,
      "maxPlayers": 10,
      "status": "waiting",
      "createdAt": 1700000000000,
      "visibility": "public"
    }
  },

  "rooms": {
    "{roomId}": {
      "meta": {
        "roomId": "TMB-7K4P9A",
        "name": "Family Night",
        "visibility": "private",
        "hostUid": "uid_host",
        "hostName": "Host",
        "maxPlayers": 10,
        "status": "waiting | active | paused | completed",
        "createdAt": 1700000000000,
        "updatedAt": 1700000000000
      },
      "players": {
        "{uid}": {
          "uid": "uid_player",
          "displayName": "Lakshmi",
          "avatarColor": "#047857",
          "isHost": false,
          "ready": true,
          "online": true,
          "lastSeen": 1700000000000,
          "joinedAt": 1700000000000,
          "ticket": { "id": "TKT-...", "grid": [[...]], "numbers": [...], "signature": "..." },
          "ticketSignature": "4-9-12-...",
          "bogies": 0
        }
      },
      "game": {
        "roundNumber": 1,
        "currentNumber": 25,
        "pickedNumbers": [7, 42, 25],
        "remainingCount": 87,
        "autoPick": true,
        "paused": false,
        "intervalSeconds": 4,
        "lastPickedAt": 1700000000000,
        "startedAt": 1700000000000,
        "endedAt": null,
        "claims": {
          "earlyFive": {
            "pattern": "earlyFive",
            "uid": "uid_player",
            "displayName": "Lakshmi",
            "claimedAt": 1700000000000,
            "winningNumbers": [7, 14, 25, 42, 68],
            "calledCount": 19
          }
        }
      }
    }
  },

  "roomSecrets": {
    "{roomId}": {
      "passwordHash": { "salt": "...", "hash": "..." },
      "deck": [83, 12, 54, "..."]
    }
  }
}
```

## Access Control Summary
| Path | Client Read | Client Write | Cloud Functions |
| --- | --- | --- | --- |
| `users/{uid}/profile` | Owner only | Owner only (validated) | Admin |
| `users/{uid}/stats` | Owner only | Denied | Admin |
| `users/{uid}/history` | Owner only | Offline/practice only (append-only) | Admin |
| `publicRooms` | Signed-in users | Denied | Admin |
| `rooms/{roomId}` | Room members only | Only own `online`, `lastSeen`, `ready` (when waiting) | Admin |
| `roomSecrets` | **Denied** | **Denied** | Admin |
