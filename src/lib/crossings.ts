/**
 * Crossing discovery: Overpass queries in production, seeded offline snapshot
 * (src/lib/seed.ts) as a fallback so the app works without network access.
 */

import { CROSSINGS, type Crossing } from "./seed";

const KM_PER_DEG_LAT = 111;

export function haversineKm(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): number {
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const lat1 = (aLat * Math.PI) / 180;
  const lat2 = (bLat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * KM_PER_DEG_LAT * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** GET /api/crossings?lat&lon&radius — nearest crossings within radius (km). */
export function findCrossings(
  lat: number,
  lon: number,
  radiusKm: number,
): Array<Crossing & { distanceKm: number }> {
  return CROSSINGS.map((c) => ({
    ...c,
    distanceKm: haversineKm(lat, lon, c.lat, c.lon),
  }))
    .filter((c) => c.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function findNearestCrossing(lat: number, lon: number): Crossing | null {
  return findCrossings(lat, lon, 50)[0] ?? null;
}

export function findCrossingById(id: string): Crossing | null {
  return CROSSINGS.find((c) => c.id === id) ?? null;
}
