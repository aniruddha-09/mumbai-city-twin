import { expect, test } from "vitest";
import type { View } from "../src/game/journey";
import { Roam } from "../src/game/roam";
import { DARES, MOST, quiet, read, Together, type Message } from "../src/game/together";
import type { SlideRide } from "../src/game/sports";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, still = { x: 0, y: 0, run: false, look: 0 };
/** Players whose messages reach each other at once, as through the host. */
function party(...names: string[]) {
  const all = new Map<string, Together>(), post: [string, string | undefined, string][] = [], flush = () => { while (post.length) { const [from, to, text] = post.shift()!; for (const [id, t] of all) if (id !== from && (!to || to === id)) t.receive(from, text); } };
  const games = names.map((name, i) => { const g = new Roam(town, lines, {}, () => 0.4), t = new Together(g, { id: name, name, colour: i, woman: name === "Riya" }, (m: Message, to?: string) => post.push([name, to, JSON.stringify(m)])); g.together = t; all.set(name, t); return g; }); flush();
  const run = (s: number, each?: () => void) => { for (let t = 0; t < s; t += 0.05) { each?.(); for (const g of games) g.update(0.05, still, view); flush(); } }; run(0.5); return { games, all, run, flush };
}
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

test("nothing from another computer is believed before it was checked", () => {
  const at = { t: "at", x: 1, z: 2, h: 0, d: 0, p: 0, s: 0, m: "walk", k: "", a: null, l: 0, w: false }; expect(read(JSON.stringify(at))).toMatchObject({ x: 1, z: 2, m: "walk" });
  for (const bad of [null, 5, "", "{", "[]", "null", "7", JSON.stringify({ ...at, x: "1" }), JSON.stringify({ ...at, x: 1e9 }), '{"t":"at","x":1e999}', JSON.stringify({ ...at, m: "fly" }), JSON.stringify({ ...at, k: "constructor" }), JSON.stringify({ ...at, k: "tank" }), JSON.stringify({ t: "me", n: " ", c: 0 }), JSON.stringify({ t: "me", n: "A", c: 99 }), JSON.stringify({ t: "dare", g: "rob" }), JSON.stringify({ t: "yes", g: "rain", seed: 0 }), JSON.stringify({ t: "score", g: "rain", n: -4, time: 1 }), JSON.stringify({ t: "say", text: "x".repeat(700) }), JSON.stringify({ t: "what" })]) expect(read(bad), String(bad)).toBeNull();
  expect(read(JSON.stringify({ t: "me", n: "  A\u202e\nni  with a very long name", c: 1 }))).toEqual({ t: "me", n: "A ni with a very", c: 1, w: false }); expect(read(JSON.stringify({ t: "say", text: "\u0928\u092e\u0938\u094d\u0924\u0947" }))).toEqual({ t: "say", text: "नमस्ते" });
});
test("friends see each other, go to each other, and leave", () => {
  const { games: [a, b, c], all, run } = party("Ani", "Krish", "Neel"), A = all.get("Ani")!; expect(A.friends.size).toBe(2); Object.assign(b, town.lots.find((l) => l.id === "beach")!.at(0.3, 0.6)); run(1); expect(gap(A.friends.get("Krish")!, b)).toBeLessThan(0.02);
  expect(A.goTo("Krish")).toBe(true); expect(gap(a, b)).toBeLessThan(0.2); run(1); expect(gap(all.get("Krish")!.friends.get("Ani")!, a)).toBeLessThan(0.02); all.get("Krish")!.say("Oye!"); run(0.1); expect(A.said).toEqual([{ who: "Krish", text: "Oye!", n: 1 }]); expect(a.news).toContain("Oye!");
  A.gone("Neel"); expect(A.friends.size).toBe(1); expect(c.mode).toBe("walk"); for (let i = 0; i < 20; i++) A.receive(`x${i}`, JSON.stringify({ t: "me", n: `N${i}`, c: 0 })); expect(A.friends.size).toBe(MOST - 1);
  run(9); expect(A.friends.get("Krish")!.here).toBe(true); expect(A.friends.get("x3")!.here).toBe(false); expect(A.goTo("x3")).toBe(false);
  A.receive("stranger", JSON.stringify({ t: "say", text: "hi" })); expect(A.said.length).toBe(1);
});
test("a balloon hits who is in front, once, and both know it", () => {
  const { games: [a, b], all, run } = party("Ani", "Krish"), A = all.get("Ani")!, K = all.get("Krish")!, l = town.lots.find((x) => x.id === "beach")!; Object.assign(a, l.at(0, 0.5)); Object.assign(b, l.at(0.32, 0.5)); run(1); a.yaw = Math.atan2(b.z - a.z, b.x - a.x); expect(A.throw()).toBe(true); expect(A.throw()).toBe(false); run(1.5);
  expect(A.friends.get("Krish")!.hits).toBe(1); expect(K.friends.get("Ani")!.hit).toBe(1); a.yaw += Math.PI; A.throw(); run(1.5); expect(A.friends.get("Krish")!.hits).toBe(1); expect(A.balls.length + K.balls.length).toBe(0);
});
test("a race down the slide begins for both, and the better one wins on both sides", () => {
  const { games: [a, b], all, run } = party("Ani", "Krish"), A = all.get("Ani")!, K = all.get("Krish")!; expect(A.dare("Krish", "slide0")).toBe(true); run(0.1); expect(K.asked?.g).toBe("slide0"); K.answer(false); run(0.1); expect(A.asking).toBeNull(); expect(a.sport).toBeNull();
  A.dare("Krish", "slide0"); run(0.1); K.answer(true); run(0.1); expect(a.sport?.kind).toBe("slide"); expect(b.sport?.kind).toBe("slide");
  for (let i = 0; i < 160 && !(a.sport!.over && b.sport!.over); i++) run(0.5, () => { (b.sport as SlideRide).got = 0; (a.sport as SlideRide).got = Math.max(3, (a.sport as SlideRide).got); }); run(0.3); expect([A.friends.get("Krish")!.won, A.friends.get("Krish")!.lost]).toEqual([1, 0]); expect([K.friends.get("Ani")!.won, K.friends.get("Ani")!.lost]).toEqual([0, 1]);
  run(1.5); a.press("enough", view); b.press("enough", view); run(0.2); expect(a.mode).toBe("walk"); for (const d of DARES) { A.dare("Krish", d.id); run(0.1); K.answer(true); run(0.2); expect(a.sport, d.id).not.toBeNull(); expect(b.sport, d.id).not.toBeNull(); a.leaveSport(); run(0.1); b.leaveSport(); run(0.3); expect(A.game, d.id).toBeNull(); expect(K.game, d.id).toBeNull(); }
});
test("a friend can sit in the car, sees the way, and gets out", () => {
  const { games: [a, b], all, run } = party("Ani", "Krish"), K = all.get("Krish")!; Object.assign(a, town.villa!.at(0, -0.1)); a.bring("suv"); const car = a.garage.find((g) => g.kind === "suv")!; Object.assign(a, { x: car.x + 0.09, z: car.z }); run(0.1); expect(a.press("mount", view)).toBe(true); run(0.5); const f = K.friends.get("Ani")!; Object.assign(b, { x: f.x + 0.1, z: f.z }); run(0.1); expect(b.options(view).some((o) => o?.id === "with:in")).toBe(true); expect(b.press("with:in", view)).toBe(true); run(0.5); expect(K.seat).toBe("Ani"); expect(a.wheels!.on.length).toBe(2);
  const from = { x: a.x, z: a.z }; for (let t = 0; t < 4; t += 0.05) { a.update(0.05, { ...still, y: 1 }, view); b.update(0.05, still, view); } run(0.5); expect(gap(a, from)).toBeGreaterThan(0.2); expect(gap(a, b)).toBeLessThan(0.05); expect(b.press("with:out", view)).toBe(true); run(0.3); expect(b.mode).toBe("walk"); expect(gap(a, b)).toBeGreaterThan(0.05); expect(gap(a, b)).toBeLessThan(0.3); K.gone("Ani"); run(0.2); expect(b.mode).toBe("walk");
});
test("somebody whose network drops keeps their place, and is the same person when they are back", () => {
  const { games: [a, b], all, run } = party("Ani", "Riya"), A = all.get("Ani")!, R = all.get("Riya")!, f = A.friends.get("Riya")!; expect(f.woman).toBe(true); run(1); const at = { x: f.x, z: f.z }; f.won = 2; all.delete("Riya"); const alone = (s: number) => { for (let t = 0; t < s; t += 0.05) a.update(0.05, still, view); };
  alone(20); expect(A.friends.get("Riya")).toBe(f); expect(f.here).toBe(true); expect(f.cut).toBe(true); expect(quiet(f)).toBe(true); expect(gap(f, at)).toBeLessThan(0.05); expect(a.news).not.toContain("went home");
  all.set("Riya", R); Object.assign(b, { x: at.x + 0.3 }); R.hello(); run(1); expect(A.friends.get("Riya")).toBe(f); expect(f.cut).toBe(false); expect(quiet(f)).toBe(false); expect(f.won).toBe(2); expect(gap(f, b)).toBeLessThan(0.05);
  R.me.woman = false; R.hello(); run(0.1); expect(f.woman).toBe(false); all.delete("Riya"); alone(200); expect(A.friends.size).toBe(0); all.set("Riya", R); R.hello(); run(1); expect(A.friends.get("Riya")!.here).toBe(true); expect(R.friends.get("Ani")!.here).toBe(true); // even after a long time
});
