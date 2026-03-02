# Implementation Decisions

- **Enums with SQLite** — Prisma 5.x does not support native enums with SQLite (added in Prisma 6.2+). Schema uses String fields; values restricted via Zod and `src/lib/schema-types.ts`. Role, LoanStatus, PaymentSource, PaymentStatus are string literals.
- **Money storage** — Int NGN (integer Naira). principal, totalRepayable, totalDueAmount, Payment.amount all Int.
- **Auth** — Per-route getToken(); checkAccess(token, entityId) for admin or assigned staff.
- **No shared service layer** — Per-route logic; small shared helpers only (e.g. getLoanTotals, due date).
- **Due date rule** — disbursedAt + 1 calendar month; end-of-month fallback.
- **Balance** — totalDue (with fallback) − sum(approved payment amounts). Single canonical helper.
- **Slice 1** — Manual payments only. No webhook routes or logic. Slice 2 = webhooks.
