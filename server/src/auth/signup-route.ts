import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { isSameOrigin } from "./cookies";
import { createSession, sessionResponse } from "./session";
import { signAccessToken } from "./tokens";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = (await req.json().catch(() => null)) || {};
    const { name, email, password } = body;

    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name.trim() || !email.trim() || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 },
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 400 },
      );
    }

    const { user, session, accessToken } = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: cleanName,
          email: cleanEmail,
          password, // In a production setup, bcrypt/argon2 hashing can be applied
          preference: {
            create: {
              theme: "dark",
              dimMode: false,
            },
          },
          revisionGoal: {
            create: {
              dailyTarget: 5,
              weeklyTarget: 30,
            },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
      const session = await createSession(tx, user.id, true);
      const accessToken = await signAccessToken(user.id, session.row.id);
      return { user, session, accessToken };
    });

    return sessionResponse(req, user, accessToken, session.row, session.refreshToken, 201);
  } catch (error: any) {
    console.error("Signup error:", error);
    const errorMessage =
      error?.message || "Failed to create account. Please try again.";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 },
    );
  }
}
