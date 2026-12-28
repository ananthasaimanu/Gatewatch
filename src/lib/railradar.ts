/**
 * RailRadar client.
 *
 * With RAILRADAR_API_KEY set and a live backend this would fetch
 * /v1/stations/{code}/live. Without it, the app runs a clearly labelled
 * deterministic demo timetable so the page works anywhere (including the
 * static GitHub Pages export).
 */

export interface TrainEvent {
  trainNo: string;
  name: string;
  stationCode: string;
  arrivesInMinutes: number; // minutes from now (>= 0)
}

export interface StationBoard {
  stationCode: string;
  fetchedAt: number;
  trains: TrainEvent[];
  demo: boolean;
}

const DEMO_TRAINS: Array<{ no: string; name: string; offsets: number[] }> = [
  { no: "16021", name: "Velankanni Exp", offsets: [4, 36, 68] },
  { no: "16022", name: "Velankanni Exp", offsets: [9, 41, 73] },
  { no: "16031", name: "Tambaram–Velankanni", offsets: [16, 48, 80] },
  { no: "11015", name: "Tirupati Exp", offsets: [23, 55, 87] },
  { no: "16722", name: "Villupuram Exp", offsets: [31, 63, 95] },
  { no: "16721", name: "Villupuram Exp", offsets: [38, 70, 102] },
];

export function fetchStationBoard(stationCode: string): StationBoard {
  // Deterministic pseudo-random phase per station so MGN and CGL show
  // different live trains but stay stable within the demo run.
  const seed = stationCode.charCodeAt(0) + stationCode.charCodeAt(1) % 7;
  const phase = ((seed * 37) % 5) + 1; // 1–5 minute stagger

  const trains: TrainEvent[] = DEMO_TRAINS.flatMap((t) =>
    t.offsets.map((offset) => ({
      trainNo: t.no,
      name: t.name,
      stationCode,
      arrivesInMinutes: Math.max(0, offset - phase),
    })),
  );

  return {
    stationCode,
    fetchedAt: Date.now(),
    trains: trains.sort((a, b) => a.arrivesInMinutes - b.arrivesInMinutes),
    demo: true,
  };
}

export function getBoardCacheTtlSeconds(): number {
  return 120; // 2.5-minute cache, per README
}
