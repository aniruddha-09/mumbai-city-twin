import { expect, test } from "vitest";
import { TOUR } from "../src/data/bungalow";
import { GARAGE, type Kind } from "../src/data/garage";
import { TALES } from "../src/data/my-life";
import { MEMES } from "../src/data/memes";
import { GATE, HOUSE, STAIRS } from "../src/game/house";
import { Journey, turn, type View } from "../src/game/journey";
import { Roam } from "../src/game/roam";
import { Story } from "../src/game/story";
import { city, HOME, town, WORK } from "./bot";

const v = town.villa!, lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] };
const still = { x: 0, y: 0, run: false, look: 0 };
/** Follows the dots on foot or at the wheel. */
function follow(j: Journey, until: () => boolean, seconds: number, dt = 0.05, run = false) {
  let slow = 0, back = 0, side = 1;
  for (let t = 0; t < seconds; t += dt) {
    if (until()) return t; if (j.mode === "drive" && j.pace < 0.12) j.press("road", view); const p = j.path, near = j.mode === "drive" || j.mode === "scooty" ? 0.2 : 0.02; let i = 2; while (i < p.length - 2 && Math.hypot(p[i] - j.x, p[i + 1] - j.z) < near) i += 2; if (p.length < 4) { j.update(dt, still, view); continue; } const to = Math.atan2(p[i + 1] - j.z, p[i] - j.x);
    // Goes back a little when it is stuck, as anybody would.
    slow = j.mode === "drive" && j.pace < 0.12 ? slow + dt : 0; if (slow > 1.5) { slow = 0; back = 1.4; side = -side; } if ((back -= dt) > 0) { j.update(dt, { ...still, y: -1, x: side * 0.8 }, view); continue; }
    if (j.mode === "drive" || j.mode === "scooty") { const off = turn(to - j.heading), left = Math.hypot(p[i] - j.x, p[i + 1] - j.z), bend = i < p.length - 2 ? Math.abs(turn(Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]) - to)) : 0; j.update(dt, { x: Math.max(-1, Math.min(1, off * 2)), y: Math.abs(off) > 0.6 || (bend > 0.6 && left < 1) || j.far() < 0.8 ? 0.35 : 1, run: false, look: 0 }, view); }
    else { const off = turn(to - j.yaw); j.update(dt, { x: Math.sin(off), y: Math.cos(off), run, look: 0 }, view); }
  } return Infinity;
}
const put = (j: Journey, a: number, b: number) => Object.assign(j, v.at(a, b));

