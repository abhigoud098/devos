import { z } from "zod";
import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { isRecordMissing, label, nullableText, readPatch } from "@backend/common/patch";

import { buildRevisionSchedule } from "@shared/revisions/schedule";

export async function GET(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const topic = await prisma.learningTopic.findFirst({
      where: { id: params.id, userId: user.id },
      include: {
        revisionSchedule: {
          orderBy: { offsetDays: "asc" },
        },
      },
    });

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    return NextResponse.json({ topic });
  } catch (error) {
    console.error("GET /api/learning/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch topic" },
      { status: 500 },
    );
  }
}

const patchFields = {
  technology: label,
  topic: label,
  subtopic: nullableText,
  status: z.enum(["not-started", "in-progress", "completed", "revising"]),
  confidence: z.union([z.number().min(1).max(5), z.enum(["1", "2", "3", "4", "5", "NA"])]).transform(String),
  difficulty: z.enum(["easy", "medium", "hard", "NA"]),
  hoursStudied: z.union([z.number(), label]).pipe(z.coerce.number().finite().nonnegative()),
  notes: nullableText,
  image: nullableText,
  scheduledDate: z.union([z.string().date(), z.literal(""), z.null()]).transform((value) => value || null),
  scheduledTime: z.union([z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/), z.literal(""), z.null()])
    .transform((value) => value || null),
  needRevision: z.boolean(),
};

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const patch = await readPatch(req, patchFields);
    if (!patch.success) {
      return NextResponse.json({ error: "Invalid topic fields", details: patch.error.flatten() }, { status: 400 });
    }

    const { needRevision, ...fields } = patch.data;
    const requestedRevision = fields.status === "revising" ? true : needRevision;
    const scheduleChanged = fields.scheduledDate !== undefined || fields.scheduledTime !== undefined;

    const topic = await prisma.$transaction(async (tx) => {
      const where = { id: params.id, userId: user.id };
      const include = { revisionSchedule: { orderBy: { offsetDays: "asc" as const } } };
      const updated = await tx.learningTopic.update({
        where,
        data: {
          ...fields,
          ...(fields.status !== undefined || fields.hoursStudied !== undefined ? { lastStudied: new Date() } : {}),
          updatedAt: new Date(),
        },
        include,
      });

      if (!scheduleChanged && requestedRevision === undefined) return updated;

      const scheduledAt = scheduleChanged && updated.scheduledDate
        ? new Date(`${updated.scheduledDate}T${updated.scheduledTime || "09:00"}`)
        : null;
      const addSchedule = requestedRevision === true && updated.revisionSchedule.length === 0;
      const removeSchedule = requestedRevision === false && updated.needRevision;

      return tx.learningTopic.update({
        where,
        data: {
          ...(scheduleChanged && { scheduledAt }),
          needRevision: requestedRevision,
          ...(addSchedule && {
            revisionSchedule: {
              create: buildRevisionSchedule().map(({ date, offsetDays, done, source, notes }) => ({
                date, offsetDays, done, source, notes,
              })),
            },
          }),
          ...(removeSchedule && { revisionSchedule: { deleteMany: {} } }),
        },
        include,
      });
    });

    return NextResponse.json({ success: true, topic });
  } catch (error) {
    if (isRecordMissing(error)) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }
    console.error("PATCH /api/learning/[id] error:", error);
    return NextResponse.json({ error: "Failed to update topic" }, { status: 500 });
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

    const existing = await prisma.learningTopic.findFirst({
      where: { id: params.id, userId: user.id },
      include: { revisionSchedule: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    const body = await req.json();
    const {
      technology,
      topic,
      subtopic,
      status,
      confidence,
      difficulty,
      hoursStudied,
      notes,
      scheduledDate,
      scheduledTime,
      needRevision,
      image,
    } = body;

    let scheduledAt: Date | undefined = undefined;
    if (scheduledDate) {
      scheduledAt = new Date(
        scheduledTime ? `${scheduledDate}T${scheduledTime}` : `${scheduledDate}T09:00:00`,
      );
    }

    const isRevisionRequested = Boolean(
      needRevision !== undefined ? needRevision || status === "revising" : existing.needRevision,
    );

    // Handle revision schedule transition
    let revisionOps = {};
    if (isRevisionRequested && existing.revisionSchedule.length === 0) {
      const schedule = buildRevisionSchedule();
      revisionOps = {
        revisionSchedule: {
          create: schedule.map((r) => ({
            date: r.date,
            offsetDays: r.offsetDays,
            done: false,
            source: r.source || "system",
            notes: r.notes || "",
          })),
        },
      };
    } else if (!isRevisionRequested && existing.revisionSchedule.length > 0) {
      revisionOps = {
        revisionSchedule: {
          deleteMany: {},
        },
      };
    }

    const updated = await prisma.learningTopic.update({
      where: { id: params.id },
      data: {
        ...(technology && { technology: technology.trim() }),
        ...(topic && { topic: topic.trim() }),
        subtopic: subtopic !== undefined ? subtopic?.trim() || null : existing.subtopic,
        ...(status && { status }),
        ...(confidence !== undefined && { confidence: String(confidence) }),
        ...(difficulty && { difficulty }),
        ...(hoursStudied !== undefined && { hoursStudied: Number(hoursStudied) }),
        lastStudied: new Date(),
        scheduledDate: scheduledDate !== undefined ? scheduledDate || null : existing.scheduledDate,
        scheduledTime: scheduledTime !== undefined ? scheduledTime || null : existing.scheduledTime,
        scheduledAt: scheduledDate !== undefined ? scheduledAt || null : existing.scheduledAt,
        notes: notes !== undefined ? notes?.trim() || null : existing.notes,
        image: image !== undefined ? image || null : existing.image,
        needRevision: isRevisionRequested,
        ...revisionOps,
      },
      include: {
        revisionSchedule: true,
      },
    });

    return NextResponse.json({ success: true, topic: updated });
  } catch (error) {
    console.error("PUT /api/learning/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update topic" },
      { status: 500 },
    );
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

    const existing = await prisma.learningTopic.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    await prisma.learningTopic.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true, message: "Topic deleted" });
  } catch (error) {
    console.error("DELETE /api/learning/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete topic" },
      { status: 500 },
    );
  }
}
