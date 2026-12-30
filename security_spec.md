# Security Specification — CSE MASTER Firestore Rules

## 1. Data Invariants
1. **Owner Isolation**: Every user profile, enrollment, lesson progress record, code submission, project submission, certificate record, and notification belongs to a single authenticated `uid` and is readable/writable only by that owner or a verified administrator.
2. **No Self-Privilege Escalation**: Creating a `/users/{uid}` profile strictly enforces `role == 'student'` and `status == 'active'`. Only verified administrators can alter `role` or `status`, or write `/admins/{uid}`, `/customCourses/*`, `/externalCertOverrides/*`, or `/auditLogs/*`.
3. **Verified Identity**: All authenticated writes require `request.auth.token.email_verified == true`. Bootstrapped admin email checks strictly enforce `email_verified == true`.
4. **Immutable Audit Trail**: `/auditLogs/{logId}` supports admin `create` and `read` only; `update` and `delete` are denied for everyone.
5. **Project Evaluation Integrity**: Students may submit a project with `status == 'Submitted'` and cannot self-approve (`Approved`) or set `rubricScore`/`feedback`. Only verified admins can update evaluation fields.
6. **Temporal & Boundary Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`. Every string field has strict `.size()` bounds and every ID path matches `^[a-zA-Z0-9_\-]+$`.

## 2. Adversarial "Dirty Dozen" Payloads (All MUST fail with PERMISSION_DENIED)
1. **Self-Admin Profile Create**: Student creates `/users/uidA` with `{ role: "admin", ... }`.
2. **Role Escalation Update**: Student updates `/users/uidA` changing `role` to `"admin"`.
3. **Cross-User PII Read**: Authenticated `uidB` reads `/users/uidA` containing email.
4. **Shadow Ghost Field**: Student creates `/enrollments/e1` with extra `{ isVerified: true }`.
5. **Unverified Admin Email Spoof**: Caller with matching admin email but `email_verified: false` reads `/auditLogs`.
6. **Self-Approve Project**: Student updates `/projectSubmissions/p1` setting `{ status: "Approved", rubricScore: 100 }`.
7. **Unscoped List Query**: Authenticated user calls `getDocs(collection(db, 'users'))` without ownership/admin access.
8. **Poisoned Doc ID**: Write to `/enrollments/` with a 500-character junk ID containing spaces/symbols.
9. **Spoofed Owner Create**: `uidB` creates `/lessonProgress/lp1` with `userId: "uidA"`.
10. **Forged Timestamp**: Client creates `/notifications/n1` with `createdAt` set to year 2099.
11. **Oversized Payload**: Student writes 50KB string into `/lessonProgress/lp1.note` (limit 4000).
12. **Audit Log Tampering**: Even admin attempts `delete` or `update` on `/auditLogs/log1`.
