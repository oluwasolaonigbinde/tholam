# Slice Checklists

## Slice 0 — Foundation ✓
Auth, customers, guarantors, loans, staff assignment, uploads. Done.

## Slice 1 — Manual Payments
- [ ] Due date = disbursedAt + 1 month (EOM fallback)
- [ ] Money = Int NGN (principal, totalRepayable, totalDueAmount, Payment.amount)
- [ ] STAFF (assigned) creates PENDING; only ADMIN approval affects balance
- [ ] No webhook routes or logic
- [ ] Backward compatibility: totalDueAmount ?? totalRepayable; dueDate ?? endDate
- [ ] Balance = totalDue − sum(approved payments)
- [ ] getLoanTotals helper used everywhere

## Slice 2 — Webhooks
Webhook ingestion. PaymentSource.WEBHOOK. Auto-approved unless flagged.

## Slice 3 — TBD
