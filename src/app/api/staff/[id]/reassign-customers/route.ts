import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { reassignCustomersSchema } from "@/lib/validations";
import { getAuthToken } from "@/lib/session";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getAuthToken(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: fromStaffId } = await params;

  const fromStaff = await prisma.user.findUnique({
    where: { id: fromStaffId, role: "STAFF" },
    select: { id: true },
  });
  if (!fromStaff) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reassignCustomersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { assigneeId } = parsed.data;

  if (assigneeId !== null) {
    if (assigneeId === fromStaffId) {
      return NextResponse.json(
        { error: "Cannot reassign customers to the same staff member" },
        { status: 400 }
      );
    }
    const target = await prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true, role: true },
    });
    if (!target || target.role !== "STAFF") {
      return NextResponse.json(
        { error: "Target staff not found" },
        { status: 400 }
      );
    }
  }

  const result = await prisma.customer.updateMany({
    where: { assignedStaffId: fromStaffId },
    data: { assignedStaffId: assigneeId },
  });

  const toStaffId = assigneeId;
  let message: string;
  if (result.count === 0) {
    message = "No customers were assigned to this staff member.";
  } else if (assigneeId === null) {
    message = "Customers unassigned successfully";
  } else {
    message = "Customers reassigned successfully";
  }

  return NextResponse.json({
    message,
    updated: result.count,
    fromStaffId,
    toStaffId,
  });
}
