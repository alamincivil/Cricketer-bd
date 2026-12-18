# Security Specification: Cricketer.bd Firestore Rules

## 1. Data Invariants
1. **Default-Deny Baseline:** Every unspecified Firestore path is denied (`allow read, write: if false`).
2. **Verified Admin Control:** Only verified Google-authenticated admins (`email_verified == true` and either the bootstrapped owner email `alamin.civil01966@gmail.com` or an existing `/admins/{uid}` document) can create, update, or delete encyclopedia content (`players`, `captains`, `eras`, `milestones`, `quizQuestions`, `meta`) or read/delete `analyticsDaily` and `admins`.
3. **Zero Self-Promotion:** Unprivileged authenticated users cannot create or modify `/admins/{uid}` documents.
4. **Immutable Identity & Temporal Integrity:** All admin-managed records require `createdAt == request.time` on `create`, `createdAt == existing().createdAt` on `update`, `updatedAt == request.time` on both `create` and `update`, and immutable `id`/`slug` keys.
5. **Path Hardening & Resource Bounds:** Every document ID must satisfy `^[a-zA-Z0-9_-]+$` and `size() <= 128`. Every string and array enforces explicit `.size()` bounds.
6. **PII & Analytics Privacy:** `analyticsDaily`, `admins`, and `corrections` (which may carry optional contributor contact details) are readable exclusively by admins. Public analytics tracking can only write strictly bounded daily counter documents (`YYYY-MM-DD`), and public correction submissions are create-only with `status == 'pending'`, server timestamps, and no moderation fields (`adminNote`, `reviewedBy`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Player Create:** `auth: null` writing a valid player to `/players/fake-player`.
2. **Non-Admin Signed-In Player Update:** `auth: { uid: 'user1', email: 'fan@example.com', email_verified: true }` updating `/players/shakib-al-hasan`.
3. **Unverified Admin Email Spoof:** `auth: { uid: 'spoof', email: 'alamin.civil01966@gmail.com', email_verified: false }` writing to `/players/shakib-al-hasan`.
4. **Admin Self-Promotion:** Non-admin `auth: { uid: 'attacker', email: 'attacker@example.com', email_verified: true }` creating `/admins/attacker` with `role: 'super_admin'`.
5. **Shadow / Ghost Field Injection on Player Create:** Admin creating `/players/new-star` with an extra undeclared field `isFeaturedHack: true`.
6. **Oversized ID Poisoning:** Admin creating `/players/` + 200-character ID or ID containing `.` / `$`.
7. **Timestamp Forgery on Create:** Admin creating a milestone with `createdAt: Timestamp(2000-01-01)` instead of `serverTimestamp()`.
8. **Immutable `createdAt` Mutation on Update:** Admin updating a captain while altering `createdAt`.
9. **Wrong Type Value Poisoning:** Admin updating a captain with `matches: "fifty"` (string instead of int).
10. **Public Analytics Read Leak:** Unauthenticated visitor calling `getDoc` or `getDocs` on `/analyticsDaily/2026-12-07`.
11. **Analytics Date / Map Bloat Attack:** Unauthenticated visitor writing `/analyticsDaily/bad-date` or inserting > 150 keys into `playerViews` or setting `totalViews: 999999` on create.
12. **Unlisted Collection Write:** Any user (even admin) attempting to write to an undeclared collection `/secretNotes/doc1`.
13. **Public Correction Inbox Read / Moderation Spoof:** Unauthenticated or non-admin user attempting to list `/corrections`, create a correction with `status: 'resolved'` or `adminNote`, or update a correction status.
14. **Invalid Player Division Value:** Admin creating or updating `/players/{playerId}` with an arbitrary `division` value outside `['men', 'women', 'domestic']`.
15. **Analytics Counter Inflation / Map Bloat:** Public client attempting to inflate `mapClicks`, `dreamXiShares`, or `statCardDownloads` by more than +2 per update, inject an unlisted `pageViews` key, or exceed 80 keys in `districtClicks`.
