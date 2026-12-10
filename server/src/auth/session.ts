import type { AuthSession, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { authCookieOptions, authCookies, readAuthCookie } from "./cookies";
import { accessLifetimeSeconds, generateRefreshToken, hashRefreshToken, refreshLifetimeSeconds } from "./tokens";

export const sessionUserSelect = { id: true, name: true, email: true } as const;

function clearLegacySessionCookie(request: Request, response: NextResponse) {
  const name = "devos_session_id";
  if (readAuthCookie(request, name) !== undefined) {
    response.cookies.set(name, "", { ...authCookieOptions(request, "/api/auth"), maxAge: 0 });
  }
  return response;
}

export async function createSession(tx: Prisma.TransactionClient, userId: string, persistent: boolean) {
  const refresh = generateRefreshToken();
  await tx.authSession.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } });
  const row = await tx.authSession.create({
    data: { userId, refreshTokenHash: refresh.hash, persistent, expiresAt: new Date(Date.now() + refreshLifetimeSeconds * 1000) },
  });
  return { row, refreshToken: refresh.token };
}

export function sessionResponse(
  request: Request,
  user: { id: string; name: string; email: string },
  accessToken: string,
  session: Pick<AuthSession, "persistent" | "expiresAt">,
  refreshToken: string,
  status = 200,
) {
  const response = NextResponse.json(
    { success: true, user, expiresIn: accessLifetimeSeconds },
    { status, headers: { "Cache-Control": "no-store" } },
  );
  const accessExpiresAt = new Date(Math.min(Date.now() + accessLifetimeSeconds * 1000, session.expiresAt.getTime()));
  const values = [
    { ...authCookies.access, value: accessToken, expiresAt: accessExpiresAt },
    { ...authCookies.refresh, value: refreshToken, expiresAt: session.expiresAt },
  ];
  for (const { name, path, value, expiresAt } of values) {
    response.cookies.set(name, value, {
      ...authCookieOptions(request, path),
      ...(session.persistent && { expires: expiresAt }),
    });
  }
  return clearLegacySessionCookie(request, response);
}

export function clearAuthCookies(request: Request, response: NextResponse) {
  for (const { name, path } of Object.values(authCookies)) {
    response.cookies.set(name, "", { ...authCookieOptions(request, path), maxAge: 0 });
  }
  return clearLegacySessionCookie(request, response);
}

export function refreshHash(request: Request) {
  const token = readAuthCookie(request, authCookies.refresh.name);
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? hashRefreshToken(token) : null;
}
