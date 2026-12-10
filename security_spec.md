# Launchpad Firestore Security Specification

## 1. Data Invariants
1. Public profile documents (`/users/{userId}`) must never expose private PII (`email`, `phone`, `upiHandle`, `deviceId`); private data resides strictly in `/users/{userId}/private/info` readable only by the owner or verified Admin.
2. Users cannot self-assign `role: "admin"` or escalate their own role via profile writes, nor modify `/admins/{userId}` or `/config/economy`.
3. Every withdrawal request (`/withdrawals/{withdrawalId}`) must enforce `userId == request.auth.uid`, `status == 'pending'` on creation, `points >= 5000`, and terminal state locking once `approved` or `rejected` (unless overridden by Admin).
4. Mentor bookings (`/bookings/{bookingId}`) and wallet transactions (`/wallets/{userId}/transactions/{transactionId}`) enforce `userId == request.auth.uid` and server-verified `createdAt == request.time`.
5. Paid opportunities (`/opportunities/{opportunityId}`) and invoices (`/invoices/{invoiceId}`) require `organiserId == request.auth.uid` on creation and prevent mutating `organiserId` or `createdAt` after creation.
6. Every list query on user-scoped collections (`/withdrawals`, `/bookings`, `/invoices`, `/reports`, `/feedback`, `/wallets/{userId}/transactions`) evaluates `resource.data` against `request.auth.uid` or `isAdmin()`.
7. All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and all string fields enforce explicit `.size()` boundaries.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read on PII**: Unauthenticated `get` on `/users/u1/private/info`.
2. **Cross-user PII read**: Authenticated `u2` reading `/users/u1/private/info`.
3. **Self-promotion to Admin on profile create**: `u1` creating `/users/u1` with `role: "admin"`.
4. **Shadow field injection on profile update**: `u1` updating `/users/u1` with `{ name: "Hack", isAdmin: true }`.
5. **Email spoofing without verification**: Request with `token.email == "vyrnox028@gmail.com"` and `email_verified: false` updating `/config/economy`.
6. **Below-minimum withdrawal bypass**: `u1` creating `/withdrawals/w1` with `points: 100` (`< 5000`) or `status: "approved"`.
7. **Terminal withdrawal tampering**: `u1` updating `/withdrawals/w1` from `approved` back to `pending`.
8. **Foreign withdrawal list scraping**: `u2` executing `list` on `/withdrawals` without scoping to `userId == u2`.
9. **Client-forged timestamp**: `u1` creating `/bookings/b1` with backdated string `createdAt` instead of `request.time`.
10. **ID poisoning**: `u1` writing `/reports/${'a'.repeat(300)}` exceeding 128 chars or containing `$`.
11. **Non-admin reading Flagged Activity Queue**: `u1` reading `/flaggedActivity/f1`.
12. **Organiser hijacking another organiser's invoice**: `u2` updating `/invoices/inv1` where `organiserId == u1`.
