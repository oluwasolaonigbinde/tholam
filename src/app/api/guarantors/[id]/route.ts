import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { guarantorSchema, withPhoneNormalized } from "@/lib/validations";

async function checkAccess(
  token: { sub: string; role: string },
  guarantorId: string
) {
  const guarantor = await prisma.guarantor.findUnique({
    where: { id: guarantorId },
    include: { customer: { select: { assignedStaffId: true } } },
  });
  if (!guarantor) return false;
  if (token.role === "ADMIN") return true;
  return guarantor.customer.assignedStaffId === token.sub;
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

  const guarantor = await prisma.guarantor.findUnique({
    where: { id },
    include: { customer: { select: { id: true, fullName: true } } },
  });

  if (!guarantor) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(guarantor);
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
  const parsed = guarantorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = withPhoneNormalized(parsed.data);
  const { documentPath, ...rest } = data;

  const guarantor = await prisma.guarantor.update({
    where: { id },
    data: { ...rest, documentPath: documentPath || null },
  });

  return NextResponse.json(guarantor);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const allowed = await checkAccess(token, id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await prisma.guarantor.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
