import { z } from "zod";
import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { isRecordMissing, label, nullableText, stringOrNumber, readPatch } from "@backend/common/patch";

const patchFields = {
  title: label,
  description: z.string().trim(),
  date: z.string().date(),
  hours: stringOrNumber,
  status: label,
  image: nullableText,
};

export async function GET(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const task = await prisma.plannerTask.findUnique({
      where: { id: params.id, userId: user.id },
    });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    return NextResponse.json({ task });
  } catch (error) {
    console.error("GET /api/planner/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch task" }, { status: 500 });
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
      return NextResponse.json({ error: "Invalid task fields", details: patch.error.flatten() }, { status: 400 });
    }

    const task = await prisma.plannerTask.update({
      where: { id: params.id, userId: user.id },
      data: patch.data,
    });

    return NextResponse.json({ success: true, task });
  } catch (error) {
    if (isRecordMissing(error)) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    console.error("PATCH /api/planner/[id] error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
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

    const existing = await prisma.plannerTask.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const body = await req.json();
    const { title, description, date, hours, status, image } = body;

    const updated = await prisma.plannerTask.update({
      where: { id: params.id },
      data: {
        ...(title && { title: title.trim() }),
        ...(description && { description: description.trim() }),
        ...(date && { date: date.trim() }),
        ...(hours !== undefined && { hours: String(hours) }),
        ...(status && { status }),
        image: image !== undefined ? image || null : existing.image,
      },
    });

    return NextResponse.json({ success: true, task: updated });
  } catch (error) {
    console.error("PUT /api/planner/[id] error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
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

    const existing = await prisma.plannerTask.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await prisma.plannerTask.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true, message: "Task deleted" });
  } catch (error) {
    console.error("DELETE /api/planner/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