test("the bungalow stands next to the society, off every road and off the tracks", () => {
  const s = town.society!; expect(Math.hypot(v.from.x - s.from.x, v.from.z - s.from.z)).toBeLessThan(3);
  for (const b of v.blocks) { const k = town.nearestRoad(b.x, b.z); expect(k.d).toBeGreaterThan(town.half(k.road)); } const n = city.roadNodes;
  for (const [a, b] of city.roads) for (let i = 0; i <= 20; i++) expect(v.onPlot({ x: n[a * 2] + (n[b * 2] - n[a * 2]) * i / 20, z: n[a * 2 + 1] + (n[b * 2 + 1] - n[a * 2 + 1]) * i / 20 }, -0.02)).toBe(false);
});
test("one can walk in, go up the stairs and come down, but never through a wall", () => {
  const j = new Roam(town, lines), walk = (a: number, b: number, s = 8) => { const to = v.at(a, b); for (let t = 0; t < s && Math.hypot(to.x - j.x, to.z - j.z) > 0.02; t += 0.05) { const off = turn(Math.atan2(to.z - j.z, to.x - j.x) - j.yaw); j.update(0.05, { x: Math.sin(off), y: Math.cos(off), run: false, look: 0 }, view); } return Math.hypot(to.x - j.x, to.z - j.z) < 0.04; };
  expect(walk(GATE.v, 0.36)).toBe(true); expect(walk(HOUSE.door, 0.45)).toBe(true); expect(walk(HOUSE.door, 0.72)).toBe(true); expect(j.atHome).toBe(true); expect(j.storey).toBe(0); expect(walk(0.33, 0.78)).toBe(true); expect(walk(0.39, 1.06)).toBe(true); expect(walk(STAIRS.low + 0.02, 1.15)).toBe(true); expect(walk(0.0, 1.15)).toBe(true);
  expect(j.storey).toBe(1); expect(j.height).toBeGreaterThan(0.14); expect(walk(-0.02, 1.05)).toBe(true); expect(walk(HOUSE.door, 0.68)).toBe(true); expect(walk(HOUSE.door, 0.55)).toBe(true); expect(j.storey).toBe(1); // on the balcony
  expect(walk(HOUSE.door, 0.45, 3)).toBe(false); expect(v.local(j).u).toBeGreaterThan(0.5); // not over the rail
  expect(walk(HOUSE.door, 0.68)).toBe(true); expect(walk(-0.02, 1.05)).toBe(true); expect(walk(0, 1.15)).toBe(true); expect(walk(0.39, 1.15)).toBe(true); expect(j.storey).toBe(0); expect(j.height).toBeLessThan(0.02);
  put(j, 0.6, 0.55); walk(0.6, 0.8, 3); expect(v.local(j).u).toBeLessThan(HOUSE.u0); // not through the front wall
});
test("the guards salute, and the dogs are petted at their door", () => {
  const j = new Roam(town, lines), h = j.household!; put(j, GATE.v, 0.3); for (let i = 0; i < 40; i++) j.update(0.05, still, view); expect(h.guards.some((g) => g.arms)).toBe(true); const d = h.dogs[0], at = { x: d.x, z: d.z }; Object.assign(j, { x: d.x, z: d.z }); j.update(0.05, still, view); expect(j.press("pat", view)).toBe(true); for (let i = 0; i < 60; i++) j.update(0.05, still, view); expect(j.meme).toBeNull(); expect({ x: d.x, z: d.z }).toEqual(at);
});
test.each(GARAGE.map((k) => [k]))("the %s takes one everywhere", { timeout: 60000 }, (kind: Kind) => {
  const j = new Roam(town, lines), mount = () => { const g = j.garage.find((x) => x.kind === kind)!; j.x = g.x + Math.cos(g.heading) * 0.11; j.z = g.z + Math.sin(g.heading) * 0.11; expect(j.options(view)[0]?.id).toBe("mount"); expect(j.press("mount", view)).toBe(true); expect(j.mode).toBe("drive"); };
  for (const t of [...TOUR.map((p) => p.name), "beach", "park", "gym"]) { mount(); j.goTo(t); expect(follow(j, () => j.visited.has(t), 400), t).toBeLessThan(400); if (j.mode === "drive") { for (let i = 0; i < 60; i++) j.update(0.05, { ...still, y: -0.05 }, view); j.press("park", view); } } expect(town.nearestRoad(j.x, j.z).d).toBeLessThan(3);
});
test("a vehicle can be brought to any mission, and takes the place of the scooty", () => {
  const j = new Journey(town, lines, HOME, WORK, "normal"); j.bring("suv"); j.update(0.05, still, view); expect(j.options(view)[0]?.id).toBe("mount"); j.press("mount", view); expect(follow(j, () => j.mode === "over", 500)).toBeLessThan(500); expect(j.late).toBe(false);
  const back = TALES.find((t) => t.stages[0].scooty)!, s = new Story(town, lines, back); s.bring("dirt"); expect(s.scooters[0].kind).toBe("dirt"); expect(s.garage.some((g) => g.kind === "dirt")).toBe(false);
});
test("there is a meme for everything, with short words", () => { for (const mood of ["bump", "fast", "offroad", "drive", "train", "missed", "stuck", "crowd", "hit", "tired", "idle", "food", "win", "lose", "fight", "fail"]) expect(MEMES.some((m) => m.mood === mood), mood).toBe(true); for (const m of MEMES) { expect(Math.max(m.top.length, m.bottom.length)).toBeLessThan(28); expect(m.line.en).toBe(""); expect(`${m.top} ${m.bottom}`).not.toMatch(/20\d\d/); } });
