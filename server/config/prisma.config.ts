import "./env";
import { fileURLToPath } from "node:url";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: fileURLToPath(new URL("../prisma/schema.prisma", import.meta.url)),
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
