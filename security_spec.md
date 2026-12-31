# Security Specification — 123PDFWORLD & Asta Chamma Multiplayer

## 1. Data Invariants
1. **123PDFWORLD Private Documents & Folders:** Every `/folders/{folderId}`, `/documents/{docId}`, `/documents/{docId}/annotations/{annId}`, `/documents/{docId}/chunks/{chunkId}`, and `/users/{userId}/devices/{deviceId}` belongs strictly to a single verified `ownerId == request.auth.uid`, with parent ownership verified via `get()`/`exists()`.
2. **PII Isolation:** `/users/{userId}` (email) is strictly owner-readable; `/donations/{donationId}` (donor email/mobile) and `/site_traffic_daily/{dateKey}` are strictly admin-readable (`email_verified == true && email == 'sreenu8389@gmail.com'`).
3. **Asta Chamma Single-Device Session Integrity (`/userSessions/{userId}`):** Only the signed-in owner can read, update, or delete their own session; clients can never self-grant `premiumActive: true` or modify `premiumPlanId`.
4. **Asta Chamma Player Profiles & Leaderboard (`/playerProfiles/{userId}`):** Contains zero PII; only the owner can create/update their profile, stat increments are bounded (+1 game/win, +50 captures per update), and `list` queries strictly require `publicLeaderboard == true` with bounded `limit <= 50`.
5. **Asta Chamma Match Rooms & Subcollections (`/matches/{matchId}`, `reactions`, `chatMessages`):**
   - Only `WAITING` rooms or rooms where `request.auth.uid in memberUids` can be read/listed.
   - Room updates are partitioned into explicit actions (Join WAITING, Leave WAITING, Host Start WAITING, Active Member Gameplay Move) with terminal state lock (`existing().status != 'FINISHED'`) and immutable room configuration (`hostUid`, `inviteCode`, `matchMode`, `gameLevel`, `maxPlayers`, `createdAt`).
   - `reactions` and `chatMessages` enforce the Master Gate: parent match must exist and `request.auth.uid` must be a current member (`memberUids`).
6. **Asta Chamma Friend Requests & Friends (`/friendRequests/{requestId}`, `/users/{userId}/friends/{friendUid}`):**
   - Friend requests are readable/listable only by `senderUid` or `recipientUid`, require a valid existing `matchId` on creation, and can only be accepted/declined once by `recipientUid` (terminal lock once status leaves `PENDING`).
   - Friends subcollection is strictly owner-accessible (`request.auth.uid == userId`).
7. **Announcements (`/announcements/{announcementId}`):** Read-only for signed-in users (`limit <= 20`), writable only by verified admin.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated read on `/documents/{docId}` or `/matches/{matchId}`.
2. Cross-user read on `/users/{otherUid}` or `/userSessions/{otherUid}`.
3. Privilege escalation: setting `premiumActive: true` in `/userSessions/{uid}` on create or update.
4. Leaderboard stat inflation: updating `/playerProfiles/{uid}` with `gamesWon: +100` in one write.
5. Scraping private active matches: listing `/matches` without `status == 'WAITING'` or `memberUids array-contains uid`.
6. Hijacking a match room: changing `hostUid`, `inviteCode`, or `maxPlayers` on `/matches/{matchId}`.
7. Mutating a finished match: updating `winnerId` or `pieces` when `existing().status == 'FINISHED'`.
8. Non-member reaction/chat injection: writing to `/matches/{matchId}/chatMessages` when not in parent `memberUids`.
9. Sender impersonation: writing a chat message or friend request with `senderUid != request.auth.uid`.
10. Self-accepting a friend request: sender attempting to update `status: 'ACCEPTED'` on `/friendRequests/{id}`.
11. Shadow field injection: adding `isAdmin: true` or `role: 'admin'` to any document.
12. Path ID poisoning / Denial-of-Wallet: document ID > 128 chars or oversized strings/arrays exceeding blueprint limits.
