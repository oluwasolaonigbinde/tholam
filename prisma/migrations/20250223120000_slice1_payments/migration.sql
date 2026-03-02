-- AlterTable: Loan - add new columns and change types
-- SQLite requires table recreation for column type changes
CREATE TABLE "Loan_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "guarantorId" TEXT NOT NULL,
    "principal" INTEGER NOT NULL,
    "totalRepayable" INTEGER NOT NULL,
    "interestRatePercent" INTEGER,
    "totalDueAmount" INTEGER,
    "dueDate" DATETIME,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "approvedById" TEXT,
    "approvedAt" DATETIME,
    "disbursedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "createdById" TEXT,
    CONSTRAINT "Loan_customer_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_guarantor_fkey" FOREIGN KEY ("guarantorId") REFERENCES "Guarantor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Loan_approvedBy_fkey" FOREIGN KEY ("approvedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Loan_createdBy_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- Copy data with type conversion (Decimal/REAL to Int)
INSERT INTO "Loan_new" ("id", "customerId", "guarantorId", "principal", "totalRepayable", "interestRatePercent", "totalDueAmount", "dueDate", "startDate", "endDate", "status", "approvedById", "approvedAt", "disbursedAt", "createdAt", "updatedAt", "createdById")
SELECT "id", "customerId", "guarantorId",
    CAST(ROUND("principal") AS INTEGER),
    CAST(ROUND("totalRepayable") AS INTEGER),
    NULL, NULL, NULL,
    "startDate", "endDate", "status", "approvedById", "approvedAt", "disbursedAt", "createdAt", "updatedAt", "createdById"
FROM "Loan";

DROP TABLE "Loan";
ALTER TABLE "Loan_new" RENAME TO "Loan";

-- CreateIndex
CREATE INDEX "Loan_customerId_idx" ON "Loan"("customerId");
CREATE INDEX "Loan_customerId_status_idx" ON "Loan"("customerId", "status");
CREATE INDEX "Loan_status_idx" ON "Loan"("status");

-- CreateTable Payment (after Loan is updated)
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "loanId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "paymentDate" DATETIME NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reference" TEXT,
    "approvedById" TEXT,
    "approvedAt" DATETIME,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_loan_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Payment_approvedBy_fkey" FOREIGN KEY ("approvedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Payment_createdBy_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Payment_loanId_idx" ON "Payment"("loanId");
CREATE UNIQUE INDEX "Payment_reference_key" ON "Payment"("reference");
