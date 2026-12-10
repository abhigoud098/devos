import { z } from "zod";
import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { isRecordMissing, label, nullableText, readPatch } from "@backend/common/patch";

const patchFields = {
  title: label,
  url: label,
  description: z.string().trim(),
  type: label,
  image: nullableText,
};

export async function GET(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const resource = await prisma.resourceItem.findUnique({
      where: { id: params.id, userId: user.id },
    });
    if (!resource) return NextResponse.json({ error: "Resource not found" }, { status: 404 });

    return NextResponse.json({ resource });
  } catch (error) {
    console.error("GET /api/resources/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch resource" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const patch = await readPatch(req, patchFields);
    if (!patch.success) {
      return NextResponse.json({ error: "Invalid resource fields", details: patch.error.flatten() }, { status: 400 });
    }

    const resource = await prisma.resourceItem.update({
      where: { id: params.id, userId: user.id },
      data: patch.data,
    });

    return NextResponse.json({ success: true, resource });
  } catch (error) {
    if (isRecordMissing(error)) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }
    console.error("PATCH /api/resources/[id] error:", error);
    return NextResponse.json({ error: "Failed to update resource" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.resourceItem.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const body = await req.json();
    const { title, url, description, type, image } = body;

    const updated = await prisma.resourceItem.update({
      where: { id: params.id },
      data: {
        ...(title && { title: title.trim() }),
        ...(url && { url: url.trim() }),
        ...(description && { description: description.trim() }),
        ...(type && { type: type.trim() }),
        image: image !== undefined ? image || null : existing.image,
      },
    });

    return NextResponse.json({ success: true, resource: updated });
  } catch (error) {
    console.error("PUT /api/resources/[id] error:", error);
    return NextResponse.json({ error: "Failed to update resource" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const existing = await prisma.resourceItem.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    await prisma.resourceItem.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true, message: "Resource deleted" });
  } catch (error) {
    console.error("DELETE /api/resources/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete resource" }, { status: 500 });
  }
}
