import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";

async function checkAccess(
  token: { sub: string; role: string },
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
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const allowed = await checkAccess(token, id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const loan = await prisma.loan.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, fullName: true, phone: true, assignedStaffId: true } },
      guarantor: { select: { id: true, fullName: true, phone: true } },
      approvedBy: { select: { id: true, name: true } },
    },
  });

  if (!loan) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(loan);
}
