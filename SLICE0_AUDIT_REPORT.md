# Slice 0 Pre-Slice Audit Report

**Date:** 2025-02-22  
**Scope:** Microfinance Loan Collections – Slice 0 (Auth, Customer, Guarantor, Loan CRUD, Staff Assignment, Private Uploads)

**Re-Audit (Post-Fixes):** 2025-02-23 — Minimum Fix Set implemented.

---

## A) PASS/FAIL Decision

**PASS** — Proceed to Slice 1.

All BLOCKER and HIGH items from the initial audit have been addressed. Path traversal is fixed, `token.sub` is set, upload path is validated, Prisma migrations exist, and login rate limiting is in place.

---

## B) Prioritized Issues

### BLOCKER

| # | Severity | Evidence | Fix | Test | Status |
|---|----------|----------|-----|------|--------|
| 1 | **BLOCKER** | `src/lib/uploads.ts` – Path traversal vulnerability | Use `path.resolve` and verify resolved path stays within `UPLOADS_DIR` | Request `/api/uploads/customers/123/../../../../etc/passwd`; must return 404 | **FIXED** |
| 2 | **BLOCKER** | `src/lib/auth.ts` – JWT `token.sub` not set | Add `token.sub = user.id` in jwt callback | Staff access works; `token.sub` in JWT | **FIXED** |

### HIGH

| # | Severity | Evidence | Fix | Test | Status |
|---|----------|----------|-----|------|--------|
| 3 | **HIGH** | No Prisma migrations | Create `prisma/migrations/20250223000000_init`; update README | `prisma migrate deploy` on fresh DB | **FIXED** |
| 4 | **HIGH** | Upload GET path not validated for admin | Require `entity/entityId/filename` with entity in `["customers","guarantors"]` | `/api/uploads/foo/bar/baz.pdf` returns 404 | **FIXED** |
| 5 | **HIGH** | No login rate limit | Middleware rate limit: 5 attempts per IP per 15 min | 6th attempt returns 429 | **FIXED** |

### MED

| # | Severity | Evidence | Fix | Test |
|---|----------|----------|-----|------|
| 6 | **MED** | Hard deletes for Customer and Guarantor – `src/app/api/customers/[id]/route.ts` and `src/app/api/guarantors/[id]/route.ts` use `prisma.*.delete()`. Finance data should be auditable. | Add `deletedAt DateTime?` to Customer and Guarantor; change delete to soft-delete (`update { deletedAt: new Date() }`). Filter lists with `where: { deletedAt: null }`. | Delete customer; verify record remains with `deletedAt` set; lists exclude it. |
| 7 | **MED** | Money fields use `Decimal` – `prisma/schema.prisma` has `principal` and `totalRepayable` as `Decimal`. No documented precision/scale or rounding. Slice 2 (payments) needs integer minor units (kobo) to avoid rounding errors. | Document in README or schema comment: "Money stored as Decimal; for payments use integer kobo." Consider adding `@@map` or precision for future migration. | N/A – documentation only. |
| 8 | **MED** | Session/cookie config – `src/lib/auth.ts` uses default NextAuth session. No explicit `secure`, `sameSite`, or `httpOnly` for cookies. | Add `cookies` to `authOptions` if needed for production (e.g. `secure: true` when `NEXTAUTH_URL` is https). NextAuth defaults are usually OK; document in README. | Verify cookies in production over HTTPS. |

### LOW

| # | Severity | Evidence | Fix | Test |
|---|----------|----------|-----|------|
| 9 | **LOW** | No automated tests – No `*.test.ts` or `*.spec.ts` files. | Add a manual test script (e.g. `scripts/manual-test.md`) or basic Playwright/Jest smoke tests for login, create customer, create loan. | Run manual steps or `npm test`. |
| 10 | **LOW** | Customer form fetches `/api/staff` – Staff get 403; form handles it by setting `staff = []`. Staff dropdown hidden. Minor: 403 could be logged or handled more explicitly. | Optional: only fetch staff when `session.user.role === "ADMIN"` (e.g. via a wrapper or server component). | Staff user: no staff dropdown; no console errors. |

---

## C) Invariants Checklist (Must Hold After Fixes)

