import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { PHOTOS } from "../src/data/newyear";
import type { View } from "../src/game/journey";
import { clock, NewYear, start, TREE, yearOf } from "../src/game/newyear";
import { Roam } from "../src/game/roam";
import { read, Together, type Message } from "../src/game/together";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, still = { x: 0, y: 0, run: false, look: 0 };
/** Two friends with one clock, some seconds before midnight. */
function pair(before: number) {
  const time = { now: start(2027) - before * 1000 }, post: [string, string][] = [], all = new Map<string, Together>(), games = ["Ani", "Riya"].map((name, i) => { const g = new Roam(town, lines, {}, () => 0.4); (g as { eve: NewYear }).eve = new NewYear(g, () => time.now); const t = new Together(g, { id: name, name, colour: i, woman: i > 0 }, (m: Message) => post.push([name, JSON.stringify(m)])); g.together = t; all.set(name, t); return g; });
  const heard = new Set<string>(), run = (s: number) => { for (let t = 0; t < s; t += 0.05) { time.now += 50; for (const g of games) { g.update(0.05, still, view); for (const n of g.noises.splice(0)) heard.add(n); } while (post.length) { const [from, text] = post.shift()!; for (const [id, x] of all) if (id !== from) x.receive(from, text); } } }; run(0.5); return { games, run, time, heard };
}
test("midnight is midnight in India, and every photo is there", () => {
  expect(new Date(start(2027)).toISOString()).toBe("2026-12-31T18:30:00.000Z"); expect(yearOf(start(2027) - 1000)).toBe(2027); expect(yearOf(start(2027) + 3600e3)).toBe(2027); expect(yearOf(start(2027) + 30 * 86400e3)).toBe(2028);
  expect([clock(3725), clock(61), clock(9.2), clock(-3)]).toEqual(["1:02:05", "1:01", "10", "0"]); for (const p of PHOTOS) expect(existsSync(`public/newyear/${p.file}`)).toBe(true);
});
test("on the 31st both stand at the tree, and the photos open just after midnight", () => {
  const { games: [a, b], run, heard } = pair(60); expect(a.eve.night).toBe(true); expect(a.hour).toBe(22.5); expect(a.eve.go()).toBe(true); expect(b.eve.go()).toBe(true); run(20); expect(a.eve.on).toBe(false); run(12); expect(a.eve.on && b.eve.on).toBe(true); expect(a.camera()).not.toBeNull(); expect(a.options(view)).toEqual([null, null]);
  const gap = Math.hypot(a.x - b.x, a.z - b.z); expect(gap).toBeGreaterThan(0.03); expect(gap).toBeLessThan(0.08); expect(a.eve.names).toEqual(["Ani", "Riya"]); expect(b.eve.names).toEqual(["Ani", "Riya"]); expect(a.hud(view).task).toMatch(/^New Year in \d+$/);
  run(20); expect(heard.has("tick")).toBe(true); expect(a.eve.album).toBe(0); run(12.5); expect(a.eve.left).toBeLessThan(-3); expect([a.eve.album, b.eve.album]).toEqual([1, 1]); expect(heard.has("auld")).toBe(true); expect(a.eve.rockets).toBe(true); expect(a.hud(view).task).toBe("Happy New Year!"); run(20); expect(a.eve.on).toBe(false); expect(a.mode).toBe("walk"); expect(a.arms).toBeNull(); expect(a.eve.album).toBe(1);
});
test("midnight can be tried on another day, for everybody, and never spoils the real one", () => {
  const { games: [a, b], run, time } = pair(4 * 86400); expect(a.eve.night).toBe(false); expect(a.eve.tree).toBe(true); expect(a.eve.rehearse()).toBe(true); run(1); expect(b.eve.trying).toBe(true); expect(b.eve.on).toBe(false); expect(b.eve.go()).toBe(true); run(1); expect(b.eve.on).toBe(true); expect(Math.abs(a.eve.left - b.eve.left)).toBeLessThan(0.2); run(30); expect([a.eve.album, b.eve.album]).toEqual([1, 1]); run(75); expect(a.eve.trying).toBe(false); expect(a.eve.night).toBe(false);
  time.now = start(2027) - 300e3; expect(a.eve.canTry).toBe(false); expect(a.eve.begin(20)).toBe(false); expect(read('{"t":"eve","n":9999}')).toBeNull(); expect(read('{"t":"eve","n":25}')).toEqual({ t: "eve", n: 25 });
});
test("the tree is solid, and gone in summer", () => {
  const { games: [a], run, time } = pair(86400), l = a.eve.beach; Object.assign(a, l.at(TREE.v + 0.02, TREE.u)); run(0.2); const p = l.local(a); expect(Math.hypot(p.v - TREE.v, p.u - TREE.u)).toBeGreaterThan(TREE.r - 0.005); time.now = start(2027) + 150 * 86400e3; expect(a.eve.tree).toBe(false); expect(a.eve.go()).toBe(false);
});
