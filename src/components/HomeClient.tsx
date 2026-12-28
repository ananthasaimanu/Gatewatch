"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import MapView from "@/components/MapView";
import { CROSSINGS, type Crossing } from "@/lib/seed";
import { findCrossings, haversineKm } from "@/lib/crossings";
import { fetchStationBoard } from "@/lib/railradar";
import { predictGateStatus, type GateStatus } from "@/lib/prediction";

const DEFAULT_LOCATION = { lat: 12.7266, lon: 79.8427 }; // Maraimalai Nagar

function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function HomeClient() {
  const router = useRouter();
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [locating, setLocating] = useState(true);
  const [statuses, setStatuses] = useState<Record<string, GateStatus>>({});
  const [meta, setMeta] = useState<
    Record<string, { countdown: number; train: string; demo: boolean }>
  >({});

  // Try geolocation once, fall back to the default location.
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setLocation(DEFAULT_LOCATION);
      setLocating(false);
      return;
    }
    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!cancelled) {
          setLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          setLocating(false);
        }
      },
      () => {
        if (!cancelled) {
          setLocation(DEFAULT_LOCATION);
          setLocating(false);
        }
      },
      { timeout: 8000, maximumAge: 60000 },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute live statuses for every crossing (demo timetable).
  useEffect(() => {
    let active = true;

    const compute = () => {
      if (!active) return;
      const next: Record<string, GateStatus> = {};
      const nextMeta: Record<string, { countdown: number; train: string; demo: boolean }> = {};
      for (const c of CROSSINGS) {
        const boardA = fetchStationBoard(c.stationA);
        const boardB = fetchStationBoard(c.stationB);
        const p = predictGateStatus(c, boardA, boardB);
        next[c.id] = p.status;
        const countdown =
          p.status === "CLOSED"
            ? p.nextClearsAt ?? 0
            : p.nextClosesAt ?? 0;
        nextMeta[c.id] = {
          countdown: countdown - Date.now(),
          train: p.nextTrain ? `${p.nextTrain.trainNo} · ${p.nextTrain.name}` : "—",
          demo: p.demo,
        };
      }
      setStatuses(next);
      setMeta(nextMeta);
    };

    compute();
    const id = setInterval(compute, 20_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const nearest = useMemo(() => {
    if (!location) return null;
    return findCrossings(location.lat, location.lon, 50)[0] ?? null;
  }, [location]) as ((Crossing & { distanceKm: number }) | null);

  const ordered = useMemo(() => {
    if (!location) return CROSSINGS;
    return [...CROSSINGS].sort(
      (a, b) =>
        haversineKm(location.lat, location.lon, a.lat, a.lon) -
        haversineKm(location.lat, location.lon, b.lat, b.lon),
    );
  }, [location]);

  const onSelect = useCallback((id: string) => {
    router.push(`/gate/${id}/`);
  }, [router]);

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>🚦 GateWatch</h1>
          <div className="sub">Indian Railways level crossing status</div>
        </div>
        <span className="badge demo">
          <span className="dot closing" /> Demo timetable
        </span>
      </div>

      {locating ? (
        <div className="card">
          <span className="spinner" /> Locating you…
        </div>
      ) : (
        <>
          <MapView
            crossings={ordered}
            statuses={statuses}
            selectedId={nearest?.id}
            onSelect={onSelect}
          />

          {nearest && (
            <div className="card">
              <div className="row">
                <div>
                  <div className="gate-title">{nearest.name}</div>
                  <div className="gate-sub">
                    {nearest.distanceKm.toFixed(2)} km away ·{" "}
                    {nearest.stationA}–{nearest.stationB} line
                  </div>
                </div>
                <span className={`pill ${statuses[nearest.id] ?? "open"}`}>
                  {(statuses[nearest.id] ?? "OPEN") === "OPEN"
                    ? "OPEN"
                    : (statuses[nearest.id] ?? "OPEN") === "CLOSING_SOON"
                      ? "CLOSING SOON"
                      : "CLOSED"}
                </span>
              </div>
              <div className="small muted" style={{ marginTop: 8 }}>
                Next train: {meta[nearest.id]?.train ?? "—"} · countdown{" "}
                {formatCountdown(meta[nearest.id]?.countdown ?? 0)}
              </div>
              <div style={{ marginTop: 12 }}>
                <Link
                  href={`/gate/${nearest.id}/`}
                  className="btn primary"
                  style={{ display: "inline-flex" }}
                >
                  Open gate details →
                </Link>
              </div>
            </div>
          )}

          <div className="card">
            <div className="gate-title" style={{ marginBottom: 4 }}>
              Crossings near you
            </div>
            {ordered.map((c) => (
              <Link
                key={c.id}
                href={`/gate/${c.id}/`}
                className="list-item"
                style={{ color: "inherit", display: "block" }}
              >
                <div>
                  <div className="gate-title">{c.name}</div>
                  <div className="gate-sub">
                    {c.stationA}–{c.stationB} · {meta[c.id]?.train ?? "—"}
                  </div>
                </div>
                <span className={`pill ${statuses[c.id] ?? "open"}`}>
                  {(statuses[c.id] ?? "OPEN") === "OPEN"
                    ? "OPEN"
                    : (statuses[c.id] ?? "OPEN") === "CLOSING_SOON"
                      ? "CLOSING SOON"
                      : "CLOSED"}
                </span>
              </Link>
            ))}
          </div>

          <div className="footer">
            Demo mode — statuses use a deterministic simulated timetable. Set{" "}
            <code>DATABASE_URL</code> and <code>RAILRADAR_API_KEY</code> for live
            data.
          </div>
        </>
      )}
    </div>
  );
}
