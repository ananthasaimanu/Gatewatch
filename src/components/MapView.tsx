"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

import type { Crossing } from "@/lib/seed";
import type { GateStatus } from "@/lib/prediction";

interface MapViewProps {
  crossings: Crossing[];
  statuses: Record<string, GateStatus>;
  selectedId?: string;
  onSelect?: (id: string) => void;
}

const STATUS_COLORS: Record<GateStatus, string> = {
  OPEN: "#16a34a",
  CLOSING_SOON: "#f59e0b",
  CLOSED: "#dc2626",
};

export default function MapView({
  crossings,
  statuses,
  selectedId,
  onSelect,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const markersRef = useRef<Map<string, import("leaflet").Marker>>(new Map());

  // Initialise the map once. Leaflet is imported dynamically so it never runs
  // during SSR/prerender (it needs `window`).
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let cancelled = false;
    import("leaflet")
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        LRef.current = L;

        const map = L.map(containerRef.current, {
          center: [crossings[0]?.lat ?? 12.7266, crossings[0]?.lon ?? 79.8427],
          zoom: 13,
          scrollWheelZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);

        mapRef.current = map;
        // Ensure correct sizing after mount.
        setTimeout(() => map.invalidateSize(), 100);
      })
      .catch(() => {
        /* leaflet failed to load */
      });

    return () => {
      cancelled = true;
      const map = mapRef.current;
      if (map && LRef.current) {
        map.remove();
      }
      mapRef.current = null;
      LRef.current = null;
      markersRef.current = new Map();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // (Re)draw markers when crossings or statuses change.
  useEffect(() => {
    const map = mapRef.current;
    const L = LRef.current;
    if (!map || !L) return;

    for (const [id, marker] of markersRef.current) {
      map.removeLayer(marker);
      markersRef.current.delete(id);
    }

    for (const c of crossings) {
      const color = STATUS_COLORS[statuses[c.id] ?? "OPEN"];
      const icon = L.divIcon({
        className: "",
        html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      const marker = L.marker([c.lat, c.lon], { icon }).addTo(map);
      marker.on("click", () => onSelect?.(c.id));
      markersRef.current.set(c.id, marker);
    }
  }, [crossings, statuses, onSelect]);

  // Focus the selected marker.
  useEffect(() => {
    if (!selectedId) return;
    const c = crossings.find((x) => x.id === selectedId);
    const marker = markersRef.current.get(selectedId);
    const map = mapRef.current;
    if (c && marker && map) {
      map.setView([c.lat, c.lon], 15);
      marker.openTooltip();
    }
  }, [selectedId, crossings]);

  return <div ref={containerRef} className="map" />;
}
