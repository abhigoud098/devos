import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { isSameOrigin } from "./cookies";
import { refreshHash, sessionResponse, sessionUserSelect } from "./session";
import { generateRefreshToken, signAccessToken } from "./tokens";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const previousHash = refreshHash(request);
  if (!previousHash) return NextResponse.json({ error: "Session expired" }, { status: 401 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const refresh = generateRefreshToken();
      const [session] = await tx.authSession.updateManyAndReturn({
        where: { refreshTokenHash: previousHash, expiresAt: { gt: new Date() } },
        data: { refreshTokenHash: refresh.hash },
        include: { user: { select: sessionUserSelect } },
      });
      if (!session) return null;

      const accessToken = await signAccessToken(session.userId, session.id);
      return { session, accessToken, refreshToken: refresh.token };
    });
    if (!result) return NextResponse.json({ error: "Session expired" }, { status: 401 });

    return sessionResponse(request, result.session.user, result.accessToken, result.session, result.refreshToken);
  } catch (error) {
    console.error("Failed to refresh session:", error);
    return NextResponse.json({ error: "Could not refresh session" }, { status: 500 });
  }
}
