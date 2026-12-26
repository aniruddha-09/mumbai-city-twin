import { expect, test } from "vitest";
import { VOWS } from "../src/data/wedding";
import type { View } from "../src/game/journey";
import { HEART } from "../src/game/lots";
import { Roam, type Memory } from "../src/game/roam";
import { Dance } from "../src/game/sports";
import { MANDAP, RING_PRICE, ROUNDS, SHOES } from "../src/game/wedding";
import { city, town } from "./bot";

const lines = city.lines.map((_, i) => i), view: View = { time: 9 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, still = { x: 0, y: 0, run: false, look: 0 };
const lot = (id: string) => town.lots.find((l) => l.id === id)!, start = (saved: Partial<Memory> = {}) => { const j = new Roam(town, lines, saved, () => 0.4); j.update(0.05, still, view); return j; }, wait = (j: Roam, s: number) => { for (let t = 0; t < s; t += 0.05) j.update(0.05, still, view); };
const option = (j: Roam, id: string) => j.options(view).find((o) => o?.id === id), next = (j: Roam) => { wait(j, 0.4); return j.press("next", view) || j.press("first", view); }, talk = (j: Roam) => { for (let i = 0; i < 40 && j.talk; i++) next(j); expect(j.talk).toBeNull(); };
const to = (j: Roam, name: string) => { const a = j.company.people.get(name)!; Object.assign(j, { x: a.x + 0.05, z: a.z }); wait(j, 0.1); }, heart = (j: Roam) => { Object.assign(j, lot("beach").at(HEART.v, HEART.u - 0.2)); wait(j, 0.1); };
const buy = (j: Roam) => { Object.assign(j, lot("gifts").spot("buy")); wait(j, 0.1); expect(j.press("spot", view)).toBe(true); return j.order("Diamond ring"); };

test("the ring needs 100 hearts and money, and nothing is forced", () => {
  const poor = start({ hearts: 99, money: 9000 }); expect(buy(poor)).toBe(false); expect(poor.menu).toBeNull(); expect(poor.money).toBe(9000); expect(buy(start({ hearts: 100, money: RING_PRICE - 1 }))).toBe(false);
  const j = start({ hearts: 100, money: 5000 }); wait(j, 30); expect(j.mode).toBe("walk"); expect(j.talk).toBeNull(); expect(buy(j)).toBe(true); expect(j.money).toBe(5000 - RING_PRICE); expect(j.memory.bag).toEqual([]); expect(buy(j)).toBe(false); expect(j.money).toBe(5000 - RING_PRICE);
});
test("the secret, the question, the wedding, and a home together", () => {
  const j = start({ hearts: 100, money: 6000 }); buy(j); to(j, "Mummy"); expect(option(j, "vow:mummy")).toBeTruthy(); expect(j.press("vow:mummy", view)).toBe(true); talk(j); heart(j); j.company.join("Bot"); j.company.gather(); wait(j, 0.1); expect(option(j, "vow:ask")?.off).toMatch(/Krish/); expect(j.press("vow:ask", view)).toBe(false);
  // Bot must not hear the plan.
  to(j, "Krish"); j.company.gather(); expect(option(j, "vow:krish")?.off).toMatch(/hear/); expect(j.press("vow:krish", view)).toBe(false); j.company.leave("Bot"); wait(j, 0.1); expect(j.press("vow:krish", view)).toBe(true); talk(j);
  j.company.join("Bot"); j.company.gather(); wait(j, 30); expect(j.talk?.who).toBe("Bot"); talk(j); wait(j, 40); expect(j.talk).toBeNull();
  heart(j); j.company.gather(); expect(j.vows.plan.steps.filter((s) => s.done).length).toBe(3); expect(j.press("vow:ask", view)).toBe(true); expect(j.kneel).toBe(true); wait(j, 1); expect(j.hour).toBeGreaterThan(17); expect(j.camera()).not.toBeNull(); const bot = j.company.bot; expect(Math.hypot(bot.x - j.x, bot.z - j.z)).toBeLessThan(0.07);
  for (let i = 0; i < 30 && j.vows.stage === "ask"; i++) next(j); expect(j.vows.stage).toBe("yes"); expect(j.kneel).toBe(false); expect(j.vows.rockets).toBe(true); expect(j.vows.crowd.length).toBe(6); talk(j); wait(j, 7); expect(j.mode).toBe("walk"); expect(j.vows.stage).toBe(""); expect(j.memory.diary).toContain("proposal"); expect(j.company.with("Bot")).toBe(true);
  // The wedding begins in front of the villa, on the Bullet.
  Object.assign(j, town.villa!.at(0, -0.1)); wait(j, 0.2); expect(j.vows.crowd.length).toBe(0); const again = start(JSON.parse(JSON.stringify(j.memory)) as Memory); expect(again.vows.plan.button).toBe("Start the wedding");
  again.vows.start(); expect(again.dressed).toBe(true); talk(again); wait(again, 0.3); expect(again.options(view).some((o) => o?.id === "mount")).toBe(true); expect(again.press("mount", view)).toBe(true); wait(again, 0.2); expect(again.wheels!.on).toEqual(["Groom", "Krish"]); expect(again.aim?.id).toBe("beach");
  again.wheels!.on = []; again.wheels = null; again.mode = "walk"; Object.assign(again, lot("beach").at(0, 0.2)); wait(again, 0.2); expect(again.press("vow:dance", view)).toBe(true); const s = again.sport as Dance; expect(again.vows.crowd.length).toBe(again.company.people.size - 1);
  for (let t = 0; t < 200 && !s.over; t += 0.03) { const n = s.notes.find((x) => !x.done && Math.abs(x.at - s.time) < 0.03); if (n) again.press(`step:${n.lane}`, view); again.update(0.03, still, view); } expect(s.over?.won).toBe(true); wait(again, 1.2); const money = again.money; expect(again.press("enough", view)).toBe(true); expect(again.vows.stage).toBe("phere");
  let far = 0, last = 0; for (let i = 0; i < 400 && again.vows.stage === "phere"; i++) { wait(again, 0.5); if (again.vows.stage !== "phere") break; const p = lot("beach").local(again), a = Math.atan2(p.u - MANDAP.u, p.v - MANDAP.v); expect(Math.hypot(p.u - MANDAP.u, p.v - MANDAP.v)).toBeLessThan(0.08); far += Math.max(0, Math.atan2(Math.sin(a - last), Math.cos(a - last))); last = a; if (i % 12 === 11 && !again.press("next", view)) again.press("first", view); }
  expect(far / (Math.PI * 2)).toBeGreaterThan(ROUNDS - 2.5); expect(again.money).toBe(money - SHOES); talk(again); wait(again, 9); expect(again.vows.married).toBe(true); expect(again.mode).toBe("walk"); expect(again.memory.diary).toEqual(expect.arrayContaining(["baraat", "wedding"]));
  const home = start(JSON.parse(JSON.stringify(again.memory)) as Memory), b = home.company.bot; expect(town.villa!.local(b).u).toBeGreaterThan(0); expect(home.vows.plan.title).toBe("Married");
});
test("one can also say: not today", () => { const j = start({ hearts: 100, vow: ["ring", "mummy", "krish", "yes"] }); j.vows.start(); talk(j); expect(j.vows.stage).toBe("ride"); j.vows.start(); expect(j.vows.stage).toBe(""); expect(j.dressed).toBe(false); expect(Object.keys(VOWS).length).toBe(8); });
