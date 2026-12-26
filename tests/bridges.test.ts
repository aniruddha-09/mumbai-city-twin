import { expect, test } from "vitest";
import { SPECS } from "../src/data/garage";
import { Journey, type View } from "../src/game/journey";
import { Roam } from "../src/game/roam";
import { SIZES } from "../src/game/solid";
import { lanes, Traffic } from "../src/game/traffic";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, n = city.roadNodes;
const over = town.bridges.crossings.map((c) => { const [a, b] = city.roads[c.road], x = n[a * 2], z = n[a * 2 + 1], long = Math.hypot(n[b * 2] - x, n[b * 2 + 1] - z), ux = (n[b * 2] - x) / long, uz = (n[b * 2 + 1] - z) / long; return { ...c, ux, uz, long, half: town.half(c.road), at2: (d: number, s: number) => ({ x: x + ux * d - uz * s, z: z + uz * d + ux * s }) }; });
const drive = (from: { x: number; z: number }, height: number, heading: number, dt: number) => { const j = new Roam(town, lines, {}, () => 0.4); j.update(0.05, { x: 0, y: 0, run: false, look: 0 }, view); const g = j.garage.find((k) => k.kind === "super")!; Object.assign(g, from, { heading }); Object.assign(j, from, { height }); (j as unknown as { mount(k: typeof g): void }).mount(g); Object.assign(j, { height, speed: SPECS.super.fast }); return { j, go: (s: number) => { for (let t = 0; t < s; t += dt) j.update(dt, { x: 0, y: 1, run: true, look: 0 }, view); return j; } }; };

test("nobody drives off a bridge through its wall, not even at full speed on a slow phone", () => {
  let tried = 0; for (const c of over) for (const side of [1, -1]) for (const turn of [0.35, 0.9, Math.PI / 2]) {
    if (tried > 240) break; const y = town.bridges.rise(c.road, c.at); if (y < 0.2 || c.long < 0.4) continue; tried++; const { j, go } = drive(c.at2(c.at, 0), y, Math.atan2(c.uz, c.ux) + side * turn, 0.1);
    for (let i = 0; i < 10; i++) { go(0.1); if (j.height < 0.05) break; const d = Math.min(...town.roadsNear(j.x, j.z, 0.6).filter((r) => town.high.has(r)).map((r) => { const [a, b] = city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, t = Math.max(0, Math.min(1, ((j.x - ax) * dx + (j.z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(j.x - ax - dx * t, j.z - az - dz * t) - town.half(r) - 0.09; })); expect(d, `${c.road} ${side} ${turn}`).toBeLessThan(0.001); }
  } expect(tried).toBeGreaterThan(60);
});
test("nobody drives through a bridge from the ground", () => {
  let tried = 0, through = 0; for (const c of over) for (const side of [1, -1]) for (let d = c.at - 1.5; d <= c.at + 1.5; d += 0.25) {
    if (d < 0.1 || d > c.long - 0.1 || town.bridges.rise(c.road, d) < 0.03) continue; const from = c.at2(d, side * (c.half + 0.45)); if (town.byRails(from.x, from.z, 0.5) || town.roadsNear(from.x, from.z, 0.6).some((r) => r !== c.road && town.crossing(from.x, from.z, c.road, 0.35))) continue; if (town.clear({ ...from }, 0.034)) continue;
    const mid = c.at2(d, 0), { j, go } = drive(from, 0, Math.atan2(mid.z - from.z, mid.x - from.x), 0.1); tried++; go(0.6); const s = (-(j.x - mid.x) * c.uz + (j.z - mid.z) * c.ux) * side; if (s < c.half + 0.08 && j.height < 0.02) through++;
  } expect(tried).toBeGreaterThan(30); expect(through).toBe(0);
});
test("traffic passes beside the pillars of the metro, never through them", () => {
  const piers = town.piers; expect(piers.length).toBeGreaterThan(40); for (const p of piers) if (p.road >= 0) { const l = lanes(town.half(p.road), city.roads[p.road][3], town.middle(p.road)); expect(l[0]).toBeGreaterThan(0.05); }
  const on = piers.filter((p) => p.road >= 0); for (let i = 0; i < 6 && i < on.length; i++) { const me = on[Math.floor((i * on.length) / 6)], t = new Traffic(town, 60), around = { me: null, flow: null, blocks: [], closed: null, crossing: [] }; for (let s = 0; s < 400; s++) { t.update(0.08, me, around); if (s > 20) for (const v of t.cars) if (!v.turn && v.y < 0.05) for (const p of piers) if (Math.abs(p.x - v.x) < 0.2 && Math.abs(p.z - v.z) < 0.2) { const c = Math.cos(v.angle), k = Math.sin(v.angle), dx = p.x - v.x, dz = p.z - v.z; expect(Math.abs(dx * c + dz * k) < SIZES[v.kind][0] + 0.02 && Math.abs(dx * k - dz * c) < SIZES[v.kind][1] + 0.02, `${v.kind} road ${v.road}`).toBe(false); } } }
});
void Journey;
