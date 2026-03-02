import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { customerSchema, withPhoneNormalized } from "@/lib/validations";

async function checkAccess(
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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const allowed = await checkAccess(token, id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      assignedStaff: { select: { id: true, name: true, email: true } },
      guarantors: true,
      loans: { include: { guarantor: { select: { fullName: true } } } },
    },
  });

  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(customer);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const allowed = await checkAccess(token, id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = customerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = withPhoneNormalized(parsed.data);
  const { documentPath, assignedStaffId, ...rest } = data;

  // Only Admin can change assignedStaffId
  const updateData: Record<string, unknown> = {
    ...rest,
    documentPath: documentPath || null,
  };
  if (token.role === "ADMIN") {
    updateData.assignedStaffId = assignedStaffId ?? null;
  }

  const customer = await prisma.customer.update({
    where: { id },
    data: updateData,
    include: {
      assignedStaff: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json(customer);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  await prisma.customer.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
