-- AlterTable: add flagged field to Payment
ALTER TABLE "Payment" ADD COLUMN "flagged" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable: VirtualAccount (1:1 with Loan)
CREATE TABLE "VirtualAccount" (
    "id" TEXT NOT NULL,
    "loanId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "providerAccountRef" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VirtualAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VirtualAccount_loanId_key" ON "VirtualAccount"("loanId");

-- CreateIndex
CREATE UNIQUE INDEX "VirtualAccount_providerAccountRef_key" ON "VirtualAccount"("providerAccountRef");

-- AddForeignKey
ALTER TABLE "VirtualAccount" ADD CONSTRAINT "VirtualAccount_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
