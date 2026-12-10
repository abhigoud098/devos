import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { getAuthUser } from "@backend/auth/auth-server";
import { Prisma } from "@prisma/client";
import { isAllowedWorkspaceKey } from "@backend/workspace/collection-route";

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const where = { userId: user.id };

  const [learningTopics, notes, projects, resources, plannerTasks, dsaProblems, studySessions, workspace, appearance] =
    await prisma.$transaction([
      prisma.learningTopic.findMany({ where, include: { revisionSchedule: true } }),
      prisma.note.findMany({ where }),
      prisma.project.findMany({ where }),
      prisma.resourceItem.findMany({ where }),
      prisma.plannerTask.findMany({ where }),
      prisma.dSAProblem.findMany({ where }),
      prisma.studySession.findMany({ where }),
      prisma.workspaceValue.findMany({ where, select: { key: true, value: true } }),
      prisma.userPreference.findUnique({ where, select: { theme: true, dimMode: true } }),
    ]);

  return NextResponse.json({
    version: 2,
    exportedAt: new Date().toISOString(),
    learningTopics, notes, projects, resources, plannerTasks, dsaProblems, studySessions,
    appearance,
    workspace: Object.fromEntries(workspace.map(({ key, value }) => [key, value])),
  }, { headers: { "Cache-Control": "no-store" } });
}

function backupId(userId: string, sourceId: unknown) {
  if (typeof sourceId !== "string" && typeof sourceId !== "number") return undefined;
  return createHash("sha256").update(JSON.stringify([userId, String(sourceId)])).digest("hex");
}

