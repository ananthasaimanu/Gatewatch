import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

// The database is optional: without DATABASE_URL the app runs a clearly
// labelled deterministic demo timetable (see src/lib/railradar.ts), so the
// page builds and runs anywhere — including the static GitHub Pages export.
export const isDbConfigured = Boolean(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __gatewatchPool?: Pool;
};

export const pool: Pool | null = databaseUrl
  ? (globalForDb.__gatewatchPool ?? new Pool({ connectionString: databaseUrl }))
  : null;

if (process.env.NODE_ENV !== "production") {
  if (pool) globalForDb.__gatewatchPool = pool;
}

export const db = pool ? drizzle(pool, { schema }) : null;
