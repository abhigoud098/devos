import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { isSameOrigin } from "./cookies";
import { createSession, sessionResponse } from "./session";
import { signAccessToken } from "./tokens";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = (await req.json().catch(() => null)) || {};
    const { email, password, rememberMe } = body;

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 },
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
      },
    });

    if (!user || user.password !== password) {
      return NextResponse.json(
        { error: "Incorrect email or password." },
        { status: 401 },
      );
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
    };

    const { session, accessToken } = await prisma.$transaction(async (tx) => {
      const session = await createSession(tx, user.id, rememberMe === true);
      const accessToken = await signAccessToken(user.id, session.row.id);
      return { session, accessToken };
    });
    return sessionResponse(req, sessionUser, accessToken, session.row, session.refreshToken);
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Login failed. Please check your database connection." },
      { status: 500 },
    );
  }
}
