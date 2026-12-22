# Security Specification & Threat Model

## 1. Data Invariants

1. **Admin Authority & Email Verification**: Only authenticated users with `request.auth.token.email_verified == true` and either the bootstrapped owner email (`jayaprakash.r024@gmail.com`) or an existing `/admins/{uid}` document can create, update, or delete `profile`, `projects`, `experiences`, and `posts`, or read/manage `contactMessages`.
2. **PII Isolation on Contact Inquiries**: Visitor `contactMessages` contain PII (`senderName`, `senderEmail`, `message`). Public visitors may create a message ONLY with `status == "unread"` and valid lengths, and are strictly blocked from `get`, `list`, `update`, or `delete`.
3. **Draft Content Protection**: `projects`, `experiences`, and `posts` with `published == false` are readable ONLY by admins.
4. **No Self-Privilege Escalation**: No client can write to `/admins/{adminId}`.
5. **Strict Schema & Timestamp Integrity**: Every write enforces `keys().hasAll(...)` + `keys().hasOnly(...)` (on create) or `affectedKeys().hasOnly(...)` (on update), bounded string `.size()`, bounded array `.size() <= MAX`, immutable `createdAt`/`authorId`, and `request.time` server timestamp equality.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Admin Spoof**: Sign in with `email: "jayaprakash.r024@gmail.com"` and `email_verified: false`, attempt write to `/projects/p1` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Project Create**: Admin creates `/projects/p1` with extra field `isVerified: true` -> `PERMISSION_DENIED`.
3. **Visitor Reading Contact PII**: Unauthenticated or non-admin user calls `get` or `list` on `/contactMessages` -> `PERMISSION_DENIED`.
4. **Contact Message Status Spoofing**: Visitor creates `/contactMessages/m1` with `status: "replied"` instead of `"unread"` -> `PERMISSION_DENIED`.
5. **Oversized ID Poisoning**: Attempt `create` on `/projects/<1500-char-id>` -> `PERMISSION_DENIED`.
6. **Self-Assigned Admin Escalation**: Non-admin user writes `/admins/<uid>` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
7. **Author Spoofing on Blog Post**: Admin attempts to create `/posts/b1` with `authorId: "other-uid"` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: Attempt to create `/projects/p1` with `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Attempt to update `/projects/p1` changing `createdAt` or `authorId` -> `PERMISSION_DENIED`.
10. **Unbounded Array / Type Poisoning**: Attempt to create `/projects/p1` with `techStack` exceeding 15 items or non-string first element -> `PERMISSION_DENIED`.
11. **Draft Blog Post Scraping**: Unauthenticated visitor queries `/posts` without filtering `published == true`, or fetches an unpublished post -> `PERMISSION_DENIED`.
12. **Terminal Archive Tampering on Contact Message**: Non-admin attempts to update `/contactMessages/m1` -> `PERMISSION_DENIED`.
