import type { NextApiRequest, NextApiResponse } from "next";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { handleApiRequest } from "@backend/api-router";

export const config = { api: { bodyParser: false } };

function toWebRequest(req: NextApiRequest) {
  const headers = new Headers();
  for (let index = 0; index < req.rawHeaders.length; index += 2) {
    headers.append(req.rawHeaders[index], req.rawHeaders[index + 1]);
  }

  const encrypted = "encrypted" in req.socket && req.socket.encrypted;
  const forwardedProtocol = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol = encrypted || forwardedProtocol === "https" ? "https" : "http";
  const url = new URL(req.url ?? "/api", `${protocol}://${headers.get("host") ?? "localhost"}`);
  const method = req.method ?? "GET";
  const request: RequestInit & { duplex?: "half" } = { method, headers };
  if (method !== "GET" && method !== "HEAD") {
    request.body = Readable.toWeb(req) as ReadableStream<Uint8Array>;
    request.duplex = "half";
  }
  return new Request(url, request);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const request = toWebRequest(req);
  const path = new URL(request.url).pathname.split("/").slice(2).filter(Boolean).map(decodeURIComponent);
  const response = await handleApiRequest(request, path);
  res.statusCode = response.status;
  for (const [key, value] of response.headers) {
    if (key !== "set-cookie") res.setHeader(key, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader("Set-Cookie", cookies);

  if (!response.body) {
    res.end();
    return;
  }
  await pipeline(Readable.fromWeb(response.body as NodeReadableStream<Uint8Array>), res);
}
