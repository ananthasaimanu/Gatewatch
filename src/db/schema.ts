import {
  pgTable,
  varchar,
  doublePrecision,
  timestamp,
  integer,
  index,
} from "drizzle-orm/pg-core";

/**
 * Drizzle schema — PostgreSQL tables used by GateWatch.
 *
 * The app runs without a database (demo mode), but when DATABASE_URL is
 * provided these tables are created at bootstrap (src/lib/bootstrap.ts).
 */

export const stations = pgTable(
  "stations",
  {
    code: varchar("code", { length: 8 }).primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    line: varchar("line", { length: 60 }),
  },
  (table) => [index("stations_line_idx").on(table.line)],
);

export const crossings = pgTable(
  "crossings",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    stationA: varchar("station_a", { length: 8 }).notNull(),
    stationB: varchar("station_b", { length: 8 }).notNull(),
    kmFromA: doublePrecision("km_from_a").notNull(),
    kmFromB: doublePrecision("km_from_b").notNull(),
    minutesFromA: doublePrecision("minutes_from_a").notNull(),
    minutesFromB: doublePrecision("minutes_from_b").notNull(),
  },
  (table) => [index("crossings_station_a_idx").on(table.stationA)],
);

export const overpassTiles = pgTable("overpass_tiles", {
  tile: varchar("tile", { length: 32 }).primaryKey(),
  queriedAt: timestamp("queried_at", { withTimezone: true }).notNull(),
});

export const stationBoardCache = pgTable(
  "station_board_cache",
  {
    stationCode: varchar("station_code", { length: 8 }).primaryKey(),
    payload: varchar("payload", { length: 20000 }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
);

export const apiUsage = pgTable("api_usage", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  month: varchar("month", { length: 7 }).notNull(),
  requests: integer("requests").notNull().default(0),
});

export const gateReports = pgTable(
  "gate_reports",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    gateId: varchar("gate_id", { length: 40 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(),
    deviceId: varchar("device_id", { length: 80 }),
    reportedAt: timestamp("reported_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("gate_reports_gate_idx").on(table.gateId)],
);
