import { z } from "zod";
import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { isRecordMissing, label, nullableText, stringOrNumber, readPatch } from "@backend/common/patch";

const patchFields = {
  name: label,
  number: stringOrNumber,
  pattern: label,
  method: label,
  difficulty: label,
  status: label,
  struggle: z.string(),
  learning: z.string(),
  image: nullableText,
  revision: z.object({
    enabled: z.boolean(),
    date: nullableText,
    interval: nullableText,
    notes: nullableText,
    done: z.boolean(),
  }).partial().strict().refine((fields) => Object.keys(fields).length > 0),
};

export async function GET(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const problem = await prisma.dSAProblem.findUnique({
      where: { id: params.id, userId: user.id },
    });
    if (!problem) return NextResponse.json({ error: "Problem not found" }, { status: 404 });

    return NextResponse.json({ problem });
  } catch (error) {
    console.error("GET /api/dsa/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch problem" }, { status: 500 });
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
      return NextResponse.json({ error: "Invalid problem fields", details: patch.error.flatten() }, { status: 400 });
    }
    const { revision, ...fields } = patch.data;

    const problem = await prisma.dSAProblem.update({
      where: { id: params.id, userId: user.id },
      data: {
        ...fields,
        revisionEnabled: revision?.enabled,
        revisionDate: revision?.date,
        revisionInterval: revision?.interval,
        revisionNotes: revision?.notes,
        revisionDone: revision?.done,
      },
    });

    return NextResponse.json({ success: true, problem });
  } catch (error) {
    if (isRecordMissing(error)) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 });
    }
    console.error("PATCH /api/dsa/[id] error:", error);
    return NextResponse.json({ error: "Failed to update problem" }, { status: 500 });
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

    const existing = await prisma.dSAProblem.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 });
    }

    const body = await req.json();
    const {
      name,
      number,
      pattern,
      method,
      difficulty,
      status,
      struggle,
      learning,
      revision,
      image,
    } = body;

    const updated = await prisma.dSAProblem.update({
      where: { id: params.id },
      data: {
        ...(name && { name: name.trim() }),
        ...(number !== undefined && { number: String(number) }),
        ...(pattern && { pattern: pattern.trim() }),
        ...(method && { method: method.trim() }),
        ...(difficulty && { difficulty }),
        ...(status && { status }),
        ...(struggle !== undefined && { struggle }),
        ...(learning !== undefined && { learning }),
        ...(revision && {
          revisionEnabled: Boolean(revision.enabled),
          revisionDate: revision.date || null,
          revisionInterval: revision.interval || null,
          revisionNotes: revision.notes || null,
          revisionDone: Boolean(revision.done),
        }),
        image: image !== undefined ? image || null : existing.image,
      },
    });

    return NextResponse.json({ success: true, problem: updated });
  } catch (error) {
    console.error("PUT /api/dsa/[id] error:", error);
    return NextResponse.json({ error: "Failed to update problem" }, { status: 500 });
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

    const existing = await prisma.dSAProblem.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 });
    }

    await prisma.dSAProblem.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true, message: "Problem deleted" });
  } catch (error) {
    console.error("DELETE /api/dsa/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete problem" }, { status: 500 });
  }
}
