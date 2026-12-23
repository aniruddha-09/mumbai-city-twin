import { expect, test } from "vitest";
import { MY_CLASS, SIR, VISITS } from "../src/data/college";
import { TALES } from "../src/data/my-life";
import { BALLS, Cricket, WICKETS } from "../src/game/cricket";
import { turn, type View } from "../src/game/journey";
import { Story } from "../src/game/story";
import { town } from "./bot";

const DT = 0.05, seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** One match. off is how far from the best moment the player can be, in seconds. */
function match(seed: number, off: number) { const r = seeded(seed), k = new Cricket(r); k.start(r() < 0.5); let late = 0, was = ""; for (let t = 0; t < 240 && k.phase !== "done"; t += 0.016) { if (k.phase !== was) { was = k.phase; late = (r() * 2 - 1) * off; } if (k.batting ? k.left < -late + 0.008 && k.left < 0.4 : k.phase === "ready" && k.meter > 0.8 + late) k.press(k.batting ? (r() < 0.5 ? "shot" : "big") : r() < 0.4 ? "slow" : "bowl"); k.update(0.016, { x: 0 }); } return k; }

test("a match of cricket always ends, one over each, and good timing pays", () => {
  const share = (off: number) => { let won = 0; for (let i = 1; i <= 120; i++) { const k = match(i * 7919, off); expect(k.phase).toBe("done"); expect(k.balls).toBeLessThanOrEqual(BALLS); expect(Math.max(...k.wickets)).toBeLessThanOrEqual(WICKETS); const [a, b] = k.runs; expect(k.result).toBe(a > b ? "won" : a < b ? "lost" : "tied"); won += a > b ? 1 : 0; } return won / 120; };
  const good = share(0.06), poor = share(0.19); console.log("won with good and poor timing", share(0), good, share(0.12), poor); expect(good).toBeGreaterThan(0.55); expect(good).toBeLessThan(0.97); expect(poor).toBeLessThan(good - 0.2);
});

const trains = new Float32Array(3).fill(-1), view: View = { time: 0, trains, roads: null, scenes: [], place: () => [0, 0, 0] };
function campus(seed = 11) { const g = new Story(town, [0], TALES.find((t) => t.id === "college")!, seeded(seed)); (g as unknown as { reach: () => void }).reach(); const c = g.college!; const to = (u: number, v: number, f = 0) => { Object.assign(g, c.world({ u, v })); c.floor = f; }; return { g, c, to, life: g.life!, run: (s: number, each?: () => { x: number; y: number }) => { for (let t = 0; t < s; t += DT) g.update(DT, { run: true, look: 0, ...(each?.() ?? { x: 0, y: 0 }) }, view); } }; }

test("everyone has a name of their own, and there is no task in the council", () => { const { life } = campus(), names = life.students.map((s) => s.name); expect(new Set(names).size).toBe(names.length); expect(names.length).toBeGreaterThan(150); expect(VISITS.some((v) => v.floor === 3)).toBe(false); });
test("anyone can be talked to", () => { const { g, life, to, run, c } = campus(); const s = life.students.find((x) => x.place === "garden" && x.wait === 0)!, p = c.local(s); to(p.u - 0.03, p.v); run(0.1); expect(g.options(view)[0]?.id).toBe("talk"); g.press("talk", view); expect(g.talk).not.toBeNull(); g.press("first", view); run(3); expect(g.mode).toBe("walk"); });
for (const where of ["garden", "hall", "class"] as const) test(`a fight in the ${where} draws a crowd, the teacher ends it, and everyone goes back`, () => {
  const { g, life, to, run, c } = campus(); if (where === "garden") { const p = c.local(life.students.find((x) => x.place === "garden" && x.wait === 0)!); to(p.u - 0.03, p.v); } else if (where === "hall") { const p = c.local(life.students.find((x) => x.place === "hall" && x.floor === 1 && Math.abs(c.local(x).v) > 0.35)!); to(p.u - 0.02, p.v, 1); } else { (g as unknown as { task: number }).task = 1; const p = c.local(g.cast.find((a) => a.name === "Nikhil")!); to(p.u, p.v - 0.03, MY_CLASS.floor); }
  run(0.1); const hit = g.options(view).find((o) => o?.id === "hit"); expect(hit).toBeTruthy(); const sir = g.cast.find((a) => a.name === SIR)!, desk = { x: sir.x, z: sir.z }; g.press("hit", view); const crowd = life.fight!.crowd; run(4); expect(crowd.length).toBeGreaterThan(where === "garden" ? 9 : 3);
  for (const a of crowd) if (!a.pace) expect(Math.hypot(a.x - g.x, a.z - g.z)).toBeLessThan(0.25); for (let t = 0; t < 40 && g.mode === "fight"; t += DT) { g.press(life.fight!.warn ? "block" : "punch", view); run(DT); } expect(g.mode).toBe("walk"); expect(life.fight).toBeNull(); expect(Math.hypot(sir.x - desk.x, sir.z - desk.z)).toBeLessThan(0.001); run(14); for (const a of crowd) expect(a.arms ?? null).toBeNull(); expect(g.options(view).some((o) => o?.id === "punch")).toBe(false);
});
test("the race can be won by running well and is lost by standing still", () => {
  for (const good of [true, false]) { const { g, life, to, run, c } = campus(); to(-0.5, -0.53); run(0.1); expect(g.options(view)[0]?.text).toContain(life.runner.name.split(" ")[0]); g.press("talk", view); g.press("first", view); expect(life.race).not.toBeNull(); run(40, () => { if (!good || !life.race) return { x: 0, y: 0 }; const [p] = life.raceWay(); if (!p) return { x: 0, y: 0 }; const a = turn(Math.atan2(p.z - g.z, p.x - g.x) - g.yaw); return { x: Math.sin(a), y: Math.cos(a) }; }); expect(life.raced).toBe(good ? "won" : "lost"); expect(g.mode).toBe("walk"); expect(c.inside(c.local(g))).toBe(false); }
});
