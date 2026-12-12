import "dotenv/config";
import { defineConfig } from "prisma/config";

function migrationDatabaseUrl() {
  const configuredUrl = process.env.DIRECT_URL?.trim()
    || process.env.DATABASE_URL_UNPOOLED?.trim()
    || process.env.DATABASE_URL?.trim();
  if (!configuredUrl) return undefined;

  const url = new URL(configuredUrl);
  // Prisma Migrate holds a session-level lock. Neon exposes the same endpoint
  // without the -pooler suffix for commands that need a direct session.
  if (!/^ep-[^.]+-pooler\.(?:[^.]+\.)*neon\.tech$/.test(url.hostname)) {
    return configuredUrl;
  }

  url.hostname = url.hostname.replace(/-pooler\./, ".");
  url.searchParams.delete("pgbouncer");
  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx --env-file=.env prisma/seed.ts",
  },
  datasource: {
    url: migrationDatabaseUrl(),
  },
});
