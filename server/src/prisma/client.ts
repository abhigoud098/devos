import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL || "",
      connectionTimeoutMillis: 10000,
      max: process.env.NODE_ENV === "production" ? 5 : 10,
    }),
  });

if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;

export default prisma;
