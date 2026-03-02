# Business Rules (Source of Truth)

## Core Constraints

- **One active loan per customer** — ACTIVE or APPROVED only.
- **Due date** — disbursedAt + 1 calendar month; end-of-month fallback if day > month length.
- **Interest** — principal × (interest_rate_percent / 100); total_due = principal + interest.
- **total_due_amount** — stored at activation (locked; not editable after).
- **Balance** — totalDue − sum(approved payments). Derived only from approved payments.
- **Manual payments** — STAFF (assigned) creates PENDING; only ADMIN approval affects balance. Admin may also create PENDING.
- **Webhook payments** — Slice 2 only. Auto-approved unless flagged.
- **Roles** — ADMIN and STAFF only; no signup; seeded users only.
- **Money storage** — Int NGN (integer Naira). No Decimal for amounts.
- **Backward compatibility** — totalDueAmount ?? totalRepayable; dueDate ?? endDate.
- **No complex analytics** — simple lists and detail views.
- **Mobile-first simple UI** — responsive, minimal nav, forms stack.