export async function POST(req: Request) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      learningTopics = [],
      notes = [],
      projects = [],
      resources = [],
      plannerTasks = [],
      dsaProblems = [],
      studySessions = [],
      workspace = {},
      appearance,
    } = body;

    // Use transaction to ensure data integrity
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      if (appearance && (appearance.theme === "dark" || appearance.theme === "light") &&
          typeof appearance.dimMode === "boolean") {
        const value = { theme: appearance.theme, dimMode: appearance.dimMode };
        await tx.userPreference.upsert({
          where: { userId: user.id },
          create: { userId: user.id, ...value },
          update: value,
        });
      }
      for (const [key, raw] of Object.entries(workspace)) {
        if (!isAllowedWorkspaceKey(key) || !raw || typeof raw !== "object" ||
            Array.isArray(raw) || JSON.stringify(raw).length > 8_000_000) continue;
        const value = raw as Prisma.InputJsonObject;
        await tx.workspaceValue.upsert({
          where: { userId_key: { userId: user.id, key } },
          create: { userId: user.id, key, value },
          update: { value },
        });
      }

      // 1. Sync Notes
      for (const note of notes) {
        if (note.title && note.content) {
          const id = backupId(user.id, note.id);
          if (id && await tx.note.findFirst({
            where: { userId: user.id, id: { in: [String(note.id), id] } },
            select: { id: true },
          })) continue;
          await tx.note.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              title: note.title,
              content: note.content,
              type: note.type || "General",
              image: note.image || null,
            },
          });
        }
      }

      // 2. Sync Projects
      for (const proj of projects) {
        if (proj.title && proj.tech) {
          const id = backupId(user.id, proj.id);
          if (id && await tx.project.findFirst({
            where: { userId: user.id, id: { in: [String(proj.id), id] } },
            select: { id: true },
          })) continue;
          await tx.project.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              title: proj.title,
              description: proj.description || "",
              tech: proj.tech,
              github: proj.github || "",
              live: proj.live || "",
              status: proj.status || "Idea",
              image: proj.image || null,
            },
          });
        }
      }

      // 3. Sync Resources
      for (const res of resources) {
        if (res.title && res.url) {
          const id = backupId(user.id, res.id);
          if (id && await tx.resourceItem.findFirst({
            where: { userId: user.id, id: { in: [String(res.id), id] } },
            select: { id: true },
          })) continue;
          await tx.resourceItem.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              title: res.title,
              url: res.url,
              description: res.description || "",
              type: res.type || "Article",
              image: res.image || null,
            },
          });
        }
      }

      // 4. Sync Planner Tasks
      for (const task of plannerTasks) {
        if (task.title && task.date) {
          const id = backupId(user.id, task.id);
          if (id && await tx.plannerTask.findFirst({
            where: { userId: user.id, id: { in: [String(task.id), id] } },
            select: { id: true },
          })) continue;
          await tx.plannerTask.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              title: task.title,
              description: task.description || "",
              date: task.date,
              hours: String(task.hours || "1"),
              status: task.status || "Pending",
              image: task.image || null,
            },
          });
        }
      }

      // 5. Sync DSA Problems
      for (const dsa of dsaProblems) {
        if (dsa.name) {
          const id = backupId(user.id, dsa.id);
          if (id && await tx.dSAProblem.findFirst({
            where: { userId: user.id, id: { in: [String(dsa.id), id] } },
            select: { id: true },
          })) continue;
          await tx.dSAProblem.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              name: dsa.name,
              number: String(dsa.number || ""),
              pattern: dsa.pattern || "Arrays",
              method: dsa.method || "Two Pointer",
              difficulty: dsa.difficulty || "Medium",
              status: dsa.status || "Solved",
              struggle: dsa.struggle || "",
              learning: dsa.learning || "",
              revisionEnabled: Boolean(dsa.revisionEnabled ?? dsa.revision?.enabled),
              revisionDate: dsa.revisionDate || dsa.revision?.date || null,
              revisionInterval: dsa.revisionInterval || dsa.revision?.interval || null,
              revisionNotes: dsa.revisionNotes || dsa.revision?.notes || null,
              revisionDone: Boolean(dsa.revisionDone ?? dsa.revision?.done),
              image: dsa.image || null,
            },
          });
        }
      }

      // 6. Sync Study Sessions
      for (const session of studySessions) {
        if (session.duration) {
          const id = backupId(user.id, session.id);
          if (id && await tx.studySession.findFirst({
            where: { userId: user.id, id: { in: [String(session.id), id] } },
            select: { id: true },
          })) continue;
          await tx.studySession.createMany({
            skipDuplicates: true,
            data: {
              id,
              userId: user.id,
              type: session.type || "focus",
              duration: Number(session.duration) || 25,
              completedAt: session.completedAt ? new Date(session.completedAt) : new Date(),
            },
          });
        }
      }

      // 7. Sync Learning Topics
      for (const top of learningTopics) {
        if (top.technology && top.topic) {
          const sourceId = typeof top.id === "string" && top.id ? top.id : undefined;
          const importId = sourceId
            ? createHash("sha256").update(JSON.stringify([user.id, sourceId])).digest("hex")
            : undefined;
          if (sourceId && importId) {
            const existing = await tx.learningTopic.findFirst({
              where: { userId: user.id, id: { in: [sourceId, importId] } },
              select: { id: true },
            });
            if (existing) continue;
          }

          await tx.learningTopic.create({
            data: {
              id: importId,
              userId: user.id,
              technology: top.technology,
              topic: top.topic,
              subtopic: top.subtopic || null,
              status: top.status || "not-started",
              confidence: String(top.confidence || "3"),
              difficulty: top.difficulty || "medium",
              hoursStudied: Number(top.hoursStudied) || 0,
              scheduledDate: top.scheduledDate || null,
              scheduledTime: top.scheduledTime || null,
              scheduledAt: top.scheduledAt ? new Date(top.scheduledAt) : null,
              lastStudied: top.lastStudied ? new Date(top.lastStudied) : null,
              notes: top.notes || null,
              image: top.image || null,
              resources: Array.isArray(top.resources) ? top.resources : [],
              interviewQuestions: Array.isArray(top.interviewQuestions) ? top.interviewQuestions : [],
              createdAt: top.createdAt ? new Date(top.createdAt) : undefined,
              updatedAt: top.updatedAt ? new Date(top.updatedAt) : undefined,
              needRevision: Boolean(top.needRevision),
              revisionSchedule: {
                create: Array.isArray(top.revisionSchedule)
                  ? top.revisionSchedule.map((rev: any) => ({
                      date: rev.date,
                      offsetDays: Number(rev.offsetDays) || 0,
                      done: Boolean(rev.done),
                      doneAt: rev.doneAt ? new Date(rev.doneAt) : null,
                      reviewCount: Number(rev.reviewCount) || 0,
                      source: rev.source || "system",
                      notes: rev.notes || null,
                    }))
                  : [],
              },
            },
          });
        }
      }
    });

    return NextResponse.json({ success: true, message: "Sync complete" });
  } catch (error) {
    console.error("POST /api/sync error:", error);
    return NextResponse.json(
      { error: "Failed to sync local data to PostgreSQL" },
      { status: 500 },
    );
  }
}
