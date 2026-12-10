import { NextRequest } from "next/server";

export const authCookies = {
  access: { name: "devos_access_token", path: "/api" },
  refresh: { name: "devos_refresh", path: "/api/auth" },
} as const;

export function readAuthCookie(request: Request, name: string) {
  return new NextRequest(request.url, { headers: request.headers }).cookies.get(name)?.value;
}

export function authCookieOptions(request: Request, path: string) {
  const url = new URL(request.url);
  const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: url.protocol === "https:" || (process.env.NODE_ENV === "production" && !localHttp),
    path,
  };
}

export function isSameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;

  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
