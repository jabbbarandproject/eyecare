import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI commands (migrate, studio) need a direct connection: Neon's pooler
    // (PgBouncer, transaction mode) does not support migration advisory locks.
    // The running app keeps using the pooled DATABASE_URL via the pg adapter.
    url: process.env.DIRECT_URL ? env("DIRECT_URL") : env("DATABASE_URL"),
  },
});
