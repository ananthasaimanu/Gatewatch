import { db, isDbConfigured } from "@/db";
import { stations } from "@/db/schema";

/**
 * CREATE TABLE IF NOT EXISTS + station seed.
 *
 * No-op when no DATABASE_URL is configured (demo mode) — the app runs
 * entirely on the seeded offline snapshot instead.
 */
export async function ensureDb(): Promise<void> {
  if (!isDbConfigured || !db) return;

  await db.execute(
    `CREATE TABLE IF NOT EXISTS stations (
      code VARCHAR(8) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      lat DOUBLE PRECISION NOT NULL,
      lon DOUBLE PRECISION NOT NULL,
      line VARCHAR(60)
    )`,
  );
  await db.execute(
    `CREATE TABLE IF NOT EXISTS crossings (
      id VARCHAR(40) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      lat DOUBLE PRECISION NOT NULL,
      lon DOUBLE PRECISION NOT NULL,
      station_a VARCHAR(8) NOT NULL,
      station_b VARCHAR(8) NOT NULL,
      km_from_a DOUBLE PRECISION NOT NULL,
      km_from_b DOUBLE PRECISION NOT NULL,
      minutes_from_a DOUBLE PRECISION NOT NULL,
      minutes_from_b DOUBLE PRECISION NOT NULL
    )`,
  );

  const { STATIONS } = await import("./seed");
  for (const s of STATIONS) {
    await db
      .insert(stations)
      .values({
        code: s.code,
        name: s.name,
        lat: s.lat,
        lon: s.lon,
        line: s.line,
      })
      .onConflictDoNothing();
  }
}
