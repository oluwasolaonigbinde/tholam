# Microfinance Loan Collections (Slice 0)

Internal web app for microfinance loan collections. Slice 0 includes auth, customers, guarantors, loans, and staff assignments.

## Setup

**Quick setup (Windows PowerShell):**
```powershell
.\scripts\setup.ps1
npm run dev
```

**Manual setup:**
1. `npm install`
2. Copy `.env.example` to `.env` (or use the generated `.env`)
3. `npx prisma generate`
4. `npx prisma migrate deploy` (applies migrations). If upgrading from `db push`, run `npx prisma migrate resolve --applied 20250223000000_init` first to baseline.
5. `npm run db:seed`
6. `npm run dev`

## Login

- **Admin:** `admin@microfinance.local` / `ChangeMe123!`
- **Staff:** `staff1@microfinance.local` / `ChangeMe123!` (staff2–7 similar)

## Features (Slice 0)

- **Auth:** Login only (seeded users), role-based access (Admin/Staff)
- **Customers:** CRUD, phone normalization, assigned staff, document upload
- **Guarantors:** Managed inside customer screens (no standalone nav)
- **Loans:** CRUD, status transitions (PENDING→APPROVED/REJECTED, APPROVED→ACTIVE via Mark Disbursed)
- **Staff view:** Admin sees staff list and assigned customers
- **Uploads:** Private storage, served via authenticated API, path traversal protection
