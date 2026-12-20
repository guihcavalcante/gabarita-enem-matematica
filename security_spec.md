# Security Spec — Gabarita ENEM Matemática (Firestore)

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`attempts`, `errorNotebook`, `mockExams`, `calculusProgress`) belongs exclusively to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. Subcollection documents cannot be created unless the parent `/users/{userId}` document exists (Master Gate).
3. All document IDs (`userId`, `attemptId`, `entryId`, `examId`, `topicId`) strictly match `^[a-zA-Z0-9_\-]+$` with max length 128.
4. All timestamps (`createdAt`, `updatedAt`) are enforced against server `request.time`; `createdAt` and `uid` are immutable after creation.
5. `mockExams` records are immutable once created (no client updates allowed — terminal history lock).
6. `errorNotebook` items reaching `status == 'mastered'` are locked against further review stage mutation unless reopened or deleted; every update uses strict `affectedKeys().hasOnly(...)`.
7. No PII (`email`, `phone`, `address`) is persisted in Firestore documents; read access is strictly owner-only (`isOwner(userId)`).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1`.
2. Authenticated user `uid2` reading or writing `/users/uid1` or `/users/uid1/attempts/m1-01`.
3. Authenticated user with `email_verified: false` creating `/users/uid1`.
4. Shadow field injection on `/users/uid1` create (`{ ..., isAdmin: true }`).
5. Shadow field injection on `/users/uid1/errorNotebook/m1-01` update (`{ ..., extraFlag: 1 }`).
6. Spoofed `uid` inside `/users/uid1/attempts/m1-01` (`uid: "uid2"`).
7. Forged client `createdAt` timestamp not equal to `request.time`.
8. Mutating immutable `createdAt` or `uid` during update of `/users/uid1`.
9. Oversized string DoW payload (`note` > 1000 chars on `errorNotebook`, or `note` > 1500 chars on `calculusProgress`).
10. Invalid document ID poisoning (`attemptId` containing spaces, `$`, or > 128 chars).
11. Unbounded `wrongQuestionIds` array (> 45 items or non-string element) on `mockExams`.
12. Modifying a finalized `mockExams` run (`update` must be denied).
