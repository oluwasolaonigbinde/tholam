import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db";
import {
  ensureUploadsDir,
  MAX_FILE_SIZE,
  isAllowedExtension,
} from "@/lib/uploads";
import path from "path";
import fs from "fs";

export async function POST(req: NextRequest) {
  try {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const entity = formData.get("entity") as string | null;
    const entityId = formData.get("entityId") as string | null;

    if (!file || !entity || !entityId) {
      return NextResponse.json(
        { error: "Missing file, entity, or entityId" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Max ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    if (!isAllowedExtension(file.name)) {
      return NextResponse.json(
        { error: "Invalid file type. Allowed: PDF, JPG, PNG" },
        { status: 400 }
      );
    }

    const validEntities = ["customers", "guarantors"];
    if (!validEntities.includes(entity)) {
      return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
    }

    // Access control: Staff can only upload for assigned customers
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

    const dir = ensureUploadsDir(entity, entityId);
    const ext = path.extname(file.name).toLowerCase();
    const filename = `${Date.now()}${ext}`;
    const filePath = path.join(dir, filename);
    const bytes = await file.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(bytes));

    const relativePath = `${entity}/${entityId}/${filename}`;
    return NextResponse.json({ path: relativePath });
  } catch (e) {
    console.error("Upload error:", e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
