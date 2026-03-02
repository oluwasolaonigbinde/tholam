import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { guarantorSchema, withPhoneNormalized } from "@/lib/validations";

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

  const { id: customerId } = await params;
  const allowed = await checkAccess(token, customerId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const guarantors = await prisma.guarantor.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(guarantors);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: customerId } = await params;
  const allowed = await checkAccess(token, customerId);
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

  const guarantor = await prisma.guarantor.create({
    data: {
      ...rest,
      customerId,
      documentPath: documentPath || null,
      createdById: token.sub!,
    },
  });

  return NextResponse.json(guarantor);
}
