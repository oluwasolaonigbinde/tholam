import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthToken } from "@/lib/session";

export async function GET(req: NextRequest) {
  const token = await getAuthToken(req);
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (token.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const staff = await prisma.user.findMany({
    where: { role: "STAFF" },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(staff);
}
