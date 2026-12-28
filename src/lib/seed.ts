/**
 * Seed data: IR station codes + an offline OSM-style snapshot of level
 * crossings around Maraimalai Nagar (Tamil Nadu) on the MSB–CGL demo line.
 */

export interface Station {
  code: string;
  name: string;
  lat: number;
  lon: number;
  line: string;
}

export interface Crossing {
  id: string;
  name: string;
  lat: number;
  lon: number;
  stationA: string;
  stationB: string;
  kmFromA: number;
  kmFromB: number;
  minutesFromA: number;
  minutesFromB: number;
}

export const STATIONS: Station[] = [
  { code: "MSB", name: "Minjur South", lat: 12.715, lon: 79.872, line: "MSB–CGL" },
  { code: "MGN", name: "Maraimalai Nagar", lat: 12.7266, lon: 79.8427, line: "MSB–CGL" },
  { code: "CGL", name: "Chengalpattu", lat: 12.6774, lon: 79.851, line: "MSB–CGL" },
];

// Demo crossings around Maraimalai Nagar, flanked by MGN (A) and CGL (B).
export const CROSSINGS: Crossing[] = [
  {
    id: "mgn-nkt-road",
    name: "Maraimalai Nagar – NK Tower Road Gate",
    lat: 12.7266,
    lon: 79.8427,
    stationA: "MGN",
    stationB: "CGL",
    kmFromA: 0.4,
    kmFromB: 12.6,
    minutesFromA: 1,
    minutesFromB: 16,
  },
  {
    id: "mgn-canal",
    name: "Maraimalai Nagar Canal Bridge Gate",
    lat: 12.7312,
    lon: 79.8398,
    stationA: "MGN",
    stationB: "CGL",
    kmFromA: 1.0,
    kmFromB: 12.0,
    minutesFromA: 2,
    minutesFromB: 15,
  },
  {
    id: "mgn-bypass",
    name: "Maraimalai Nagar Bypass Gate",
    lat: 12.7228,
    lon: 79.8471,
    stationA: "MGN",
    stationB: "CGL",
    kmFromA: 1.8,
    kmFromB: 11.2,
    minutesFromA: 3,
    minutesFromB: 14,
  },
  {
    id: "mgn-rail-works",
    name: "Maraimalai Nagar Rail Works Gate",
    lat: 12.7194,
    lon: 79.8352,
    stationA: "MGN",
    stationB: "CGL",
    kmFromA: 2.6,
    kmFromB: 10.4,
    minutesFromA: 4,
    minutesFromB: 13,
  },
];
