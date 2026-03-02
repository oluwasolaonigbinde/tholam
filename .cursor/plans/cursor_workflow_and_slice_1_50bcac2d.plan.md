---
name: Cursor Workflow and Slice 1
overview: Set up minimal specs and Cursor rules for durable slice implementation, lock down core business constraints, and produce a concrete file-level plan for Slice 1 (payments).
todos: []
isProject: false
---

# Cursor Workflow and Slice 1 Plan

## Step 1 — Analysis Summary

### Repo Structure

- **Stack:** Next.js 14, Prisma (SQLite), NextAuth (CredentialsProvider), Zod, Tailwind
- **Layout:** `src/app/(dashboard)/dashboard/` for pages; `src/app/api/` for routes; `src/lib/` for shared logic; `src/components/` for UI
- **No existing specs or `.cursor` rules**

### Prisma Schema (Current)

- **User:** id, email, name, passwordHash, role (ADMIN | STAFF)
- **Customer:** fullName, phone, phoneNormalized, assignedStaffId, createdById
- **Guarantor:** customerId, fullName, phone, phoneNormalized
- **Loan:** principal, totalRepayable, startDate, endDate, status (PENDING→APPROVED→ACTIVE→COMPLETED/REJECTED), disbursedAt, approvedAt, approvedById, createdById
- **No Payment model**

### Loan State

- Transitions enforced in `[src/lib/loan-status.ts](src/lib/loan-status.ts)` via `canTransition()`
- One active loan per customer enforced in `[src/app/api/loans/route.ts](src/app/api/loans/route.ts)` (ACTIVE/APPROVED)
- `disbursedAt` set when APPROVED→ACTIVE in `[src/app/api/loans/[id]/status/route.ts](src/app/api/loans/[id]/status/route.ts)`
- `totalRepayable` and `endDate` are manually entered at creation (no interest_rate, no due-date rule)

### Auth / Roles

- **Enforcement:** `getToken()` per route; 401 if no token; 403 if role/access fails
- **Pattern:** `checkAccess(token, entityId)` — admin passes; staff must match `assignedStaffId` on Customer
- **Admin-only:** Create loan, change status, assign staff, staff list
- **Staff:** Read/write only assigned customers/loans/guarantors

### Coding Conventions

- API routes: `route.ts` with GET/POST/PATCH/DELETE; `params` as `Promise<{ id: string }>`
- Per-route `checkAccess` helpers (not a shared service layer)
- Zod schemas in `lib/validations.ts`; `withPhoneNormalized` for phone
- Client forms: `useToastContext`, `useRouter`, fetch to `/api/*`
- Server pages: `getServerSession(authOptions)`, `notFound()` / `redirect()` for authZ

---

## Step 2 — Minimal Agent Control Setup


| File                                       | Purpose                                                             |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `specs/context.md`                         | Business rules source of truth (constraints below)                  |
| `specs/decisions.md`                       | Hard implementation decisions (money precision, auth pattern, etc.) |
| `specs/slices.md`                          | Checklists per slice (Slice 0 done; Slice 1, 2, 3)                  |
| `.cursor/rules/microfinance.mdc`           | Single rule: reference specs, match patterns, no over-abstraction   |
| Optional: `.cursor/commands/slice-plan.md` | Reusable command for "plan next slice from specs/slices.md"         |


**Keep lean:** Each spec file under ~50 lines; rule under ~30 lines.

---

## Step 3 — Core Constraints (to encode in specs/context.md)

- **One active loan per customer** (ACTIVE or APPROVED)
- **Due date** = disbursement_date + 1 calendar month; end-of-month fallback if day > month length
- **Interest** = principal × (interest_rate_percent / 100); total_due = principal + interest
- **total_due_amount** stored at activation (locked; not editable after)
- **Balance** derived only from approved payments (sum of approved payment amounts)
- **Manual payments** require admin approval before affecting balance
- **Webhook payments** auto-approved unless flagged (e.g. duplicate, invalid ref)
- **Roles:** ADMIN and STAFF only; no signup; seeded users only
- **No complex analytics** — simple lists and detail views
- **Mobile-first simple UI** — responsive, minimal nav, forms stack

---

## Step 4 — Slice 1 Plan (Manual Payments Only; No Webhook)

### Prisma Schema Diffs

1. **Loan model**
  - Add `interestRatePercent Int?` (nullable for existing loans; default 0 in migration)
  - Add `totalDueAmount Int?` (set at activation; null for old loans)
  - Add `dueDate DateTime?` (set at activation; null for old loans)
  - Keep `totalRepayable` and `endDate` for backward compatibility
  - Change `principal` and `totalRepayable` from Decimal to `Int` (NGN)
2. **New Payment model**
  - `id`, `loanId`, `amount Int` (NGN), `paymentDate DateTime`, `source` enum (MANUAL | WEBHOOK)
  - `status` enum (PENDING | APPROVED | REJECTED)
  - `reference String?` (for future webhook idempotency)
  - `approvedById String?`, `approvedAt DateTime?`, `createdById String?`, `createdAt`, `updatedAt`
  - Index on `loanId`; unique on `reference` where not null (optional for Slice 2)
3. **New enums**
  - `PaymentSource`: MANUAL, WEBHOOK (WEBHOOK for future Slice 2)
  - `PaymentStatus`: PENDING, APPROVED, REJECTED

