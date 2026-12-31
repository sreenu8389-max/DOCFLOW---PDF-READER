/**
 * Verification suite specification for 123PDFWORLD & Asta Chamma Firestore Security Rules.
 * Covers all Dirty Dozen adversarial payloads against firestore.rules.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Unauthenticated read on documents or matches', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write on documents or matches', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user document or userSession read', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user list scraping without ownerId/memberUids filter', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Identity spoofing on create (mismatched ownerId/hostUid/senderUid)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field injection (isAdmin: true) or premiumActive self-escalation', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Owner/host reassignment or inviteCode mutation on update', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Client-forged createdAt or updatedAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID poisoning (>128 chars or invalid chars)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'String length or array size overflow on match/chat/profile fields', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned subcollection write (annotation/chat/reaction without parent or membership)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user PII read on users/{userId} or donations/{donationId}', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Non-admin or unverified read on site_traffic_daily or write on announcements', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Stat inflation (+100 gamesWon) on playerProfiles or traffic counter inflation', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Terminal state mutation on FINISHED match or ACCEPTED/DECLINED friendRequest', expected: 'PERMISSION_DENIED' },
  { id: 16, name: 'Sender self-accepting their own friendRequest', expected: 'PERMISSION_DENIED' }
];
