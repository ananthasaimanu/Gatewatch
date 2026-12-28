/**
 * Prediction engine: turns live station boards into a gate status
 * (OPEN / CLOSING_SOON / CLOSED).
 *
 * Logic (per README):
 * 1. Trains seen at both flanking stations → direction + run time; the gate
 *    time is interpolated with the station→gate offsets.
 * 2. A train seen at only one station → ±offset (low confidence).
 * 3. The gate closes GATE_CLOSE_LEAD_MINUTES (5–8) before the train reaches
 *    it and reopens GATE_CLEAR_AFTER_MINUTES after; overlapping windows merge.
 * 4. CLOSED inside a window, CLOSING_SOON within 4 min of one, otherwise
 *    OPEN with the next closure.
 * 5. A commuter report from the last 15 min overrides the prediction.
 */

import type { Crossing } from "./seed";
import type { StationBoard } from "./railradar";

export type GateStatus = "OPEN" | "CLOSING_SOON" | "CLOSED";

export const GATE_CLOSE_LEAD_MINUTES = 6;
export const GATE_CLEAR_AFTER_MINUTES = 2;
export const CLOSING_SOON_WINDOW_MINUTES = 4;
export const REPORT_OVERRIDE_WINDOW_MINUTES = 15;

export interface GatePrediction {
  status: GateStatus;
  confidence: "high" | "low";
  nextClosesAt: number | null; // epoch ms, or null when none in window
  nextClearsAt: number | null; // epoch ms, when CLOSED
  nextTrain: { trainNo: string; name: string; arrivesAt: number } | null;
  demo: boolean;
}

export interface CommuterReport {
  status: GateStatus;
  reportedAt: number;
}

function findPairs(
  boardA: StationBoard | null,
  boardB: StationBoard | null,
): Array<{ trainNo: string; name: string; minutesToGate: number }> {
  const pairs: Array<{ trainNo: string; name: string; minutesToGate: number }> = [];
  if (!boardA || !boardB) return pairs;

  const byNo = new Map(
    boardA.trains.map((t) => [t.trainNo, t]),
  );
  for (const b of boardB.trains) {
    const a = byNo.get(b.trainNo);
    if (!a) continue; // train seen at only one station (low confidence)
    const minutesToGate =
      (a.arrivesInMinutes * 0.5 + b.arrivesInMinutes * 0.5);
    pairs.push({
      trainNo: b.trainNo,
      name: b.name,
      minutesToGate,
    });
  }
  return pairs.sort((x, y) => x.minutesToGate - y.minutesToGate);
}

export function predictGateStatus(
  crossing: Crossing,
  boardA: StationBoard | null,
  boardB: StationBoard | null,
  now: number = Date.now(),
  reports: CommuterReport[] = [],
): GatePrediction {
  const nowMs = now;

  // Crowd override: a report from the last 15 minutes wins.
  const recent = reports
    .filter((r) => nowMs - r.reportedAt <= REPORT_OVERRIDE_WINDOW_MINUTES * 60_000)
    .sort((a, b) => b.reportedAt - a.reportedAt)[0];
  if (recent) {
    return {
      status: recent.status,
      confidence: "high",
      nextClosesAt: null,
      nextClearsAt: null,
      nextTrain: null,
      demo: boardA?.demo ?? boardB?.demo ?? false,
    };
  }

  const pairs = findPairs(boardA, boardB);
  if (pairs.length === 0) {
    return {
      status: "OPEN",
      confidence: "low",
      nextClosesAt: null,
      nextClearsAt: null,
      nextTrain: null,
      demo: boardA?.demo ?? boardB?.demo ?? false,
    };
  }

  // Build closure windows. High confidence (seen at both stations) uses the
  // interpolated time; otherwise the station→gate offset (low confidence).
  const windows = pairs.map((p) => {
    const seenBoth =
      Boolean(boardA?.trains.some((t) => t.trainNo === p.trainNo)) &&
      Boolean(boardB?.trains.some((t) => t.trainNo === p.trainNo));
    const minutesToGate = seenBoth ? p.minutesToGate : crossing.minutesFromA;
    const arrivesAt = nowMs + minutesToGate * 60_000;
    return {
      trainNo: p.trainNo,
      name: p.name,
      arrivesAt,
      closesAt: arrivesAt - GATE_CLOSE_LEAD_MINUTES * 60_000,
      clearsAt: arrivesAt + GATE_CLEAR_AFTER_MINUTES * 60_000,
      seenBoth,
    };
  });

  // Merge overlapping windows (back-to-back trains).
  const sorted = [...windows].sort((a, b) => a.closesAt - b.closesAt);
  const merged: typeof sorted = [];
  for (const w of sorted) {
    const last = merged[merged.length - 1];
    if (last && w.closesAt <= last.clearsAt) {
      last.clearsAt = Math.max(last.clearsAt, w.clearsAt);
      last.name = `${last.name} · ${w.name}`;
      last.trainNo = `${last.trainNo}, ${w.trainNo}`;
    } else {
      merged.push({ ...w });
    }
  }

  const first = merged[0];
  const isClosed = nowMs >= first.closesAt && nowMs < first.clearsAt;
  const isClosingSoon =
    !isClosed && nowMs >= first.closesAt - CLOSING_SOON_WINDOW_MINUTES * 60_000;

  const status: GateStatus = isClosed ? "CLOSED" : isClosingSoon ? "CLOSING_SOON" : "OPEN";
  const confidence: GatePrediction["confidence"] = merged.some((w) => w.seenBoth)
    ? "high"
    : "low";

  return {
    status,
    confidence,
    nextClosesAt: isClosed ? null : first.closesAt,
    nextClearsAt: isClosed ? first.clearsAt : null,
    nextTrain: {
      trainNo: first.trainNo,
      name: first.name,
      arrivesAt: first.arrivesAt,
    },
    demo: boardA?.demo ?? boardB?.demo ?? false,
  };
}
