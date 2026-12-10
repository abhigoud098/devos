import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { revisionDate, done = true, notes } = body;

    if (!revisionDate) {
      return NextResponse.json(
        { error: "revisionDate is required" },
        { status: 400 },
      );
    }

    const topic = await prisma.learningTopic.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!topic) {
      return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    }

    const count = await prisma.$transaction(async (tx) => {
      await tx.learningTopic.update({
        where: { id: topic.id },
        data: { updatedAt: new Date() },
      });

      const updated = await tx.revisionEntry.updateMany({
        where: { topicId: topic.id, date: revisionDate, ...(done && { done: false }) },
        data: {
          done: Boolean(done),
          doneAt: done ? new Date() : null,
          reviewCount: { increment: done ? 1 : 0 },
          ...(typeof notes === "string" && { notes }),
        },
      });

      if (updated.count) {
        const pending = await tx.revisionEntry.count({
          where: { topicId: topic.id, done: false },
        });
        await tx.learningTopic.update({
          where: { id: topic.id },
          data: { needRevision: pending > 0 },
        });
      }
      return updated.count;
    });

    return NextResponse.json({ success: true, count });
  } catch (error) {
    console.error("PUT /api/learning/[id]/revision error:", error);
    return NextResponse.json(
      { error: "Failed to update revision" },
      { status: 500 },
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { date, offsetDays, notes } = await req.json();
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isInteger(offsetDays) || offsetDays < 0) {
      return NextResponse.json({ error: "Enter a valid revision date and interval." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const topic = await tx.learningTopic.updateMany({
        where: { id: params.id, userId: user.id },
        data: { updatedAt: new Date() },
      });
      if (!topic.count) return "missing";

      const existing = await tx.revisionEntry.findFirst({
        where: { topicId: params.id, date },
      });
      if (existing) return "duplicate";

      await tx.learningTopic.update({
        where: { id: params.id },
        data: {
          status: "revising",
          needRevision: true,
          revisionSchedule: {
            create: { date, offsetDays, notes: typeof notes === "string" ? notes : null, source: "custom" },
          },
        },
      });
      return "created";
    });

    if (result === "missing") return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    if (result === "duplicate") {
      return NextResponse.json({ error: "Revision already scheduled for this date." }, { status: 409 });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/learning/[id]/revision error:", error);
    return NextResponse.json({ error: "Failed to schedule revision" }, { status: 500 });
  }
}
