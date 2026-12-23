import { randomFrom, type City } from "./city";

export const HOUR = 3600;
export type People = {
  count: number; home: Int16Array; work: Int16Array; drives: Uint8Array;
  /** Seconds after midnight when the person leaves home, and when they start back. */
  leave: Float64Array; back: Float64Array;
};

/** Zones a person can live or work in, and how their day looks. The same seed always gives the same people. */
export function makePeople(city: City, count: number, seed = 11): People {
  const random = randomFrom(seed), zones = city.zones, Z = zones.length;
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const pick = (sums: Float64Array) => { const v = random() * sums[sums.length - 1]; let lo = 0, hi = sums.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sums[m] > v) hi = m; else lo = m + 1; } return lo; };
  const x = zones.map((z) => city.roadNodes[z[0] * 2]), y = zones.map((z) => city.roadNodes[z[0] * 2 + 1]);
  const apart = (a: number, b: number) => Math.hypot(x[a] - x[b], y[a] - y[b]);
  const running = (weight: (z: number) => number) => { const out = new Float64Array(Z); let sum = 0; for (let z = 0; z < Z; z++) out[z] = sum += weight(z); return out; };
  const homes = running((z) => zones[z][2]);
  // Jobs pull people from far away. Shops, schools and visits are mostly nearby.
  const jobs = zones.map((_, h) => running((z) => (z === h ? 0 : zones[z][3] * Math.exp(-apart(h, z) / 110))));
  const errands = zones.map((_, h) => running((z) => (z === h ? 0 : zones[z][2] * Math.exp(-apart(h, z) / 35))));

  const p: People = { count, home: new Int16Array(count), work: new Int16Array(count), drives: new Uint8Array(count), leave: new Float64Array(count), back: new Float64Array(count) };
  for (let i = 0; i < count; i++) {
    const home = pick(homes), worker = random() < 0.78, work = pick((worker ? jobs : errands)[home]);
    p.home[i] = home; p.work[i] = work; p.drives[i] = random() < 0.17 ? 1 : 0;
    const travel = (apart(home, work) / 10 / 20) * HOUR;
    if (worker) {
      p.leave[i] = Math.max(4.2 * HOUR, 9.6 * HOUR + normal() * 0.85 * HOUR - travel);
      p.back[i] = Math.max(p.leave[i] + 5 * HOUR, Math.min(25 * HOUR, 18.5 * HOUR + normal() * 1.15 * HOUR));
    } else {
      p.leave[i] = (9 + random() * 9) * HOUR;
      p.back[i] = p.leave[i] + travel + (1 + random() * 2.5) * HOUR;
    }
  }
  return p;
}
