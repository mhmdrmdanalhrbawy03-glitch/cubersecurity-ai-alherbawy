# Security Specification — Madar Platform

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to `userId` (`ownerId == request.auth.uid == userId`).
2. Users cannot list `/users`, cannot read other users' profiles/PII/conversations/scans, and cannot assign roles or inject extra fields.
3. PII (`email`) is isolated in `/users/{userId}/private/contact`.
4. All arrays (`completedLessonIds`, `completedChecklistIds`, `completedLanguageIds`, `messages`) are strictly size-bounded.
5. `createdAt` and `updatedAt` must match `request.time` on creation, `createdAt` and `ownerId` are immutable on updates, and `updatedAt` must equal `request.time` on updates.
6. Every standard write requires a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`).
7. All document IDs (`userId`, `conversationId`, `scanId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars.
8. Security scan records never store raw passwords or secrets — only metadata summary and risk level.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read on `/users/u1` -> DENIED.
2. User `u2` attempting `get` on `/users/u1` or `/users/u1/private/contact` -> DENIED.
3. User `u1` creating `/users/u1` with `ownerId: "u2"` -> DENIED.
4. User `u1` creating `/users/u1` with ghost field `isAdmin: true` -> DENIED.
5. User `u1` updating `/users/u1` with changed `createdAt` or `ownerId` -> DENIED.
6. User `u1` setting `completedLanguageIds` with > 30 items -> DENIED.
7. User `u1` creating `/users/u1/conversations/bad$id!` -> DENIED.
8. User `u1` creating `/users/u1/conversations/c1` with invalid `mode: "hack"` -> DENIED.
9. User `u1` updating `/users/u1/conversations/c1` with 25 messages -> DENIED.
10. User `u1` writing `/users/u1/scans/s1` with `riskLevel: "extreme"` -> DENIED.
11. Unverified email user (`email_verified: false`) writing `/users/u1` -> DENIED.
12. Any user listing `/users` collection -> DENIED.
