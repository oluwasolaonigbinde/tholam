import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getLoanTotals } from "@/lib/payments";
import { paymentSchema } from "@/lib/validations";
import { getAuthToken, type AuthenticatedToken } from "@/lib/session";

async function checkAccess(
  token: AuthenticatedToken,
  loanId: string
) {
  const loan = await prisma.loan.findUnique({
    where: { id: loanId },
    include: { customer: { select: { assignedStaffId: true } } },
  });
  if (!loan) return false;
  if (token.role === "ADMIN") return true;
  return loan.customer.assignedStaffId === token.sub;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAuthToken(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: loanId } = await params;
  const allowed = await checkAccess(token, loanId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const payments = await prisma.payment.findMany({
    where: { loanId },
    include: { approvedBy: { select: { name: true } }, createdBy: { select: { name: true } } },
    orderBy: { paymentDate: "desc" },
  });

  return NextResponse.json(payments);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAuthToken(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: loanId } = await params;
  const allowed = await checkAccess(token, loanId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = paymentSchema.safeParse({
    amount: body.amount,
    paymentDate: body.paymentDate,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const loan = await prisma.loan.findUnique({
    where: { id: loanId },
    select: {
      id: true,
      status: true,
      totalRepayable: true,
      totalDueAmount: true,
      payments: {
        select: {
          amount: true,
          status: true,
        },
      },
    },
  });
  if (!loan) return NextResponse.json({ error: "Loan not found" }, { status: 404 });
  if (loan.status !== "ACTIVE") {
    return NextResponse.json(
      { error: "Can only add payments to active loans" },
      { status: 400 }
    );
  }

  const { balance } = getLoanTotals(loan);
  if (parsed.data.amount > balance) {
    return NextResponse.json(
      { error: "Payment exceeds remaining balance" },
      { status: 400 }
    );
  }

  const payment = await prisma.payment.create({
    data: {
      loanId,
      amount: parsed.data.amount,
      paymentDate: new Date(`${parsed.data.paymentDate}T00:00:00.000Z`),
      source: "MANUAL",
      status: "PENDING",
      createdById: token.sub,
    },
    include: { loan: { select: { id: true } } },
  });

  return NextResponse.json(payment);
}
