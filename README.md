# 🚦 GateWatch — Indian Railways Level Crossing Status

Mobile-first Next.js (App Router) app that predicts whether a railway
level-crossing gate is **OPEN / CLOSING SOON / CLOSED** from live train data
(RailRadar), OpenStreetMap crossing coordinates and crowdsourced commuter
reports.

## Project structure

```
src/
  app/
    page.tsx                         Home: GPS → nearest crossing card, Leaflet map, list
    gate/[id]/page.tsx               Gate detail: status banner, countdown, report buttons
  components/  HomeClient, GateClient, MapView (Leaflet)
  db/
    index.ts     Postgres pool + Drizzle client (optional)
    schema.ts    Drizzle schema
  lib/
    crossings.ts   Crossing discovery + nearest-crossing lookup
    railradar.ts   RailRadar client: demo timetable without an API key
    prediction.ts  Closure-window engine + crowd override
    seed.ts        Seed stations + offline OSM-style crossing snapshot (Maraimalai Nagar)
    bootstrap.ts   CREATE TABLE IF NOT EXISTS + station seed
```

## Database (PostgreSQL) — optional

| table | purpose |
|---|---|
| `stations` | IR station code, name, lat/lon |
| `crossings` | one row per physical gate + flanking stations A/B with km & minutes |
| `overpass_tiles` | 0.05° tiles already queried → Overpass is hit once per region |
| `station_board_cache` | normalised RailRadar `/v1/stations/{code}/live` payload + fetchedAt |
| `api_usage` | RailRadar requests per month (budget guard) |
| `gate_reports` | crowdsourced OPEN/CLOSED reports with timestamps |

Without `DATABASE_URL` the app runs in **demo mode**: it uses a deterministic
simulated timetable and clearly labels every status as demo. This keeps the
page fully functional anywhere, including the static GitHub Pages export.

## Prediction logic

1. Fetch live boards for both flanking stations (cached 120–180 s; only the
   nearest gate on the home screen and the opened gate may trigger a fetch;
   hard monthly budget, default 450).
2. Trains seen at both stations → direction + real run time; gate time is
   interpolated with the station→gate offsets. Trains seen at one station →
   ±offset (low confidence).
3. Gate closes `GATE_CLOSE_LEAD_MINUTES` (5–8) before the train reaches it
   and reopens `GATE_CLEAR_AFTER_MINUTES` after; overlapping windows merge
   (back-to-back trains).
4. `CLOSED` inside a window (returns train no./name + clearance time),
   `CLOSING_SOON` within 4 min of one, otherwise `OPEN` with the next closure.
5. A commuter report from the last 15 min overrides it ("Verified by
   commuter X mins ago").

Without `RAILRADAR_API_KEY` the app runs a clearly labelled deterministic
demo timetable.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static export to ./out (for GitHub Pages)
```

## Deploy to GitHub Pages

`next.config.mjs` sets `output: "export"`, `basePath: "/Gatewatch"` and
`trailingSlash: true`, producing a fully static site in `./out`.

`.github/workflows/pages.yml` builds on push to `main` and deploys to
GitHub Pages. In the repository settings, set **Settings → Pages → Source**
to **GitHub Actions**, and the site is live at
`https://ananthasaimanu.github.io/Gatewatch/`.
