import { expect, test } from "vitest";
import { outOf } from "../src/game/solid";
import { Town } from "../src/game/town";
import { Traffic } from "../src/game/traffic";
import { Walkers } from "../src/game/walkers";
import { blocks, city } from "./bot";

const town = new Town(city, blocks), rails = (x: number, z: number) => { let d = Infinity; for (const l of city.lines) if (l.kind === "local") for (let i = 0; i + 3 < l.path.length; i += 2) { const [a, b, c, e] = l.path.slice(i, i + 4), dx = c - a, dz = e - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t)); } return d; };
const PLACES = ["Goregaon", "Andheri", "Dadar", "Malad", "Kurla", "Virar"].map((h) => town.stops.find((s) => s.hub === h)!);

test("no road lies on the railway: it is crossed on bridges only", () => {
  const n = city.roadNodes; let on = 0;
  city.roads.forEach(([a, b], r) => { const ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, long = Math.hypot(dx, dz); if (!town.bridges.raised.includes(r)) return; for (let d = 0; d <= long; d += 0.1) if (rails(ax + (dx * d) / long, az + (dz * d) / long) < 0.17 && town.bridges.rise(r, d) < 0.2) on++; });
  expect(on).toBe(0);
  // Slopes have no steps in them.
  for (const r of town.bridges.raised) { const [a, b] = city.roads[r], long = Math.hypot(n[a * 2] - n[b * 2], n[a * 2 + 1] - n[b * 2 + 1]); expect(town.bridges.rise(r, 0)).toBeCloseTo(town.bridges.node(a), 6); expect(town.bridges.rise(r, long)).toBeCloseTo(town.bridges.node(b), 6); for (let d = 0.02; d < long; d += 0.02) expect(Math.abs(town.bridges.rise(r, d) - town.bridges.rise(r, d - 0.02))).toBeLessThan(0.0075); }
});

test("traffic keeps its lane, its distance and stays off the tracks", () => {
  let hits = 0, frames = 0, off = 0, jumps = 0, moving = 0, red = 0;
  for (const p of PLACES) {
    const me = { x: p.x + 0.8, z: p.z }, t = new Traffic(town, 60), was = new Map<number, [number, number]>();
    for (let i = 0; i < 1800; i++) {
      t.update(1 / 30, me, { me: null, flow: null, blocks: [], closed: null, crossing: [] });
      for (const v of t.cars) {
        const old = was.get(v.id); if (old && Math.hypot(v.x - old[0], v.z - old[1]) > 0.045) jumps++; was.set(v.id, [v.x, v.z]); if (i < 300 || i % 10) continue; frames++; if (v.speed > 0.03) moving++;
        if (rails(v.x, v.z) < 0.17 && v.y < 0.2) off++;
        for (const o of t.cars) if (o.id > v.id && Math.abs(o.x - v.x) < 0.3 && Math.abs(o.z - v.z) < 0.3 && Math.abs(o.y - v.y) < 0.1) for (const c of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]]) { const u = c[0] * v.long * 0.92, w = c[1] * v.wide * 0.8, a = Math.cos(v.angle), k = Math.sin(v.angle); if (outOf({ x: v.x + u * a - w * k, z: v.z + u * k + w * a }, o, -0.004)) { hits++; break; } }
      }
      for (const v of t.cars) if (v.turn && v.turn.at === 0 && t.light(v.turn.to, v.road) === 0) red++;
    }
  }
  console.info({ frames, hits, moving: moving / frames, jumps, off, red });
  expect(off).toBe(0); expect(jumps).toBe(0); expect(red).toBe(0); expect(hits / frames).toBeLessThan(0.01); expect(moving / frames).toBeGreaterThan(0.45);
});

test("people on the footpath do not walk through one another or in front of vehicles", () => {
  const why: Record<string, number> = {}; let near = 0, frames = 0, under = 0, jumps = 0, onRoad = 0;
  for (const p of PLACES) {
    const me = { x: p.x + 0.8, z: p.z }, t = new Traffic(town, 60), w = new Walkers(town, 110), was = new Map<number, [number, number]>();
    for (let i = 0; i < 1800; i++) {
      t.update(1 / 30, me, { me: null, flow: null, blocks: [], closed: null, crossing: w.all.filter((x) => x.crossing) }); w.update(1 / 30, me, t.cars, null, [], i === 0);
      for (const a of w.all) {
        const old = was.get(a.id); if (old && Math.hypot(a.x - old[0], a.z - old[1]) > 0.012) jumps++; was.set(a.id, [a.x, a.z]); if (i % 15) continue; frames++;
        if (!a.crossing && town.nearestRoad(a.x, a.z).d < town.half(a.path.road) - 0.005 && town.nearestRoad(a.x, a.z).road === a.path.road) onRoad++;
        if (w.all.some((o) => o.id > a.id && Math.hypot(o.x - a.x, o.z - a.z) < 0.012 && Math.abs(o.y - a.y) < 0.05)) near++;
        const hit = t.cars.find((v) => Math.abs(v.y - a.y) < 0.05 && outOf({ x: a.x, z: a.z }, v, -0.003)); if (hit) { under++; const k = `${a.crossing ? "crossing" : "path"} ${hit.turn ? "turning" : "straight"} ${hit.speed > 0.02 ? "moving" : "still"} ${a.now > 0.01 ? "walks" : "stands"}`; why[k] = (why[k] ?? 0) + 1; }
      }
    }
  }
  console.info({ frames, near, under, jumps, onRoad, why });
  expect(jumps).toBe(0); expect(onRoad).toBe(0); expect(near / frames).toBeLessThan(0.01); expect(under / frames).toBeLessThan(0.002);
});
