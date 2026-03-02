import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { loanSchema } from "@/lib/validations";
import type { LoanStatus } from "@/lib/schema-types";

const ACTIVE_STATUSES: LoanStatus[] = ["ACTIVE", "APPROVED"];

async function checkCustomerAccess(
  token: { sub: string; role: string },
  customerId: string
) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { assignedStaffId: true },
  });
  if (!customer) return false;
  if (token.role === "ADMIN") return true;
  return customer.assignedStaffId === token.sub;
}

export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const staffOnly = token.role === "STAFF";
  const loans = await prisma.loan.findMany({
    where: staffOnly
      ? { customer: { assignedStaffId: token.sub! } }
      : undefined,
    include: {
      customer: { select: { id: true, fullName: true, phone: true, assignedStaffId: true } },
      guarantor: { select: { id: true, fullName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(loans);
}

export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admin can create loans" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = loanSchema.safeParse({
    ...body,
    principal: Number(body.principal),
    interestRatePercent: Number(body.interestRatePercent ?? 0),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { customerId, guarantorId, principal, interestRatePercent, startDate, endDate } =
    parsed.data;

  // Server-side: compute totalRepayable from principal + interest. Never trust UI.
  const interest = Math.round((principal * interestRatePercent) / 100);
  const totalRepayable = principal + interest;

  // Invariant: prevent multiple ACTIVE or APPROVED loans per customer
  const existing = await prisma.loan.findFirst({
    where: {
      customerId,
      status: { in: ACTIVE_STATUSES },
    },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: `Customer already has an active/approved loan (${existing.status}). Complete or reject it first.`,
      },
      { status: 400 }
    );
  }

  // Verify guarantor belongs to customer
  const guarantor = await prisma.guarantor.findFirst({
    where: { id: guarantorId, customerId },
  });
  if (!guarantor) {
    return NextResponse.json(
      { error: "Guarantor must belong to the selected customer" },
      { status: 400 }
    );
  }

  const loan = await prisma.loan.create({
    data: {
      customerId,
      guarantorId,
      principal,
      totalRepayable,
      interestRatePercent,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: "PENDING",
      createdById: token.sub!,
    },
    include: {
      customer: { select: { id: true, fullName: true } },
      guarantor: { select: { id: true, fullName: true } },
    },
  });

  return NextResponse.json(loan);
}
