import { expect, test } from "vitest";
import { COACH, Coach, doorAt } from "../src/game/coach";
import { HALL, PLOT } from "../src/game/society";
import { HOME, play, town, WORK } from "./bot";

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647, DT = 1 / 30;
/** How long it takes to get to a door from the middle of the benches, up to 30 seconds. */
function toDoor(load: number, push: boolean, seed: number) { const c = new Coach(load, seeded(seed)); c.me.a = 0.15; c.me.s = 0; for (let t = 0; t < 30; t += DT) { if (c.atDoor) return t; const da = doorAt(c.me.a) - c.me.a, ds = 0.05 - c.me.s, d = Math.hypot(da, ds); if (push && Math.round(t / DT) % 9 === 0) c.push(); c.update(DT, da / d, (ds / d) * (Math.abs(da) > 0.03 ? 0.2 : 1), false, load); } return 30; }
const mean = (load: number, push: boolean) => { let n = 0; for (let i = 1; i <= 20; i++) n += toDoor(load, push, i * 7919) / 20; return n; };

test("pushing gets you to the door in time, and not pushing in a full train does not", () => { const pushed = mean(1, true), stood = mean(1, false), empty = mean(0, true); expect({ pushed, stood, empty, ok: pushed < 7 && stood > pushed + 4 && empty <= pushed + 0.5 }).toMatchObject({ ok: true }); });
test("nobody stands in a wall or on a bench, and people get on and off at every station", () => {
  const c = new Coach(1, seeded(5)); let on = 0, off = 0; for (let i = 0; i < 30 * 90; i++) { const t = i * DT, halted = t % 12 > 7, before = new Set(c.riders); c.update(DT, Math.sin(t), Math.cos(t * 1.7), halted, 1); for (const r of c.riders) if (!before.has(r)) on++; for (const r of before) if (!c.riders.includes(r)) off++; for (const r of [c.me, ...c.riders]) { expect(Math.abs(r.a)).toBeLessThan(COACH.half); if (r.s < COACH.wide - 0.01 && Math.abs(r.a - doorAt(r.a)) > COACH.porch) expect(Math.abs(r.s)).toBeLessThan(COACH.aisle); } expect(c.riders.length).toBeLessThan(60); } expect(on).toBeGreaterThan(14); expect(off).toBeGreaterThan(14);
});
test("whoever does not push goes past the station, gets out at the next one and still finds the way", { timeout: 90000 }, () => { const g = play("normal", false, HOME, WORK, undefined, true); expect(g.mode).toBe("over"); expect(g.carried).toBeGreaterThan(0); });
test("the road in BEST Nagar: Imperial Heights first, then Ankur, then Siddhivinayak with an open door", () => {
  const s = town.society!; expect(PLOT.imperial[1]).toBeLessThan(PLOT.ankur[0]); expect(PLOT.ankur[1]).toBeLessThan(HALL.v0); const walk = (from: [number, number], to: [number, number]) => { let p = s.at(...from); const q = s.at(...to); for (let i = 0; i < 200; i++) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 0.01) return true; p = { ...town.slide(p, { x: p.x + ((q.x - p.x) / d) * Math.min(d, 0.01), z: p.z + ((q.z - p.z) / d) * Math.min(d, 0.01) }, 0.016) }; } return false; };
  expect(walk([HALL.mid, 0.2], [HALL.mid, 0.7])).toBe(true); expect(walk([HALL.v0 + 0.15, 0.3], [HALL.v0 + 0.15, 0.7])).toBe(false); expect(walk([0.74, 0.25], [0.74, 0.7])).toBe(false); expect(s.inHall(s.at(HALL.mid, 0.7))).toBe(true); expect(s.inHall(s.at(HALL.mid, 0.3))).toBe(false);
});
