import { Prisma } from "@prisma/client";
import { z } from "zod";

export const label = z.string().trim().min(1);
export const nullableText = z.string().trim().nullable().transform((value) => value || null);
export const stringOrNumber = z.union([z.string(), z.number().finite()]).transform(String);

export async function readPatch<Shape extends z.ZodRawShape>(
  req: Request,
  fields: Shape,
) {
  const body: unknown = await req.json().catch(() => null);
  return z.object(fields).partial().strict()
    .refine((data) => Object.keys(data).length > 0)
    .safeParse(body);
}

export function isRecordMissing(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}
