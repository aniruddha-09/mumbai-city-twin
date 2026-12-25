import { expect, test } from "vitest";
import { DAYS_LEFT, ENDINGS } from "../src/data/ten-days";
import { randomFrom } from "../src/sim/city";
import { answer, angry, cards, CIRCLE_IDS, crowdSize, epilogue, newSaga, readSaga, rideTo, rivals, settle, skyOf, sleep, team, writeSaga, type Card, type Saga } from "../src/game/saga";

type Player = { pick: (c: Card[], s: Saga, r: () => number) => Card | null; wins: number; invites: number };
/** Plays all ten days on paper. */
function live(seed: number, p: Player) {
  const r = randomFrom(seed * 7 + 1); let s = newSaga(seed); const seen: Saga[] = [];
  for (let k = 0; k < 80 && s.part !== "over"; k++) {
    seen.push(s); if (s.ask) { s = answer(s, r() < p.invites); continue; } if (s.part === "night") { s = sleep(s, r() < 0.5 ? "virar" : "goregaon"); continue; }
    const all = cards(s); expect(all.length, `day ${s.day} ${s.part}`).toBeGreaterThan(0); expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    const must = s.day === DAYS_LEFT || s.day < 3 && s.part === "evening" || s.taken, c = must ? all[0] : p.pick(all.filter((x) => !x.off), s, r), won = r() < p.wins; s = settle(s, c?.id ?? "rest", c ? { won, stars: won ? 1 + Math.floor(r() * 3) : 0, money: Math.max(0, (c.tale?.money ?? 0) - 25), onTime: won } : null);
  }
  expect(s.part).toBe("over"); return { s, seen };
}
const any = (c: Card[], _: Saga, r: () => number) => (r() < 0.1 ? null : c[Math.floor(r() * c.length)]), least = (c: Card[], s: Saga) => [...c].sort((a, b) => Math.min(9, ...a.circles.map((x) => s.hearts[x])) - Math.min(9, ...b.circles.map((x) => s.hearts[x])))[0], kind = (c: Card[]) => c.find((x) => x.urgent) ?? c.find((x) => x.id.startsWith("fight:")) ?? c.find((x) => x.id === "office") ?? c[0], fights = (c: Card[]) => c.find((x) => x.urgent) ?? c.find((x) => x.id.startsWith("fight:")) ?? c[0];

test("400 different stories never get stuck, and nothing leaves its limits", () => {
  for (let i = 0; i < 400; i++) { const { s, seen } = live(i, { pick: any, wins: 0.65, invites: 0.5 }); for (const x of [...seen, s]) { for (const c of CIRCLE_IDS) expect(x.hearts[c] >= 0 && x.hearts[c] <= 3).toBe(true); expect(Object.values(x.anger).every((a) => a >= 0 && a <= 3)).toBe(true); expect(x.money).toBeGreaterThanOrEqual(0); expect(new Set(x.own).size).toBe(x.own.length); expect(x.own).toContain("goregaon"); expect(x.news.length).toBeLessThan(6); expect(x.guests.some((g) => angry(x).includes(g))).toBe(false); for (const c of cards(x)) if (c.id.startsWith("fight:")) { const act = c.tale!.stages[0].activity as { against: string }; expect(x.guests, "nobody fights a friend").not.toContain(act.against); } expect(readSaga({ getItem: () => JSON.stringify(x) })).toEqual(x); } expect(epilogue(s).length).toBe(5); }
});
test("how you live decides how it ends, and every ending can happen", () => {
  const ends = new Map<string, number>(), add = (p: Player, from: number) => { for (let i = from; i < from + 250; i++) { const e = live(i, p).s.end!; ends.set(e, (ends.get(e) ?? 0) + 1); } };
  add({ pick: any, wins: 0.7, invites: 0.5 }, 0); add({ pick: fights, wins: 1, invites: 0 }, 1000); add({ pick: kind, wins: 1, invites: 1 }, 2000); add({ pick: least, wins: 1, invites: 1 }, 3000); add({ pick: kind, wins: 0.9, invites: 0.5 }, 5000); add({ pick: () => null, wins: 0.9, invites: 0.5 }, 4000); console.log(Object.fromEntries(ends)); for (const e of Object.keys(ENDINGS)) expect(ends.get(e) ?? 0, e).toBeGreaterThan(0);
});
test("skipping the office makes Boss angry, and studying brings Rishiraj to the fight", () => {
  let s = newSaga(3); expect(team(s)).not.toContain("Rishiraj"); s = settle(s, "college", { won: true, stars: 3, money: 150, onTime: true }); expect(team(s)).toContain("Rishiraj");
  const lazy = live(5, { pick: () => null, wins: 0, invites: 1 }); expect(lazy.s.hearts.office).toBe(0); expect(rivals(lazy.s)).toContain("worli"); expect(team(lazy.s)).toEqual(["Neel"]); expect(cards({ ...lazy.s, day: 9, part: "morning", end: null }).length).toBeGreaterThan(2);
});
test("somebody who is laughed at takes Krish or an area, and a guest never does", () => {
  let taken = 0, attacked = 0; for (let i = 0; i < 120; i++) for (const x of live(i, { pick: fights, wins: 1, invites: 0 }).seen) { if (x.taken) { taken++; expect(cards(x).map((c) => c.id)).toEqual(["hunt"]); } if (x.attack) attacked++; } expect(taken).toBeGreaterThan(100); expect(attacked).toBeGreaterThan(30);
  for (let i = 0; i < 60; i++) for (const x of live(i, { pick: fights, wins: 1, invites: 1 }).seen) { if (x.taken) expect(x.guests).not.toContain(x.taken); if (x.attack) expect(x.guests).not.toContain(x.attack.by); }
});
test("the days are different, and trouble changes the way to a fight", () => {
  const all = Array.from({ length: 300 }, (_, i) => Array.from({ length: 10 }, (_, d) => skyOf({ seed: i }, d + 1)).join("")); expect(new Set(all).size).toBeGreaterThan(150);
  let rides = 0; for (let i = 0; i < 200; i++) for (const x of live(i, { pick: any, wins: 0.7, invites: 0.5 }).seen) for (const a of ["andheri", "malad", "worli"]) { const t = rideTo(x, a); if (!t) continue; rides++; expect(a).not.toBe("worli"); expect(t.sky).not.toBe("normal"); } expect(rides).toBeGreaterThan(50);
  const box = new Map<string, string>(); const s = newSaga(8); writeSaga({ setItem: (k, v) => void box.set(k, v) }, s); expect(readSaga({ getItem: (k) => box.get(k) ?? null })).toEqual(s); expect(readSaga({ getItem: () => "{bad" })).toBeNull(); expect(crowdSize(s)).toBeGreaterThan(20);
});
