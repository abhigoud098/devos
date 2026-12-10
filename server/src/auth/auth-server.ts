import { prisma } from "@backend/prisma/client";
import { sessionUserSelect } from "./session";
import { verifyAccessToken } from "./tokens";

export async function getAuthUser(req: Request) {
  const claims = await verifyAccessToken(req);
  if (!claims) return null;
  const expectedUserId = req.headers.get("x-devos-user");
  if (expectedUserId && expectedUserId !== claims.userId) return null;

  const session = await prisma.authSession.findUnique({
    where: { id: claims.sessionId, userId: claims.userId, expiresAt: { gt: new Date() } },
    select: { user: { select: sessionUserSelect } },
  });
  return session?.user ?? null;
}
