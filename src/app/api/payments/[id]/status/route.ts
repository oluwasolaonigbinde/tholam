import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import type { PaymentStatus } from "@/lib/schema-types";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admin can approve or reject payments" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const newStatus = body.status as PaymentStatus;

  if (!["APPROVED", "REJECTED"].includes(newStatus)) {
    return NextResponse.json({ error: "Status must be APPROVED or REJECTED" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  if (payment.status !== "PENDING") {
    return NextResponse.json(
      { error: "Only PENDING payments can be approved or rejected" },
      { status: 400 }
    );
  }

  const updated = await prisma.payment.update({
    where: { id },
    data: {
      status: newStatus,
      approvedById: token.sub!,
      approvedAt: new Date(),
    },
    include: { loan: { select: { id: true } } },
  });

  return NextResponse.json(updated);
}
