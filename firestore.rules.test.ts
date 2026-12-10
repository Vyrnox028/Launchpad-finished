// Firestore Security Rules Test Spec for Launchpad (Dirty Dozen Verification)
// Reference specification paired with security_spec.md and firestore.rules

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read on /users/u1/private/info', path: '/users/u1/private/info', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII read by u2 on u1', path: '/users/u1/private/info', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-assign role=admin on /users/u1 create', path: '/users/u1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field isAdmin=true on /users/u1 update', path: '/users/u1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified admin email writing /config/economy', path: '/config/economy', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Below-minimum or pre-approved withdrawal create', path: '/withdrawals/w1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'User mutating terminal approved withdrawal', path: '/withdrawals/w1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unscoped list query on /withdrawals', path: '/withdrawals', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged createdAt timestamp on /bookings/b1', path: '/bookings/b1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized/invalid document ID poisoning on /reports', path: '/reports/' + 'a'.repeat(200), op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Non-admin reading /flaggedActivity/f1', path: '/flaggedActivity/f1', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-organiser invoice tampering on /invoices/inv1', path: '/invoices/inv1', op: 'update', expected: 'PERMISSION_DENIED' },
] as const;
