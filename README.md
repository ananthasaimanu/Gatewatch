# 🚦 GateWatch — Indian Railways Level Crossing Status

Mobile-first Next.js (App Router) + PostgreSQL/Drizzle app that predicts whether a railway
level-crossing gate is **OPEN / CLOSING SOON / CLOSED** from live train data (RailRadar),
OpenStreetMap crossing coordinates (Overpass) and crowdsourced commuter reports.

## Project structure

```
src/
  app/
    page.tsx                         Home: GPS → Nearest Crossing card, Leaflet map, list
    gate/[id]/page.tsx               Gate detail: giant status banner, countdown, report buttons
    api/
      health/route.ts                Health + DB bootstrap
      crossings/route.ts             GET  /api/crossings?lat&lon&radius
      gate-status/[gateId]/route.ts  GET  /api/gate-status/:gateId
      gate-status/[gateId]/report/route.ts  POST {status, deviceId}
  components/  HomeClient, GateClient, MapView (Leaflet), ui helpers
  db/schema.ts Drizzle schema
  lib/
    crossings.ts   Overpass discovery, tile cache, node clustering, flanking-station mapping
    railradar.ts   RailRadar client: 2.5-min DB cache, in-flight dedupe, monthly budget guard
    prediction.ts  Closure-window engine + crowd override + demo simulation
    seed.ts        Seed stations (MSB…CGL line) + offline OSM snapshot around Maraimalai Nagar
    bootstrap.ts   CREATE TABLE IF NOT EXISTS + station seed
```

## Database (PostgreSQL)

| table | purpose |
|---|---|
| `stations` | IR station code, name, lat/lon (seeded + OSM `ref`/`railway:ref`) |
| `crossings` | one row per physical gate (clustered OSM nodes) + flanking stations A/B with km & minutes |
| `overpass_tiles` | 0.05° tiles already queried → Overpass is hit once per region |
| `station_board_cache` | normalised RailRadar `/v1/stations/{code}/live` payload + fetchedAt |
| `api_usage` | RailRadar requests per month (budget guard) |
| `gate_reports` | crowdsourced OPEN/CLOSED reports with timestamps |

## Prediction logic

1. Fetch live boards for both flanking stations (cached 120–180 s; only the nearest gate on the
   home screen and the opened gate may trigger a fetch; hard monthly budget, default 450).
2. Trains seen at both stations → direction + real run time; gate time is interpolated with the
   station→gate offsets. Trains seen at one station → ±offset (low confidence).
3. Gate closes `GATE_CLOSE_LEAD_MINUTES` (5–8) before the train reaches it and reopens
   `GATE_CLEAR_AFTER_MINUTES` after; overlapping windows merge (back-to-back trains).
4. `CLOSED` inside a window (returns train no./name + clearance time), `CLOSING_SOON` within 4 min of
   one, otherwise `OPEN` with the next closure.
5. A commuter report from the last 15 min overrides it ("Verified by commuter X mins ago").

Without `RAILRADAR_API_KEY` the app runs a clearly labelled deterministic demo timetable.
