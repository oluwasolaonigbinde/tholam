/**
 * Schema value types (Prisma 5.x + SQLite uses String instead of enums).
 * Restrict via Zod at API boundaries.
 */
export type Role = "ADMIN" | "STAFF";

export type LoanStatus = "PENDING" | "APPROVED" | "ACTIVE" | "COMPLETED" | "REJECTED";

export type PaymentSource = "MANUAL" | "WEBHOOK";

export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED";
