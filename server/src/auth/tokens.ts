import { createHash, randomBytes, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { authCookies, isSameOrigin, readAuthCookie } from "./cookies";

export const accessLifetimeSeconds = 10 * 60;
export const refreshLifetimeSeconds = 7 * 24 * 60 * 60;
const issuer = "devos";
const audience = "devos-api";

function signingKey() {
  const key = new TextEncoder().encode(process.env.JWT_SECRET || "");
  if (key.length < 32) throw new Error("JWT_SECRET must contain at least 32 bytes.");
  return key;
}

export async function signAccessToken(userId: string, sessionId: string) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "at+jwt" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(userId)
    .setJti(randomUUID())
    .setIssuedAt(now)
    .setExpirationTime(now + accessLifetimeSeconds)
    .sign(signingKey());
}

export async function verifyAccessToken(request: Request) {
  if (!isSameOrigin(request)) return null;
  const token = readAuthCookie(request, authCookies.access.name);
  if (!token || token.length > 2048) return null;

  const key = signingKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      typ: "at+jwt",
      issuer,
      audience,
      requiredClaims: ["sub", "sid", "iat", "exp"],
      maxTokenAge: accessLifetimeSeconds,
    });
    return typeof payload.sub === "string" && typeof payload.sid === "string"
      ? { userId: payload.sub, sessionId: payload.sid }
      : null;
  } catch {
    return null;
  }
}

export function hashRefreshToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generateRefreshToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashRefreshToken(token) };
}
