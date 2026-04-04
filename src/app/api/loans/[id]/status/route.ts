import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canTransition } from "@/lib/loan-status";
import { addOneMonthEOM } from "@/lib/due-date";
import { getAuthToken } from "@/lib/session";
import { createVirtualAccountForLoan } from "@/lib/payments-provider";
import type { LoanStatus } from "@/lib/schema-types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAuthToken(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admin can change loan status" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const newStatus = body.status as LoanStatus;

  const validStatuses: LoanStatus[] = ["PENDING", "APPROVED", "ACTIVE", "COMPLETED", "REJECTED"];
  if (!validStatuses.includes(newStatus)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const loan = await prisma.loan.findUnique({
    where: { id },
    select: { id: true, status: true, customerId: true, principal: true, totalRepayable: true, interestRatePercent: true },
  });

  if (!loan) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!canTransition(loan.status as LoanStatus, newStatus)) {
    return NextResponse.json(
      {
        error: `Invalid transition: ${loan.status} → ${newStatus}. Allowed: PENDING→APPROVED/REJECTED, APPROVED→ACTIVE`,
      },
      { status: 400 }
    );
  }

  const updateData: {
    status: string;
    approvedById?: string;
    approvedAt?: Date;
    disbursedAt?: Date;
    totalDueAmount?: number;
    dueDate?: Date;
  } = { status: newStatus };

  if (newStatus === "APPROVED" || newStatus === "REJECTED") {
    updateData.approvedById = token.sub;
    updateData.approvedAt = new Date();
  }

  if (newStatus === "ACTIVE") {
    const disbursedAt = new Date();
    updateData.disbursedAt = disbursedAt;
    // Lock totalDueAmount at activation
    updateData.totalDueAmount =
      loan.interestRatePercent != null
        ? loan.principal + Math.round((loan.principal * loan.interestRatePercent) / 100)
        : loan.totalRepayable;
    updateData.dueDate = addOneMonthEOM(disbursedAt);
  }

  const updated = await prisma.loan.update({
    where: { id },
    data: updateData,
    include: {
      customer: { select: { id: true, fullName: true } },
      guarantor: { select: { id: true, fullName: true } },
      virtualAccount: true,
    },
  });

  if (newStatus === "ACTIVE") {
    const account = await createVirtualAccountForLoan(id);
    await prisma.virtualAccount.create({
      data: {
        loanId: id,
        provider: account.provider,
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        bankName: account.bankName,
        providerAccountRef: account.providerAccountRef,
        status: account.status,
      },
    });
  }

  return NextResponse.json(updated);
}
