# Security Specification — Stark Studio 3D Cloud Projects

## 1. Data Invariants
1. Every project document under `/users/{userId}/projects/{projectId}` MUST have `ownerId == request.auth.uid == userId`.
2. Unauthenticated or unverified-email users (`email_verified != true`) CANNOT read, list, create, update, or delete any project.
3. `projectId` and `userId` MUST match `^[a-zA-Z0-9_-]+$` and be `<= 128` characters.
4. `ownerId` and `createdAt` are immutable after creation.
5. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. `drawnObjects` array is strictly bounded (`<= 60` items) and no shadow/ghost fields are allowed.
7. Cross-user reads, writes, deletes, and collection scans are always denied.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated `get` on `/users/u1/projects/p1`.
2. Unverified-email user (`email_verified: false`) `create` on their own project.
3. Cross-user `get` (`u2` reading `/users/u1/projects/p1`).
4. Cross-user `list` (`u2` listing `/users/u1/projects`).
5. Identity spoof on `create` (`ownerId: "victim"` while `auth.uid == "attacker"`).
6. Shadow/ghost field injection on `create` (`isAdmin: true`).
7. Shadow/ghost field injection on `update` (`extraFlag: true`).
8. ID poisoning (`projectId` of length 200 or containing `$` / spaces).
9. Title overflow (`title` string > 120 chars).
10. Array overflow (`drawnObjects` length 61 > 60).
11. Mutating immortal field (`ownerId` or `createdAt` modified on `update`).
12. Forged client timestamp (`createdAt` or `updatedAt` != `request.time`).
