import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getAuthUser } from "@backend/auth/auth-server";
import { prisma } from "@backend/prisma/client";

const savedKeys = new Set([
  "note-form-draft", "planner-form-draft", "project-form-draft", "resource-form-draft",
  "dsa-form-draft", "learning-topic-draft", "revision-form-draft", "study-timer-settings", "learning-filters",
]);

export function isAllowedWorkspaceKey(key: string) {
  return savedKeys.has(key) || /^chat:[0-9a-f-]{36}$/i.test(key);
}

export async function GET(request: Request) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const key = new URL(request.url).searchParams.get("key");
  if (key && !isAllowedWorkspaceKey(key)) return NextResponse.json({ error: "Invalid workspace key" }, { status: 400 });

  const records = await prisma.workspaceValue.findMany({
    where: { userId: user.id, ...(key ? { key } : {}) },
    select: { key: true, value: true },
  });
  return NextResponse.json({ values: Object.fromEntries(records.map((record) => [record.key, record.value])) }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PATCH(request: Request) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.key !== "string" || !isAllowedWorkspaceKey(body.key) ||
      body.value === undefined || (body.value !== null && (typeof body.value !== "object" || Array.isArray(body.value)))) {
    return NextResponse.json({ error: "Invalid workspace value" }, { status: 400 });
  }
  if (JSON.stringify(body.value).length > 8_000_000) {
    return NextResponse.json({ error: "Workspace item is too large" }, { status: 413 });
  }

  const key = body.key;
  if (body.value === null) {
    await prisma.workspaceValue.deleteMany({ where: { userId: user.id, key } });
  } else {
    const value = body.value as Prisma.InputJsonObject;
    await prisma.workspaceValue.upsert({
      where: { userId_key: { userId: user.id, key } },
      create: { userId: user.id, key, value },
      update: { value },
    });
  }
  return NextResponse.json({ success: true });
}
