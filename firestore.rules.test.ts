/**
 * Verification suite specification for DocFlow Web Firestore Security Rules.
 * Covers all 12 Dirty Dozen adversarial payloads against firestore.rules.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Unauthenticated read on documents', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write on documents', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user document read', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user list scraping without ownerId filter', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Identity spoofing on create (mismatched ownerId)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field injection (isAdmin: true)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Owner reassignment on update', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID poisoning (>128 chars or invalid chars)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'String length overflow on folder name', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned annotation write without parent document', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user PII read on users/{userId}', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Non-admin or unverified read on site_traffic_daily', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Traffic counter inflation (+100) or decrement on site_traffic_daily', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Invalid dateKey ID or shadow field on site_traffic_daily', expected: 'PERMISSION_DENIED' }
];
