import type { City } from "./city";
import type { Closures } from "./simulation";

/** Same projection as scripts/build-city.mjs. */
export const place = (lon: number, lat: number): [number, number] => [(lon - 72.89) * Math.cos((19.1 * Math.PI) / 180) * 1113.2, (19.1 - lat) * 1113.2];

const floods: [string, number, number, number][] = [
  ["Hindmata", 72.8425, 19.0065, 6], ["King's Circle", 72.8575, 19.03, 5], ["Sion", 72.8645, 19.043, 6], ["Kurla", 72.88, 19.0685, 6],
  ["Milan Subway", 72.8425, 19.0885, 4.5], ["Andheri Subway", 72.8465, 19.123, 4.5], ["Malad Subway", 72.849, 19.19, 4.5], ["Chembur", 72.897, 19.0585, 4.5],
];

/** The places that go under water in a big rain. */
export const LOW = () => floods.map(([, lon, lat, r], i) => { const [x, z] = place(lon, lat); return { id: i + 1, x, z, r }; });

/** A road close to a place, for things that happen on a street. */
function street(city: City, lon: number, lat: number, big = false) {
  const [x, z] = place(lon, lat), n = city.roadNodes; let road = 0, best = Infinity, at = [x, z];
  city.roads.forEach(([a, b, , lanes], i) => { if (big && lanes < 4) return; const mx = (n[a * 2] + n[b * 2]) / 2, mz = (n[a * 2 + 1] + n[b * 2 + 1]) / 2, d = Math.hypot(mx - x, mz - z); if (d < best) { best = d; road = i; at = [mx, mz]; } });
  return { road, x: at[0], z: at[1] };
}

export type Scenario = { id: string; name: string; note: string; make: (city: City) => Closures };
export const SCENARIOS: Scenario[] = [
  { id: "cloudburst", name: "July cloudburst", note: "Eight low-lying places go under water, from Hindmata to Malad Subway.", make: () => ({ incidents: [], stations: [], lines: [], roads: [], floods: LOW() }) },
  { id: "western", name: "Western line stops", note: "No trains between Churchgate and Virar.", make: (c) => ({ incidents: [], stations: [], lines: [c.lines.findIndex((l) => l.id === "western")], roads: [], floods: [] }) },
  { id: "dadar", name: "Dadar station shut", note: "Trains pass the busiest interchange without stopping.", make: (c) => ({ incidents: [], stations: [c.stations.findIndex((s) => s.name === "Dadar")], lines: [], roads: [], floods: [] }) },
  { id: "bad-day", name: "Trouble in Goregaon", note: "A fight, a fire and an accident at the same time.", make: (c) => ({ stations: [], lines: [], floods: [], roads: [], incidents: [
    { id: 1, kind: "fight", name: "Goregaon West", ...street(c, 72.846, 19.1645) }, { id: 2, kind: "fire", name: "Oshiwara", ...street(c, 72.839, 19.1535) }, { id: 3, kind: "accident", name: "Goregaon East", ...street(c, 72.8565, 19.163, true) }] }) },
  { id: "sea-link", name: "Sea Link shut", note: "Bandra to Worli traffic goes back through Mahim.", make: (c) => ({ incidents: [], stations: [], lines: [], floods: [], roads: c.roads.flatMap((r, i) => (r[5] >= 0 && c.roadNames[r[5]] === "Bandra-Worli Sea Link" ? [i] : [])) }) },
];
