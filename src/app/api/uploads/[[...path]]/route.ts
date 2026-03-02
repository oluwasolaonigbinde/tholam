import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import { resolveUploadPath } from "@/lib/uploads";
import fs from "fs";
import path from "path";

const VALID_ENTITIES = ["customers", "guarantors"];

function isValidUploadPath(relativePath: string): boolean {
  const parts = relativePath.split("/");
  if (parts.length !== 3) return false;
  const [entity, entityId, filename] = parts;
  return (
    VALID_ENTITIES.includes(entity) &&
    entityId.length > 0 &&
    filename.length > 0 &&
    !filename.includes("..")
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const pathSegments = (await params).path;
    if (!pathSegments?.length) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const relativePath = pathSegments.join("/");
    if (!isValidUploadPath(relativePath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const fullPath = resolveUploadPath(relativePath);
    if (!fullPath || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Access control: Admin can access all; Staff only assigned customers' docs
    const parts = relativePath.split("/");
    if (parts.length >= 2) {
      const [entity, entityId] = parts;
      if (token.role === "STAFF") {
        if (entity === "customers") {
          const customer = await prisma.customer.findUnique({
            where: { id: entityId },
            select: { assignedStaffId: true },
          });
          if (!customer || customer.assignedStaffId !== token.sub) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
          }
        } else if (entity === "guarantors") {
          const guarantor = await prisma.guarantor.findUnique({
            where: { id: entityId },
            include: { customer: { select: { assignedStaffId: true } } },
          });
          if (!guarantor || guarantor.customer.assignedStaffId !== token.sub) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
          }
        }
      }
    }

    const content = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const mime: Record<string, string> = {
      ".pdf": "application/pdf",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
    };
    const contentType = mime[ext] ?? "application/octet-stream";

    return new NextResponse(content, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
      },
    });
  } catch (e) {
    console.error("Upload serve error:", e);
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
