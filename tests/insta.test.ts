import { expect, test } from "vitest";
import { DIARY } from "../src/data/goregaon";
import { CAPTIONS, FANS, NEWS, PAGES, PASSING, POSTS, REMARKS } from "../src/data/insta";
import { Insta, tagsOf, type Shot } from "../src/game/insta";
import type { View } from "../src/game/journey";
import { Roam } from "../src/game/roam";
import { city, town } from "./bot";

const dice = (seed = 5) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, T = 1e12;
const shot = (more: Partial<Shot> = {}): Shot => ({ place: "Ani's Beach", tags: ["beach", "Bot", "selfie"], and: ["Bot"], time: 36000, day: 1, selfie: true, ...more });

test("everybody who posts or writes has a page, and no post is there twice", () => {
  const all = [...POSTS, ...Object.values(NEWS)]; expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  for (const p of all) { for (const n of [p.who, ...p.and, ...p.said.map((s) => s[0])]) expect(PAGES[n], n).toBeDefined(); expect(p.en.length, p.text).toBeGreaterThan(5); }
  for (const [, who] of REMARKS) expect(PAGES[who], who).toBeDefined(); for (const k of Object.keys(NEWS)) expect(DIARY.some((d) => d[0] === k), k).toBe(true); for (const [, id] of PASSING) expect(FANS.some((f) => f.id === id)).toBe(true);
});
test("a star never speaks: their pages belong to fans", () => {
  const stars = FANS.map((f) => f.star); for (const f of FANS) for (const p of f.posts) for (const [who] of p.said) expect(PAGES[who], who).toBeDefined(); for (const s of stars) expect(PAGES[s]).toBeUndefined();
});
test("friends write about what is in the photo, one after the other", () => {
  const i = new Insta(null, dice()), m = i.post(shot(), "Hi", "data:", 40, T), fits = REMARKS.filter(([w]) => w === "any" || shot().tags.includes(w)).map((r) => r[2]);
  expect(m.said.length).toBeGreaterThanOrEqual(5); for (const [, t] of m.said) expect(fits).toContain(t); expect(new Set(m.said.map((s) => s[0])).size).toBe(m.said.length); expect(m.said.some(([w]) => w === "Bot")).toBe(true);
  expect(i.said(m, T + 1000)).toHaveLength(0); expect(i.said(m, T + 11000)).toHaveLength(2); expect(i.fresh(T + 11000)).toBe(2); i.read(T + 11000); expect(i.fresh(T + 11000)).toBe(0); expect(i.fresh(T + 60000)).toBe(m.said.length - 2); expect(i.likes(m, T + 9e4)).toBeGreaterThan(50);
});
test("remarks do not come back at once, and old photos make room", () => {
  const i = new Insta(null, dice()), a = i.post(shot(), "1", "", 0, T), b = i.post(shot(), "2", "", 0, T + 1); for (const s of b.said) expect(a.said.map((x) => x[1])).not.toContain(s[1]); for (let k = 2; k < 14; k++) i.post(shot(), "x", "", 0, T + k); expect(i.data.mine).toHaveLength(9); expect(i.data.mine[0].said.length).toBeGreaterThan(2);
});
test("likes for Bot count once a day, and whoever posted writes back", () => {
  const i = new Insta(null, dice()); expect(i.like("p", "Bot", 1)).toBe(true); expect(i.like("p", "Bot", 1)).toBe(false); expect(i.like("p", "Bot", 1)).toBe(false); expect(i.data.liked).toContain("p"); expect(i.like("q", "Krish", 1)).toBe(false);
  i.write("p", "Bot", "  hello ", T); i.write("p", "Bot", "   ", T); expect(i.talk("p", T + 100)).toEqual([["Ani", "hello"]]); expect(i.talk("p", T + 3000)[1][0]).toBe("Bot");
});
test("the feed changes with the day and shows what the player did", () => {
  const i = new Insta(null, dice()), ids = (d: number) => i.feed(d, []).map((p) => p.id).join(); expect(ids(1)).not.toBe(ids(2)); expect(ids(3)).toBe(ids(3)); expect(i.feed(1, ["bot", "gym", "wedding"])[0].id).toBe("news:wedding"); for (const [w] of CAPTIONS) expect(i.captions([w])).toHaveLength(3);
});
test("a photo knows the place, the people and the hour", () => {
  const lines = city.lines.map((_, i) => i), view: View = { time: 21 * 3600, trains: new Float32Array(lines.length * 3).fill(-1), roads: new Float32Array(city.roads.length).fill(1), scenes: [], place: () => [0, 0, 0] }, j = new Roam(town, lines, {}, dice()), beach = town.lots.find((l) => l.id === "beach")!;
  j.company.join("Bot"); Object.assign(j, beach.spot("photo")); j.update(0.05, { x: 0, y: 0, run: false, look: 0 }, view); const s = j.snap(true); expect(s.place).toBe("Ani's Beach"); expect(s.and).toContain("Bot"); expect(s.tags).toEqual(expect.arrayContaining(["beach", "heart", "Bot", "night", "selfie"]));
  expect(tagsOf({ kinds: [], and: ["Tara"], ride: "bike", hour: 12, selfie: false })).toEqual(["bike", "girls", "gang"]);
});
