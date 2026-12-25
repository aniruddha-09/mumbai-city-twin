import { expect, test } from "vitest";
import { DIARY, PLACES_OF_MINE, PRESENTS } from "../src/data/goregaon";
import { songId } from "../src/data/songs";
import { SCENES, TALK } from "../src/data/role";
import { Carrom } from "../src/game/carrom";
import type { View } from "../src/game/journey";
import { PLANS } from "../src/game/lots";
import { Roam, type Memory } from "../src/game/roam";
import { Dance, Rally, REPS } from "../src/game/sports";
import { place } from "../src/sim/scenarios";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, still = { x: 0, y: 0, run: false, look: 0 };
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, lot = (id: string) => town.lots.find((l) => l.id === id)!;
const start = (saved: Partial<Memory> = {}) => { const j = new Roam(town, lines, { errand: true, ...saved }, dice()); j.update(0.05, still, view); return j; }, wait = (j: Roam, s: number, dt = 0.05) => { for (let t = 0; t < s; t += dt) j.update(dt, still, view); };
const at = (j: Roam, id: string, spot: string) => { Object.assign(j, lot(id).spot(spot)); j.update(0.05, still, view); }, can = (j: Roam, id: string) => j.options(view).some((o) => o?.id === id);
const walk = (j: Roam, to: { x: number; z: number }, s = 25) => { for (let t = 0; t < s && Math.hypot(to.x - j.x, to.z - j.z) > 0.02; t += 0.05) { const off = Math.atan2(to.z - j.z, to.x - j.x) - j.yaw; j.update(0.05, { ...still, x: Math.sin(off), y: Math.cos(off) }, view); } return Math.hypot(to.x - j.x, to.z - j.z) < 0.04; };
const talk = (j: Roam) => { for (let i = 0; i < 40 && j.mode === "act"; i++) { wait(j, 0.4); if (!j.press("next", view)) j.press("first", view); } expect(j.mode).toBe("walk"); };

