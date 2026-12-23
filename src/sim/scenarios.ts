import type { City } from "./city";
import type { Closures } from "./simulation";

/** Same projection as scripts/build-city.mjs. */
export const place = (lon: number, lat: number): [number, number] => [(lon - 72.89) * Math.cos((19.1 * Math.PI) / 180) * 1113.2, (19.1 - lat) * 1113.2];

const floods: [string, number, number, number][] = [
  ["Hindmata", 72.8425, 19.0065, 6], ["King's Circle", 72.8575, 19.03, 5], ["Sion", 72.8645, 19.043, 6], ["Kurla", 72.88, 19.0685, 6],
  ["Milan Subway", 72.8425, 19.0885, 4.5], ["Andheri Subway", 72.8465, 19.123, 4.5], ["Malad Subway", 72.849, 19.19, 4.5], ["Chembur", 72.897, 19.0585, 4.5],
];

export type Scenario = { id: string; name: string; note: string; make: (city: City) => Closures };
export const SCENARIOS: Scenario[] = [
  { id: "cloudburst", name: "July cloudburst", note: "Eight low-lying places go under water, from Hindmata to Malad Subway.", make: () => ({ incidents: [], stations: [], lines: [], roads: [], floods: floods.map(([, lon, lat, r], i) => { const [x, z] = place(lon, lat); return { id: i + 1, x, z, r }; }) }) },
  { id: "western", name: "Western line stops", note: "No trains between Churchgate and Mira Road.", make: (c) => ({ incidents: [], stations: [], lines: [c.lines.findIndex((l) => l.id === "western")], roads: [], floods: [] }) },
  { id: "dadar", name: "Dadar station shut", note: "Trains pass the busiest interchange without stopping.", make: (c) => ({ incidents: [], stations: [c.stations.findIndex((s) => s.name === "Dadar")], lines: [], roads: [], floods: [] }) },
  { id: "sea-link", name: "Sea Link shut", note: "Bandra to Worli traffic goes back through Mahim.", make: (c) => ({ incidents: [], stations: [], lines: [], floods: [], roads: c.roads.flatMap((r, i) => (r[5] >= 0 && c.roadNames[r[5]] === "Bandra-Worli Sea Link" ? [i] : [])) }) },
];
