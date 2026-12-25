import fs from "node:fs";
import { expect, test } from "vitest";
import { BOOKS, chapter, chapters, newDrama, readDrama, settle, type Drama, type DramaId, type DramaResult } from "../src/game/drama";
import { voiceOf, YOU, type Beat, type Line, type Pick } from "../src/game/lines";
import { outOf, outOfRound } from "../src/game/solid";
import { PEOPLE } from "../src/data/people";
import { FRIENDS, PLACES } from "../src/data/my-life";

/** Every way through a conversation. */
function ways(beats: Beat[], roll: () => boolean): { lines: Line[]; picks: Pick[] } {
  const lines: Line[] = [], picks: Pick[] = [], queue = [...beats]; while (queue.length) { const b = queue.shift()!; if ("ask" in b) { const p = b.picks[roll() ? 0 : 1]; lines.push(b.ask); picks.push(p); queue.unshift(...(p.then ?? [])); } else lines.push(b); } return { lines, picks };
}
const voices = new Set(JSON.parse(fs.readFileSync("public/voice/list.json", "utf8")) as string[]), spoken = (l: { who: string; hi: string }) => expect(voices.has(voiceOf(l)), `no voice for ${l.who}: ${l.hi}. Run scripts/voices.py`).toBe(true);
const known = new Set([...PEOPLE, ...FRIENDS].map((p) => p.name));
function live(id: DramaId, seed: number, roll: () => boolean, fails = 0): Drama {
  let s = newDrama(id, seed), n = 0; while (!s.end) {
    if (n++ > 40) throw new Error("never ends"); const c = chapter(s)!; expect(c, `${id} ${s.at}`).toBeTruthy(); const choices: Pick[] = []; c.inbox.forEach(spoken);
    for (const st of c.tale.stages) { const a = st.activity!; if (!st.to.startsWith("turf:")) expect(PLACES[st.to], st.to).toBeTruthy(); if (a.kind === "scene") { a.people.forEach((p) => expect(known.has(p), p).toBe(true)); const w = ways(a.beats, roll); choices.push(...w.picks); for (const p of w.picks) spoken({ who: YOU, hi: p.hi }); for (const l of w.lines) { spoken(l); expect(l.say && l.en).toBeTruthy(); expect(l.hi).toMatch(/[\u0900-\u097f]/); expect(l.hi, l.hi).not.toMatch(/[A-Za-z0-9]/); } } if (a.kind === "tail" || a.kind === "escape") a.lines.forEach(spoken); if (a.kind === "tail") expect(known.has(a.who)).toBe(true); }
    const r: DramaResult = { won: !(fails-- > 0), onTime: true, clean: true, money: 100, choices }; s = settle(s, r); expect(s.bars[0]).toBeGreaterThanOrEqual(0); expect(s.bars[1]).toBeLessThanOrEqual(100);
  } expect(BOOKS[id].endings[s.end], s.end).toBeTruthy(); return s;
}
for (const id of ["undercover", "crore"] as const) {
  test(`${id}: every way through it has an ending, and every ending can be reached`, () => {
    let k = 7; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647), seen: Record<string, number> = {}; for (let i = 0; i < 3000; i++) { const bias = rnd(), e = live(id, i, () => rnd() < bias).end; seen[e] = (seen[e] ?? 0) + 1; }
    for (let i = 0; i < 20; i++) { const e = live(id, i, () => true, 9).end; seen[e] = (seen[e] ?? 0) + 1; }
    expect(Object.keys(seen).sort(), JSON.stringify(seen)).toEqual(Object.keys(BOOKS[id].endings).sort());
  });
  test(`${id}: it is kept, and broken data is ignored`, () => {
    const box = new Map<string, string>(), store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } }; expect(readDrama(store, id)).toBeNull(); const s = newDrama(id, 3); store.setItem(`story:${id}`, JSON.stringify(s)); expect(readDrama(store, id)).toEqual(s); store.setItem(`story:${id}`, '{"id":1'); expect(readDrama(store, id)).toBeNull(); expect(chapters(s).length).toBeGreaterThan(6);
  });
}
test("the friend who was heard least takes the bag", () => {
  const s: Drama = { ...newDrama("crore", 4), marks: ["Krish", "Anand", "Krish"] }; expect(chapters(s).find((c) => c.id === "friend")!.name).toContain("Vedant");
});
test("nobody walks through a bus or a person", () => {
  for (let i = 0; i < 400; i++) { const bus = { x: 1, z: 2, long: 0.12, wide: 0.031, angle: i * 0.37 }, p = { x: 1 + Math.sin(i) * 0.1, z: 2 + Math.cos(i * 1.7) * 0.1 }; outOf(p, bus, 0.016); expect(outOf({ ...p }, { ...bus, long: bus.long - 1e-6, wide: bus.wide - 1e-6 }, 0.016)).toBe(false); }
  const q = { x: 0.01, z: 0 }; expect(outOfRound(q, { x: 0, z: 0 }, 0.034)).toBe(true); expect(Math.hypot(q.x, q.z)).toBeCloseTo(0.034);
});
