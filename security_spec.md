# Security Specification & Hardened Rules Audit (LabBara)

## 1. Data Invariants
1. **Identity Isolation**: Every document under `/users/{userId}` and its subcollections (`applications`, `essays`, `recommenders`) is strictly owned by `userId` (`request.auth.uid == userId` and `request.auth.token.email_verified == true`), and every child document's `userId` field must equal `userId` and remain immutable after creation.
2. **Relational Integrity**: An `EssayDraft` under `/users/{userId}/essays/{essayId}` must reference an `applicationId` that exists in `/users/{userId}/applications/{applicationId}` on creation (Master Gate check via `exists()`), preventing orphaned essays.
3. **Strict Schema & Bounds**: Every string has explicit `.size()` bounds, IDs match `^[a-zA-Z0-9_\-]+$`, enums are allowlisted, arrays (`checklist`, `linkedApplicationIds`) are strictly bounded (`<= 25`) with element type checks, and timestamps (`createdAt`, `updatedAt`) must match `request.time`.
4. **No Blanket Reads or Client Delegation**: `allow list` and `allow get` on `/users/{userId}` and subcollections strictly enforce `isOwner(userId)` and `resource.data.userId == request.auth.uid`.

## 2. Dirty Dozen Adversarial Payloads
1. Cross-user read on `/users/victimUid` -> `PERMISSION_DENIED`
2. Unauthenticated write on `/users/u1/applications/a1` -> `PERMISSION_DENIED`
3. Unverified email (`email_verified: false`) create on `/users/u1/applications/a1` -> `PERMISSION_DENIED`
4. Identity spoofing (`userId: "otherUid"`) inside `/users/u1/applications/a1` -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true` or `extraField: "x"`) on create/update -> `PERMISSION_DENIED`
6. Path ID poisoning (`applicationId` with spaces/1.5KB string) -> `PERMISSION_DENIED`
7. Client-forged timestamp (`createdAt` != `request.time`) -> `PERMISSION_DENIED`
8. Mutating immutable `createdAt` or `userId` on update -> `PERMISSION_DENIED`
9. Invalid status enum (`status: "Hacked"`) -> `PERMISSION_DENIED`
10. Unbounded checklist array (`checklist.size() > 25`) or non-map element -> `PERMISSION_DENIED`
11. Orphaned essay creation (`applicationId` referencing non-existent application) -> `PERMISSION_DENIED`
12. Terminal outcome lock bypass (mutating fields once `status` is `'Accepted'` or `'Declined'` unless explicitly reopening status/notes is disallowed — we allow updating notes/reopening only through explicit allowed action keys, or lock terminal states as specified) -> `PERMISSION_DENIED`
