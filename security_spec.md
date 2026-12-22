# DocFlow Web Firestore Security Specification

## 1. Data Invariants
1. User profiles under `users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. Folders under `folders/{folderId}` must always be owned by `request.auth.uid` (`ownerId == request.auth.uid`), with immutable `ownerId` and `createdAt`, and server-enforced `request.time` timestamps.
3. PDF documents under `documents/{docId}` must always be owned by `request.auth.uid`, with immutable `ownerId`, `id`, and `createdAt`, bounded string lengths (`title <= 200`, `ocrText <= 120000`, `summary <= 12000`), and valid `sourceType` enum values.
4. Annotation drafts under `documents/{docId}/annotations/{annId}` and binary chunks under `documents/{docId}/chunks/{chunkId}` obey the Master Gate: the parent `/documents/{docId}` must exist and have `ownerId == request.auth.uid`, and the sub-document's `docId` and `ownerId` must match the parent and `request.auth.uid`.
5. Every `list` query strictly enforces `resource.data.ownerId == request.auth.uid` (no blanket `isSignedIn()` reads), except `site_traffic_daily` which restricts `get` and `list` exclusively to the verified admin (`request.auth.token.email == 'sreenu8389@gmail.com' && request.auth.token.email_verified == true`).
6. Daily traffic counter documents under `site_traffic_daily/{dateKey}` enforce strict `YYYY-MM-DD` document IDs, server `request.time` timestamps, zero PII, immutable `date`, and delta-bounded `+0/+1` integer increments on every counter field.
7. Voluntary donation records under `donations/{donationId}` contain donor PII (`email`, optional `name` and `mobile`), so `get` and `list` are restricted exclusively to the verified admin (`isAdmin()`), `create` enforces strict schema/size/regex bounds and server `request.time`, `update` is admin-only for `thankYouEmailSent`, and `delete` is denied.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read on documents**: `get(/documents/doc_1)` when `request.auth == null`.
2. **Unverified email write**: `create(/documents/doc_1)` when `request.auth.token.email_verified == false`.
3. **Cross-user document read**: User B attempts `get(/documents/doc_owned_by_A)`.
4. **Cross-user list scraping**: User B executes `list(/documents)` without scoping to User B's `ownerId`.
5. **Identity spoofing on create**: User A creates `/documents/doc_2` with `ownerId: "user_B"`.
6. **Shadow / ghost field injection**: User A creates `/folders/fold_1` or `/donations/don_1` with extra key `isAdmin: true`.
7. **Owner reassignment on update**: User A updates `/documents/doc_1` changing `ownerId` to `"user_B"`.
8. **Immutable timestamp tampering**: User A creates `/documents/doc_1` or `/donations/don_1` with backdated client `createdAt` instead of `request.time`.
9. **Path ID poisoning**: User A creates `/documents/bad$id..with/chars` or >128 char ID, `/donations/bad$id`, or `/site_traffic_daily/not-a-date`.
10. **Denial-of-Wallet string overflow**: User A creates `/folders/fold_1` with `name` of 500 characters (>80 max), or `/donations/don_1` with `email` >254 chars or `mobile` >24 chars.
11. **Orphaned subcollection write**: User A creates `/documents/nonexistent_doc/annotations/ann_1`.
12. **PII / Admin traffic & donations leak**: Non-admin or unverified email attempts `get`/`list` on `/site_traffic_daily` or `/donations`, or any client attempts to inflate `visits` by +100 or delete/update a `/donations/{donationId}` record.
