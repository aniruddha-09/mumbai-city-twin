import type { City } from "../sim/city";
import type { Point } from "./town";

/** How high a road is where it crosses the railway, how long its slope is, and how far from the tracks it is still high. */
export const DECK = { height: 0.27, slope: 1.3, flat: 0.42 };
/** Where a road crosses the railway. */
export type Crossing = Point & { road: number; at: number; flat: number };

const soft = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Roads go over the railway on bridges. The slopes run on along every road that leads there. */
export class Bridges {
  readonly crossings: Crossing[] = []; /** How far each junction is from the high part of a bridge. */ private readonly away: Float64Array; private readonly own = new Map<number, Crossing[]>(); private readonly long: number[];
  /** Every road with a slope or a bridge on it. */ readonly raised: number[] = [];

  constructor(private readonly city: City) {
    const n = city.roadNodes; this.away = new Float64Array(n.length / 2).fill(Infinity); this.long = city.roads.map(([a, b]) => Math.hypot(n[a * 2] - n[b * 2], n[a * 2 + 1] - n[b * 2 + 1]));
    const rails = new Map<string, number[][]>(), cell = (v: number) => Math.floor(v / 8);
    for (const l of city.lines) if (l.kind === "local") for (let i = 0; i + 3 < l.path.length; i += 2) { const s = l.path.slice(i, i + 4); for (let x = cell(Math.min(s[0], s[2])); x <= cell(Math.max(s[0], s[2])); x++) for (let z = cell(Math.min(s[1], s[3])); z <= cell(Math.max(s[1], s[3])); z++) { const k = `${x},${z}`, a = rails.get(k); if (a) a.push(s); else rails.set(k, [s]); } }
    city.roads.forEach(([a, b], road) => {
      const ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, near = new Set<number[]>();
      for (let x = cell(Math.min(ax, ax + dx)); x <= cell(Math.max(ax, ax + dx)); x++) for (let z = cell(Math.min(az, az + dz)); z <= cell(Math.max(az, az + dz)); z++) for (const s of rails.get(`${x},${z}`) ?? []) near.add(s);
      for (const s of near) {
        const ex = s[2] - s[0], ez = s[3] - s[1], q = dx * ez - dz * ex; if (!q) continue; const u = ((s[0] - ax) * ez - (s[1] - az) * ex) / q, v = ((s[0] - ax) * dz - (s[1] - az) * dx) / q; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        const c = { road, at: u * this.long[road], x: ax + dx * u, z: az + dz * u, flat: Math.min(1.4, DECK.flat / (Math.abs(q) / this.long[road] / Math.hypot(ex, ez))) };
        this.crossings.push(c); this.own.set(road, [...(this.own.get(road) ?? []), c]);
      }
    });
    const out: [number, number][][] = Array.from(this.away, () => []); city.roads.forEach(([a, b], r) => { out[a].push([b, r]); out[b].push([a, r]); });
    const todo: number[] = [], reach = (node: number, d: number) => { if (d < DECK.slope && d < this.away[node]) { this.away[node] = d; todo.push(node); } };
    for (const c of this.crossings) { const [a, b] = city.roads[c.road]; reach(a, Math.max(0, c.at - c.flat)); reach(b, Math.max(0, this.long[c.road] - c.at - c.flat)); }
    while (todo.length) { const k = todo.pop()!; for (const [to, r] of out[k]) reach(to, this.away[k] + this.long[r]); }
    city.roads.forEach(([a, b], r) => { if (this.own.has(r) || this.away[a] < DECK.slope || this.away[b] < DECK.slope) this.raised.push(r); });
  }
  /** The height of a road, some way along it. */
  rise(road: number, at: number): number {
    const [a, b] = this.city.roads[road]; let d = Math.min(this.away[a] + at, this.away[b] + this.long[road] - at);
    for (const c of this.own.get(road) ?? []) d = Math.min(d, Math.max(0, Math.abs(at - c.at) - c.flat));
    return d >= DECK.slope ? 0 : DECK.height * soft(1 - d / DECK.slope);
  }
  node(i: number) { return this.away[i] >= DECK.slope ? 0 : DECK.height * soft(1 - this.away[i] / DECK.slope); }
}