test("every place stands near its real address, off every road and off the tracks", () => {
  expect(town.lots.length).toBe(PLACES_OF_MINE.length); const n = city.roadNodes;
  for (const l of town.lots) {
    const [x, z] = place(l.info.lon, l.info.lat); expect(Math.hypot(l.from.x - x, l.from.z - z), l.id).toBeLessThan(l.kind === "colony" ? 5 : 3);
    for (const [a, b] of city.roads) { const ax = n[a * 2], az = n[a * 2 + 1], bx = n[b * 2], bz = n[b * 2 + 1]; if (Math.min(Math.hypot(ax - l.from.x, az - l.from.z), Math.hypot(bx - l.from.x, bz - l.from.z)) > Math.hypot(bx - ax, bz - az) + 4) continue; for (let i = 0; i <= 60; i++) expect(l.on({ x: ax + ((bx - ax) * i) / 60, z: az + ((bz - az) * i) / 60 }, 0.03), l.id).toBe(false); }
    for (const line of city.lines) if (!line.underground) for (let i = 0; i + 3 < line.path.length; i += 2) for (let k = 0; k < 8; k++) expect(l.on({ x: line.path[i] + ((line.path[i + 2] - line.path[i]) * k) / 8, z: line.path[i + 1] + ((line.path[i + 3] - line.path[i + 1]) * k) / 8 }, 0.05), `${l.id} ${line.name}`).toBe(false);
    for (const o of town.lots) if (o !== l) expect(l.on(o.at(0, o.plan.d / 2)), `${l.id} ${o.id}`).toBe(false);
  }
});
test("one can walk from the footpath to everything there is to do, and never through a wall", () => {
  const j = start(); for (const l of town.lots) for (const s of l.plan.spots) { Object.assign(j, l.gate); const to = l.spot(s.id); const way = l.way(j, to); if (l.kind === "club" && way.length < 5) way.splice(-1, 0, l.at(l.plan.gate, s.u)); for (const p of way.slice(1)) walk(j, p); expect(l.near(j)?.id, `${l.id} ${s.id}`).toBe(s.id); }
  const g = lot("gym"); Object.assign(j, g.at(0.3, 0.05)); walk(j, g.at(0.3, 0.5), 6); expect(g.inside(j)).toBe(false); expect(PLANS.club.pieces.length).toBeGreaterThan(20);
});
test("friends come when they are called, walk along, and get home again", () => {
  const j = start(), c = j.company; at(j, "colony", "eat"); for (const n of ["Krish", "Anand", "Bot", "Rishiraj"]) j.call(n); wait(j, 7); expect(c.party.length).toBe(4); j.call("Vedant"); wait(j, 7); expect(c.with("Vedant")).toBe(false);
  walk(j, lot("colony").at(0, 0.1)); walk(j, lot("colony").at(0, 1.2)); wait(j, 3); for (const a of c.party) { expect(Math.hypot(a.x - j.x, a.z - j.z)).toBeLessThan(0.45); expect(town.clear({ x: a.x, z: a.z }, 0.004), a.name).toBe(false); }
  Object.assign(j, lot("colony").gate); j.company.gather(); j.bring("bullet"); j.update(0.05, still, view); expect(j.press("mount", view)).toBe(true); wait(j, 0.2); expect(j.wheels?.on).toEqual(["", c.party[0].name]); expect(j.hud(view).riding).toContain("by auto"); j.press("park", view); wait(j, 0.3); for (const a of c.party) expect(Math.hypot(a.x - j.x, a.z - j.z)).toBeLessThan(0.3); j.call("Krish"); expect(c.with("Krish")).toBe(false);
});
test("a friend in the colony can be asked along", () => { const j = start(), a = j.company.people.get("Vedant")!, k = lot("colony").at(0.54, 0.47); Object.assign(j, k); j.update(0.05, still, view); expect(can(j, "friend")).toBe(true); Object.assign(j, { x: a.x, z: a.z }); j.update(0.05, still, view); expect(j.press("friend", view)).toBe(true); talk(j); expect(j.company.party.length).toBe(1); });
test("a whole date: pick up Bot, flowers, a present, a cafe, the beach, everybody meets Bot", () => {
  const j = start(), diary = j.memory.diary; at(j, "bot", "door"); expect(j.press("spot", view)).toBe(true); talk(j); expect(j.company.with("Bot")).toBe(true);
  for (const [shop, item] of [["flowers", "Red roses"], ["gifts", "Teddy bear"]]) { at(j, shop, "buy"); j.company.gather(); expect(j.press("spot", view)).toBe(true); expect(j.order(item)).toBe(true); j.close(); expect(j.memory.bag).toEqual([item]); j.update(0.05, still, view); expect(j.give(item)).toBe(true); talk(j); expect(j.memory.bag.length).toBe(0); }
  at(j, "cafe1", "eat"); expect(j.press("spot", view)).toBe(true); const money = j.money; expect(j.order("White sauce pasta")).toBe(true); expect(j.money).toBe(money - 560); expect(j.sitting).toBe(true); talk(j); expect(can(j, "stand")).toBe(true); j.press("stand", view); expect(j.sitting).toBe(false);
  at(j, "beach", "sit"); j.company.gather(); expect(j.press("spot", view)).toBe(true); talk(j); for (const [who, spot] of [["Krish", { ...lot("colony").at(0.42, 0.44) }], ["Rishiraj", null]] as const) { const a = j.company.people.get(who)!; Object.assign(j, spot ?? { x: a.x + 0.08, z: a.z }); j.update(0.05, still, view); j.company.gather(); j.update(0.05, still, view); expect(can(j, "meet"), who).toBe(true); j.press("meet", view); talk(j); }
  const v = town.villa!; Object.assign(j, v.at(0.05, 0.83)); j.company.gather(); j.update(0.05, still, view); expect(j.press("meet", view)).toBe(true); talk(j); expect(j.memory.hearts).toBeGreaterThan(60); at(j, "beach", "sit"); j.company.gather(); j.update(0.05, still, view); expect(j.press("heart", view)).toBe(true); talk(j); expect(j.memory.hearts).toBe(100);
  expect([...diary].sort()).toEqual(["beach", "bot", "cafe", "college", "flowers", "gang", "gift", "heart", "mummy"].sort()); j.endDay(); expect(j.mode).toBe("over"); expect(j.stars).toBe(2); expect(new Roam(town, lines, j.memory).memory.diary.length).toBe(9);
});
test("the race in the pool is won by quick arms, and lost by lazy ones", () => { for (const [gap, won] of [[0.17, true], [0.5, false]] as const) { const j = start(); at(j, "club", "swim"); expect(j.press("spot", view)).toBe(true); let side = 0, next = 0; for (let t = 0; t < 90 && !j.sport!.over; t += 0.03) { j.update(0.03, still, view); if (t > next) { j.press(side++ % 2 ? "left" : "right", view); next = t + gap; } } expect(j.sport!.over?.won).toBe(won); expect(lot("club").wet(j)).toBe(true); wait(j, 1); j.press("enough", view); expect(j.mode).toBe("walk"); expect(j.lean).toBe(0); } });
test.each(["tennis:0", "badminton:1"])("%s: a good player wins, one who never moves loses", (spot) => {
  for (const good of [true, false]) { const j = start(); at(j, "club", spot); expect(j.press("spot", view)).toBe(true); const s = j.sport as Rally; for (let t = 0; t < 400 && !s.over; t += 0.03) { const now = good && !!s.meter && s.meter > 0.78; j.update(0.03, { ...still, x: now ? Math.sign(Math.sin(t * 3)) : 0 }, view); if (now) j.press("hit", view); } expect(s.over?.won, `${spot} ${s.score}`).toBe(good); }
});
test("carrom ends, and nothing leaves the board", { timeout: 60000 }, () => {
  let won = 0; for (let g = 0; g < 3; g++) { const r = dice(g * 31 + 5), c = new Carrom(r); for (let t = 0; t < 6000 && c.won === null; t++) { if (c.mine && !c.moving) { c.place(0.2 + r() * 0.6); const own = c.discs.filter((d) => d.kind === "white" && !d.in), d = own[Math.floor(r() * own.length)]; c.shoot(Math.atan2(d.y - c.y, d.x - c.striker.x) + (r() - 0.5) * 0.1, 0.4 + r() * 0.6); } c.update(0.1); for (const d of c.discs) if (!d.in) { expect(d.x).toBeGreaterThan(0); expect(d.x).toBeLessThan(1); expect(Number.isFinite(d.y)).toBe(true); } } expect(c.won).not.toBeNull(); if (c.won) won++; } expect(won).toBeLessThan(4);
});
test("the dance floor counts what is on the beat", () => { const j = start(); at(j, "club", "dance"); j.press("spot", view); const s = j.sport as Dance; for (let t = 0; t < 80 && !s.over; t += 0.02) { j.update(0.02, still, view); const n = s.notes.find((x) => !x.done && Math.abs(x.at - s.time) < 0.03); if (n) j.press(`step:${n.lane}`, view); } expect(s.over?.won).toBe(true); expect(j.memory.diary).toContain("dance"); });
test("the gym makes one stronger", () => { const j = start(); for (const id of ["bench", "rack"] as const) { at(j, "gym", id); expect(j.press("spot", view)).toBe(true); for (let t = 0; t < 90 && !j.sport!.over; t += 0.03) { j.update(0.03, still, view); if (j.sport!.meter! > 0.75) j.press("lift", view); } expect(j.sport!.over?.won).toBe(true); wait(j, 1); j.press("enough", view); } expect(j.memory.fitness).toBe(2); expect(REPS).toBeGreaterThan(5); });
test("everybody has something to say, and every present is for sale", () => { const j = start(); for (const p of [j.company.bot.name, "Krish", "Rishiraj", "Prashil", "Sahil"]) expect(TALK[p]?.length).toBeGreaterThan(0); expect(Object.keys(SCENES).length).toBeGreaterThan(6); const sold = PLACES_OF_MINE.filter((p) => p.kind === "shop").flatMap((p) => p.menu!.flatMap((m) => m.dishes.map((d) => d.name))); expect(sold.sort()).toEqual(Object.keys(PRESENTS).sort()); expect(new Set(DIARY.map((d) => d[0])).size).toBe(DIARY.length); });
test("two friends far behind catch up again", () => { const j = start(); j.company.join("Bot"); j.company.join("Rishiraj"); wait(j, 1); const p = lot("beach").spot("sit"); Object.assign(j, { x: p.x, z: p.z }); expect(() => wait(j, 2)).not.toThrow(); for (const a of j.company.party) expect(Math.hypot(a.x - j.x, a.z - j.z)).toBeLessThan(0.4); });
test("a link to YouTube is understood, anything else is not", () => { for (const l of ["https://youtu.be/ge4M2dVBgTw?si=x", "https://www.youtube.com/watch?v=ge4M2dVBgTw", "https://youtube.com/shorts/ge4M2dVBgTw", "https://m.youtube.com/watch?app=x&v=ge4M2dVBgTw"]) expect(songId(l)).toBe("ge4M2dVBgTw"); expect(songId("https://example.com/song")).toBeNull(); });
