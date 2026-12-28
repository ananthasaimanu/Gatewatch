"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import MapView from "@/components/MapView";
import { findCrossingById } from "@/lib/crossings";
import { fetchStationBoard } from "@/lib/railradar";
import {
  predictGateStatus,
  REPORT_OVERRIDE_WINDOW_MINUTES,
  type GateStatus,
} from "@/lib/prediction";

function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const STATUS_LABEL: Record<GateStatus, string> = {
  OPEN: "OPEN",
  CLOSING_SOON: "CLOSING SOON",
  CLOSED: "CLOSED",
};

export default function GateClient({ id }: { id: string }) {
  const crossing = findCrossingById(id);
  const [status, setStatus] = useState<GateStatus>("OPEN");
  const [prediction, setPrediction] = useState<ReturnType<
    typeof predictGateStatus
  > | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [report, setReport] = useState<{
    status: GateStatus;
    reportedAt: number;
  } | null>(null);

  // Live status loop.
  useEffect(() => {
    if (!crossing) return;
    let active = true;

    const compute = () => {
      if (!active || !crossing) return;
      const boardA = fetchStationBoard(crossing.stationA);
      const boardB = fetchStationBoard(crossing.stationB);
      const reports =
        report && Date.now() - report.reportedAt < REPORT_OVERRIDE_WINDOW_MINUTES * 60_000
          ? [report]
          : [];
      const p = predictGateStatus(crossing, boardA, boardB, Date.now(), reports);
      if (!active) return;
      setPrediction(p);
      setStatus(p.status);
      const cd =
        p.status === "CLOSED" ? p.nextClearsAt ?? 0 : p.nextClosesAt ?? 0;
      setCountdown(cd - Date.now());
    };

    compute();
    const id2 = setInterval(compute, 15_000);
    return () => {
      active = false;
      clearInterval(id2);
    };
  }, [crossing, report]);

  if (!crossing) {
    return (
      <div className="container">
        <div className="card">
          <div className="gate-title">Crossing not found</div>
          <div style={{ marginTop: 12 }}>
            <Link href="/" className="btn primary">
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const className = status === "OPEN" ? "open" : status === "CLOSING_SOON" ? "closing" : "closed";
  const countdownLabel =
    status === "CLOSED" ? "Reopening in" : status === "CLOSING_SOON" ? "Closing in" : "Next closure in";

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>🚦 GateWatch</h1>
          <div className="sub">Gate details</div>
        </div>
        <Link href="/" className="btn">
          ← Home
        </Link>
      </div>

      <MapView
        crossings={[crossing]}
        statuses={{ [crossing.id]: status }}
        selectedId={crossing.id}
      />

      <div className={`status-banner ${className}`}>
        <div className="status-label">{STATUS_LABEL[status]}</div>
        <div className="status-meta">{countdownLabel}</div>
        <div className="countdown">{formatCountdown(countdown)}</div>
        <div className="status-meta">
          {prediction?.nextTrain
            ? `Train ${prediction.nextTrain.trainNo} · ${prediction.nextTrain.name}`
            : "No trains approaching"}
          {prediction?.confidence === "low" ? " · low confidence" : ""}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="gate-title">{crossing.name}</div>
        <div className="gate-sub" style={{ marginBottom: 12 }}>
          {crossing.stationA}–{crossing.stationB} line · {crossing.kmFromA} km
          from {crossing.stationA}
        </div>

        <div className="muted small" style={{ marginBottom: 12 }}>
          Seen a different status? Help other commuters — report it (demo mode
          keeps the report for this session):
        </div>

        <div className="btn-row">
          <button
            className="btn"
            style={{ borderColor: "#16a34a", color: "#4ade80" }}
            onClick={() => setReport({ status: "OPEN", reportedAt: Date.now() })}
          >
            Report OPEN
          </button>
          <button
            className="btn"
            style={{ borderColor: "#f59e0b", color: "#fbbf24" }}
            onClick={() => setReport({ status: "CLOSING_SOON", reportedAt: Date.now() })}
          >
            Report CLOSING SOON
          </button>
          <button
            className="btn"
            style={{ borderColor: "#dc2626", color: "#f87171" }}
            onClick={() => setReport({ status: "CLOSED", reportedAt: Date.now() })}
          >
            Report CLOSED
          </button>
        </div>

        {report && (
          <div className="small" style={{ marginTop: 12, color: "#fbbf24" }}>
            ✓ Your report of {STATUS_LABEL[report.status]} overrides the
            prediction for the next {REPORT_OVERRIDE_WINDOW_MINUTES} minutes.
          </div>
        )}
      </div>
    </div>
  );
}