### API Routes (Manual Payments Only)

1. `**POST /api/loans`** — Require `interestRatePercent`; compute `totalRepayable` from principal + interest. Validate `totalRepayable >= principal`.
2. `**PATCH /api/loans/[id]/status`** — On APPROVED→ACTIVE: set `totalDueAmount`, `dueDate` (disbursedAt + 1 month, EOM rule). Keep `totalRepayable`/`endDate` for old loans.
3. `**GET /api/loans/[id]/payments`** — List payments for loan. Auth: `checkAccess` (admin or assigned staff).
4. `**POST /api/loans/[id]/payments**` — Create manual payment (status PENDING). Auth: `checkAccess` (admin or assigned staff). Both admin and staff can create.
5. `**PATCH /api/payments/[id]/status**` — Approve/reject PENDING payments. Auth: admin only.
6. **Middleware** — Add `/api/payments` to protected API prefixes.

### Helper Functions

1. `**src/lib/payments.ts`** — Add `getLoanTotals(loan)` returning:
  - `totalDue`: `loan.totalDueAmount ?? loan.totalRepayable` (fallback for old loans)
    - `approvedPaid`: sum of approved payment amounts for loan
    - `balance`: `totalDue - approvedPaid`
    - All values Int (NGN). All routes/pages use this helper.

### UI Pages / Sections

1. **Loan detail page** — Add "Payments" section: list payments (amount, date, status), balance via `getLoanTotals`, due date (fallback to `endDate` when null).
2. **Manual payment form** — Amount (NGN), date; submit creates PENDING payment. Visible to admin and staff with access.
3. **Admin: payment approval** — On loan detail, PENDING payments with Approve/Reject buttons (admin only).
4. **Loan form** — Add `interestRatePercent`; compute and display `totalRepayable` from principal + interest (or accept both and validate).

### Server-Side Auth Rules

1. `**GET /api/loans/[id]/payments`** — `checkAccess` (admin or `loan.customer.assignedStaffId === token.sub`).
2. `**POST /api/loans/[id]/payments`** — Same; both admin and staff can create manual payments.
3. `**PATCH /api/payments/[id]/status`** — Admin only (`token.role === "ADMIN"`); verify payment exists and status is PENDING.
4. **Payment access** — Staff cannot approve; only admin can PATCH payment status.

### Verification Checklist

1. One active loan per customer still enforced.
2. Due date = disbursedAt + 1 month (EOM rule) at activation.
3. `totalDueAmount` and `dueDate` set when loan becomes ACTIVE; fallback to `totalRepayable` and `endDate` when null.
4. Balance = totalDue − approvedPaid; all routes/pages use `getLoanTotals`.
5. Staff can create manual payments for assigned loans; admin can create and approve.
6. No webhook routes or logic in Slice 1; `PaymentSource.WEBHOOK` present for future use.
7. Money stored as Int (NGN); `principal`, `totalRepayable`, `totalDueAmount`, `Payment.amount` as Int.

---

## Diagram: Slice 1 Data Flow (Manual Payments Only)

```mermaid
flowchart TB
    subgraph LoanActivation [Loan Activation]
        A[APPROVED] -->|Mark Disbursed| B[ACTIVE]
        B --> C[Set disbursedAt]
        C --> D[Set totalDueAmount]
        C --> E[Set dueDate = disbursedAt + 1 month EOM]
    end

    subgraph ManualPayment [Manual Payment]
        F[Staff or Admin creates] --> G[Payment PENDING]
        G --> H[Admin approves]
        H --> I[Balance reduced via getLoanTotals]
    end

    D --> I
    E --> I
```



---

## Files to Create (Step 2) — No Code Yet


| Path                             | Content                                                           |
| -------------------------------- | ----------------------------------------------------------------- |
| `specs/context.md`               | Core constraints (bullet list)                                    |
| `specs/decisions.md`             | Money=Int (NGN); auth=per-route getToken; no shared service layer |
| `specs/slices.md`                | Slice 0 ✓; Slice 1 checklist (25 items)                           |
| `.cursor/rules/microfinance.mdc` | Reference specs; match existing patterns; no over-abstraction     |


Optional: `.cursor/commands/slice-plan.md` — "Read specs/slices.md and specs/context.md; output file-level plan for next slice."

---

## Implementation Guardrails

### 1) Decimal → Int Migration Risk (SQLite/Prisma)

- Be careful converting `Loan.principal` and `Loan.totalRepayable` from Decimal to Int.
- Update all impacted Zod schemas, route handlers, and UI form parsing to Int NGN.
- **Fallback:** If Prisma/SQLite migration becomes problematic, keep DB columns as Decimal but enforce integer Naira in code (whole numbers only) and document this in `specs/decisions.md`. Prefer the Int migration, but do not block progress if migration friction is high.

### 2) POST /api/loans Rule

- `totalRepayable` must be computed server-side from `principal` + `interestRatePercent`.
- If the UI sends `totalRepayable`, validate it matches computed; otherwise ignore UI value and compute on server.
- Never let UI be the source of truth for `totalRepayable`.

### 3) Implementation Order (Must Be Followed)

1. Prisma schema + migration first
2. Update Zod validations/types next
3. Then API routes
4. Then shared helpers
5. Then UI

### 4) Finish Checks

- Run `prisma generate` and migration commands as appropriate
- Run lint/typecheck if scripts exist

