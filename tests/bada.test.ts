import { expect, test } from "vitest";
import { GATE_GUARD, MATES, SEND, VOICE } from "../src/data/bada";
import type { View } from "../src/game/journey";
import { DOORS, HOUSE_SPOTS, STAGE, VILLA } from "../src/game/lots";
import { Roam } from "../src/game/roam";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, still = { x: 0, y: 0, run: false, look: 0 }, lot = town.lots.find((l) => l.kind === "house")!;
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, wait = (j: Roam, s: number) => { for (let t = 0; t < s; t += 0.05) j.update(0.05, still, view); };
const start = (v = 0, u = 0.3) => { const j = new Roam(town, lines, {}, dice()); Object.assign(j, lot.at(v, u)); wait(j, 0.1); return j; }, stand = (j: Roam, v: number, u: number) => Object.assign(j, lot.at(v, u));
const walk = (j: Roam, v: number, u: number, s = 12) => { const to = lot.at(v, u); for (let t = 0; t < s && Math.hypot(to.x - j.x, to.z - j.z) > 0.02; t += 0.05) { const off = Math.atan2(to.z - j.z, to.x - j.x) - j.yaw; j.update(0.05, { ...still, x: Math.sin(off), y: Math.cos(off) }, view); } return Math.hypot(to.x - j.x, to.z - j.z) < 0.04; };
const ids = (j: Roam) => j.options(view).map((o) => o?.id), on = (j: Roam, ok: () => boolean, s = 60) => { for (let t = 0; t < s && !ok(); t += 0.05) { j.update(0.05, still, view); if (ids(j).includes("next")) j.press("next", view); } expect(ok()).toBe(true); };
/** Puts the player next to a housemate and holds them there. */
const beside = (j: Roam, name: string) => { const m = j.bada.minds.find((x) => x.mate.name === name)!; m.way = []; const p = lot.local(m.who); stand(j, p.v + 0.06, p.u); wait(j, 0.1); return m; };

test("everybody can get to every spot of the house without walking into something", () => {
  const free = (v: number, u: number) => { const p = lot.at(v, u), q = { ...p }; expect(town.clear(p, 0.011), `${v} ${u}`).toBe(false); expect(p).toEqual(q); }, line = (a: { v: number; u: number }, b: { v: number; u: number }) => { for (let i = 0; i <= 24; i++) free(a.v + ((b.v - a.v) * i) / 24, a.u + ((b.u - a.u) * i) / 24); };
  for (const room of ["garden", "kitchen", "bedroom"] as const) { const [inner, outer] = DOORS[room]; line(inner, outer); for (const s of HOUSE_SPOTS[room]) line(outer, s); for (const s of [...HOUSE_SPOTS.living, STAGE]) line(s, inner); }
});

test("only Ani goes in: those who came along wait at the door, and a friend in Ani's room is stopped", () => {
  const j = start(); j.company.join("Bot"); j.company.gather(); wait(j, 0.2); expect(walk(j, 0, 0.8)).toBe(true); expect(j.bada.inside).toBe(true); expect(j.atHome).toBe(true); expect(j.news).toContain(GATE_GUARD.say); wait(j, 6);
  expect(lot.inside(j.company.bot)).toBe(false); expect(lot.on(j.company.bot)).toBe(true); wait(j, 3); expect(walk(j, 0, 0.3)).toBe(true); expect(walk(j, 0.3, -0.1)).toBe(true); wait(j, 3); expect(Math.hypot(j.company.bot.x - j.x, j.company.bot.z - j.z)).toBeLessThan(0.2);
  const g = start(); g.guest = true; expect(walk(g, 0, 0.8, 5)).toBe(false); expect(g.bada.inside).toBe(false); expect(g.news).toContain(GATE_GUARD.say);
});

test("a tale carried to the other one ends in a fight, and Bada Boss stops it", () => {
  const j = start(0, 0.8); wait(j, 1); expect(j.news).toContain(VOICE.hello.say); const m = beside(j, "Jumbo"); expect(ids(j)).toEqual(["bada:talk", "bada:fight"]); expect(j.press("bada:talk", view)).toBe(true); wait(j, 0.5); expect(j.press("first", view)).toBe(true); on(j, () => j.mode === "walk"); const about = m.mate.tales[0][0]; expect(j.bada.tale).toEqual({ by: "Jumbo", about }); expect(j.hud(view).far).toContain(about);
  beside(j, about); expect(ids(j)[0]).toBe("bada:tell"); j.press("bada:tell", view); on(j, () => j.bada.row?.step === "words"); on(j, () => ids(j).includes("first")); j.press("first", view); on(j, () => j.bada.row?.step === "push"); expect(j.camera()).not.toBeNull(); wait(j, 1); expect(j.bada.cushions).toHaveLength(6); expect(j.options(view)).toEqual([null, null]);
  wait(j, 5.2); expect(j.bada.row!.down).not.toBeNull(); on(j, () => j.talk?.who === "Bada Boss", 8); on(j, () => !j.bada.row); expect(j.bada.fights).toBe(1); expect(j.mode).toBe("walk"); for (const x of j.bada.minds) { expect(x.who.pose).toBe(0); expect(x.who.lean ?? 0).toBe(0); }
});

test("a fight can be calmed down, and leaving the house ends it", () => {
  const j = start(0, 0.8); beside(j, "Golu"); j.press("bada:fight", view); on(j, () => ids(j).includes("first")); j.press("second", view); on(j, () => !j.bada.row); expect(j.bada.fights).toBe(0);
  beside(j, "Shanti"); j.press("bada:fight", view); expect(j.bada.row).not.toBeNull(); const walls = lot.blocks.filter((b) => !b.low); for (let i = 0; i < 60; i++) { wait(j, 0.05); for (const m of j.bada.minds) for (const w of walls) { const dx = m.who.x - w.x, dz = m.who.z - w.z, c = Math.cos(w.angle), k = Math.sin(w.angle); expect(Math.abs(dx * c + dz * k) < w.w / 2 && Math.abs(dz * c - dx * k) < w.d / 2, `${m.mate.name} in a wall`).toBe(false); } } stand(j, 0, 0.2); wait(j, 0.2); expect(j.bada.row).toBeNull(); expect(ids(j)).not.toContain("bada:fight");
});

test("somebody is sent home from the small room, and comes back as a wild card", () => {
  const j = start(0, 0.8); wait(j, 1); stand(j, 0.06, 1.92); wait(j, 0.1); expect(ids(j)).toContain("bada:confess"); j.press("bada:confess", view); wait(j, 0.5); j.press("first", view); on(j, () => j.mode === "walk"); expect(j.bada.here).toHaveLength(7); const out = j.bada.minds.find((m) => m.gone)!; wait(j, 14); expect(out.who.x).toBe(900);
  stand(j, 0, 0.2); wait(j, 0.2); stand(j, 0, 0.8); wait(j, 1); expect(j.bada.here).toHaveLength(8); expect(j.news).toContain(VOICE.back.say); expect(lot.inside(out.who)).toBe(true);
});

test("the housemates stay in the house for ten minutes and talk about people who exist", () => {
  const j = start(0, 0.8); for (let i = 0; i < 120; i++) { wait(j, 5); for (const m of j.bada.minds) expect(lot.inside(m.who), m.mate.name).toBe(true); } const names = MATES.map((m) => m.name); expect(Object.keys(SEND)).toEqual(names); for (const m of MATES) for (const [n] of m.tales) { expect(names).toContain(n); expect(n).not.toBe(m.name); } expect(VILLA[3]).toBeLessThan(lot.plan.d);
});
