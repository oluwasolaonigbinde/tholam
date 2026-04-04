import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canTransition } from "@/lib/loan-status";
import { getLoanTotals } from "@/lib/payments";
import { getAuthToken } from "@/lib/session";
import type { LoanStatus, PaymentStatus } from "@/lib/schema-types";

function getPendingTransitionError(status: string) {
  if (status === "APPROVED") return "Payment has already been approved";
  if (status === "REJECTED") return "Payment has already been rejected";
  return "Only PENDING payments can be approved or rejected";
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAuthToken(req);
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

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        loan: {
          select: {
            id: true,
            status: true,
            totalRepayable: true,
            totalDueAmount: true,
            customer: {
              select: {
                id: true,
                assignedStaffId: true,
              },
            },
            payments: {
              select: {
                amount: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return { error: "Payment not found", status: 404 as const };
    }

    if (payment.status !== "PENDING") {
      return {
        error: getPendingTransitionError(payment.status),
        status: 400 as const,
      };
    }

    const updatedCount = await tx.payment.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: newStatus,
        approvedById: token.sub,
        approvedAt: new Date(),
      },
    });

    if (updatedCount.count === 0) {
      const latest = await tx.payment.findUnique({
        where: { id },
        select: { status: true },
      });

      return {
        error: getPendingTransitionError(latest?.status ?? "UNKNOWN"),
        status: 400 as const,
      };
    }

    const updated = await tx.payment.findUnique({
      where: { id },
      include: {
        loan: {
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
        },
      },
    });

    if (!updated) {
      return { error: "Payment not found", status: 404 as const };
    }

    if (newStatus === "APPROVED") {
      if (updated.loan.status !== "ACTIVE") {
        return {
          error: "Can only approve payments for active loans",
          status: 400 as const,
        };
      }

      const { balance } = getLoanTotals(updated.loan);

      if (balance < 0) {
        return {
          error: "Payment exceeds remaining balance",
          status: 400 as const,
        };
      }

      if (
        balance <= 0 &&
        canTransition(updated.loan.status as LoanStatus, "COMPLETED")
      ) {
        await tx.loan.update({
          where: { id: updated.loan.id },
          data: { status: "COMPLETED" },
        });
      }
    }

    return { data: updated };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(result.data);
}
