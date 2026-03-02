import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { customerSchema, withPhoneNormalized } from "@/lib/validations";

export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const staffOnly = token.role === "STAFF";

  const customers = await prisma.customer.findMany({
    where: staffOnly ? { assignedStaffId: token.sub! } : undefined,
    include: {
      assignedStaff: { select: { id: true, name: true, email: true } },
      _count: { select: { loans: true, guarantors: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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

  // Only Admin can set assignedStaffId on create
  const staffId = token.role === "ADMIN" ? assignedStaffId ?? null : null;

  const customer = await prisma.customer.create({
    data: {
      ...rest,
      documentPath: documentPath || null,
      assignedStaffId: staffId,
      createdById: token.sub!,
    },
    include: {
      assignedStaff: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json(customer);
}
