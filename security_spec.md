# Security Specification — IE311 Statistics Learning Game (V1)

## 1. Access Model & Boundary (A2 — Unauthenticated Create-Only)
- **Authentication**: None in V1. Students enter a pseudonymous `studentId` (`^[A-Za-z0-9._-]{1,32}$`).
- **Firestore Collection**: `/gameSubmissions/{submissionId}` ONLY.
- **Permissions**:
  - `create`: Allowed ONLY if `submissionId` matches `^[a-zA-Z0-9_-]{8,64}$`, `submissionId == request.resource.data.sessionId`, all 17 allowlisted keys are present with exact types, bounds, and enums, `completedAt == request.time`, and no extra/ghost fields exist.
  - `get`, `list`, `update`, `delete`: Strictly **denied** (`if false;`) for all clients.
- **Limitation Disclosure**: Because V1 has no authentication, Firestore Security Rules cannot verify that a submitted `studentId` belongs to the person submitting.

## 2. Data Invariants
1. No document reads, queries (`list`), updates, or deletes are permitted anywhere in the database.
2. No collections other than `gameSubmissions` are writable or readable by clients.
3. Exact 17-key allowlist (`hasAll` + `hasOnly`) prevents shadow/ghost fields, scratchpad text, full answer text, or PII (`email`, `phone`, `name`).
4. `correctCount + incorrectCount + timedOutCount == questionCount` where `questionCount in [5, 10]`.
5. `topicStats` contains strictly `central_tendency` and `variability`, whose `total` counts sum to `questionCount`, and each `correct <= total`.
6. `score` is bounded `[0, questionCount * 100]` and `accuracy` is bounded `[0, 100]`.
7. `completedAt` must equal `request.time` (server timestamp).

## 3. Dirty Dozen Adversarial Payloads (Must All Be Rejected)
1. **Ghost/Shadow Field**: Valid payload + `{ "isVerified": true }` or `{ "scratchpad": "..." }`.
2. **Client-Spoofed Timestamp**: `completedAt` set to a client string or past `Timestamp` instead of `request.time`.
3. **Invalid Student ID / Resource Poisoning**: `studentId` with length > 32, empty string, spaces, or `$` / `/` characters.
4. **Document ID Poisoning**: `submissionId` > 64 chars or mismatched from `data.sessionId`.
5. **Score Manipulation**: `score: 9999` on a 5-question session (`> questionCount * 100`) or negative `score: -10`.
6. **Count Inconsistency**: `correctCount: 5, incorrectCount: 2, timedOutCount: 0` when `questionCount: 5`.
7. **Topic Total Mismatch**: `topicStats.central_tendency.total + topicStats.variability.total != questionCount` or `variability.total > 0` when `topicSelection == 'central_tendency'`.
8. **Invalid Question Count**: `questionCount: 100` or `questionCount: 1`.
9. **Invalid Mode/Topic/Difficulty Enum**: `mode: 'admin'` or `difficulty: 'god'`.
10. **PII / Extra Map Key in `topicStats`**: `topicStats` containing extra key `'email'` or missing `'variability'`.
11. **Duplicate Overwrite (`update`)**: Attempting `update` or `setDoc` on an existing `submissionId`.
12. **Unauthorized Read / List Scraping**: Any `getDoc`, `getDocs`, or `onSnapshot` against `gameSubmissions` or any other collection.
