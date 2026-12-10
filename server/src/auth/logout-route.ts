import { NextResponse } from "next/server";
import { prisma } from "@backend/prisma/client";
import { isSameOrigin } from "./cookies";
import { clearAuthCookies, refreshHash } from "./session";
import { verifyAccessToken } from "./tokens";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const hash = refreshHash(request);
    const claims = await verifyAccessToken(request);
    if (hash || claims) {
      await prisma.authSession.deleteMany({
        where: {
          OR: [
            ...(hash ? [{ refreshTokenHash: hash }] : []),
            ...(claims ? [{ id: claims.sessionId, userId: claims.userId }] : []),
          ],
        },
      });
    }
    return clearAuthCookies(request, NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    console.error("Failed to sign out:", error);
    return NextResponse.json({ error: "Could not sign out" }, { status: 500 });
  }
}
