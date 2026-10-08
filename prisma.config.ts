// Prisma ORM (classic ORM 7) config — schema + CLI datasource.
// The Composer section from `prisma init` was removed; this project uses the
// classic ORM workflow (schema.prisma + prisma db push / migrate).
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use the UNPOOLED Neon URL for CLI operations (migrations, db push).
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