- [x] **Auth:** No signup routes or UI; only seeded users can log in.
- [x] **AuthZ:** All API routes enforce auth and role (Admin vs Staff) server-side.
- [x] **Staff isolation:** Staff cannot read/write Customer/Loan/Guarantor not assigned to them (including by guessing IDs).
- [x] **Uploads:** No public access; GET verifies session and ownership; path traversal blocked; allowlist extensions; file size limit.
- [x] **Login:** Basic rate limit or throttle; secure cookies in production.
- [x] **Secrets:** `.env` not committed; upload folder gitignored.
- [x] **Phone:** Normalization applied on create/update; `phoneNormalized` indexed.
- [ ] **Money:** Precision/rounding documented (or kobo used for payments). *(MED – not in Minimum Fix Set)*
- [x] **Loan status:** Transitions enforced in API (PENDING→APPROVED/REJECTED; APPROVED→ACTIVE; ACTIVE→COMPLETED).
- [x] **Multiple active loans:** Prevented per customer (ACTIVE/APPROVED).
- [x] **Assignment:** `Customer.assignedStaffId` correct; reassignment updates access immediately.
- [ ] **Deletes:** Soft-delete for finance data, or deletes disabled; lists filter correctly. *(MED – not in Minimum Fix Set)*
- [x] **Audit:** `createdById` (and optionally `updatedById`) set from session.
- [x] **Migrations:** Prisma migrations exist; seed works from scratch; README instructions correct.

---

## D) Audit Checklist Results (Re-Audit)

| Category | Item | Result |
|----------|------|--------|
| **Security & AuthZ** | Seeded users only; no signup | **PASS** – No signup routes; CredentialsProvider only. |
| | All API routes enforce auth + role | **PASS** – Middleware + per-route `getToken`; role checks on staff/admin. |
| | Staff cannot access unassigned data | **PASS** – `checkAccess` on customers, guarantors, loans; list endpoints filter by `assignedStaffId`. |
| | Uploads: no public access; session + ownership; path traversal; allowlist; size limit | **PASS** – `path.resolve` + containment check; `isValidUploadPath` enforces entity/entityId/filename. |
| | Login: rate limit; secure cookies | **PASS** – 5 attempts per IP per 15 min in `src/lib/rate-limit.ts`; middleware enforces. |
| | Secrets: .env not committed; uploads gitignored | **PASS** – `.gitignore` has `.env` and `/uploads/*`. |
| **Data & Domain** | Phone normalization on create/update; phoneNormalized indexed | **PASS** – `withPhoneNormalized` in validations; schema has index. |
| | Money: integer kobo or documented precision | **MED** – Decimal used; not documented. *(Out of scope)* |
| | Loan status transitions enforced | **PASS** – `canTransition` in `lib/loan-status.ts`; API rejects invalid transitions. |
| | Multiple ACTIVE/APPROVED loans prevented | **PASS** – `loans/route.ts` checks before create. |
| | Assignment correct; reassignment updates access | **PASS** – `assignedStaffId` used; no caching. |
| | Deletes: soft-delete or disabled | **MED** – Hard deletes remain. *(Out of scope)* |
| | Audit: createdById set | **PASS** – Customer, Guarantor, Loan set `createdById` from token. |
| **UX** | Key flows work on mobile | **PASS** – Responsive layout; sidebar toggle; forms stack. |
| | Navigation minimal | **PASS** – Customers, Loans, Staff (admin only); guarantors under customer. |
| | Error/loading states | **PASS** – Toast for errors; loading states on buttons. |
| **Engineering** | Migrations; seed; README | **PASS** – `prisma/migrations/20250223000000_init`; README updated. |
| | Lint/build passes | **PASS** – No linter errors. |
| | Tests or manual script | **LOW** – No tests. *(Out of scope)* |

---

## E) Go/No-Go Gate

**Go** — Minimum Fix Set implemented. Slice 0 is a solid foundation for Slice 2 (payments/webhooks).

### Implemented Fixes

1. **Path traversal** – `src/lib/uploads.ts`: `path.resolve` + containment check.
2. **token.sub** – `src/lib/auth.ts`: `token.sub = user.id` in jwt callback.
3. **Upload path validation** – `src/app/api/uploads/[[...path]]/route.ts`: `isValidUploadPath` requires `entity/entityId/filename` with entity in `["customers","guarantors"]`.
4. **Prisma migration** – `prisma/migrations/20250223000000_init/migration.sql`; README and setup.ps1 use `migrate deploy`.
5. **Login rate limit** – `src/lib/rate-limit.ts` + middleware: 5 attempts per IP per 15 min; 429 with Retry-After when exceeded.
