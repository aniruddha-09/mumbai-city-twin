import { beforeAll, describe, expect, it } from "vitest";
import { solve } from "../src/game/detective";
import { film, LENGTH, stand } from "../src/game/clip";
import { SLOT, slotAt, slotTime, soundsOf } from "../src/game/mystery";
import { evening, night } from "./detective";

let e: Awaited<ReturnType<typeof evening>>;
beforeAll(async () => { e = await evening(); }, 60_000);
const nights = (level: number, count: number, from = 1) => Array.from({ length: count }, (_, i) => night(e, from + i * 37, level));

describe("the evening on tape", () => {
  it("has every train in the order of its stops", () => {
    expect(e.tape.runs.length).toBeGreaterThan(300);
    for (const r of e.tape.runs) for (let i = 1; i < r.calls.length; i++) expect(r.calls[i].at).toBeGreaterThan(r.calls[i - 1].at);
  });
});

describe("a night", () => {
  it("is never the same as another one", () => {
    const all = nights(3, 40), key = (f: (n: (typeof all)[0]) => string) => new Set(all.map(f)).size;
    expect(key((n) => n.mystery.stops.map((s) => s.cam).join())).toBe(40);
    expect(key((n) => n.mystery.hideouts[n.mystery.hideout].name)).toBeGreaterThan(25);
    expect(key((n) => n.mystery.culprit)).toBeGreaterThan(4);
  });
  it("is the same again with the same number", () => { expect(JSON.stringify(night(e, 5, 2).mystery.stops.map((s) => [s.cam, s.arrive]))).toBe(JSON.stringify(night(e, 5, 2).mystery.stops.map((s) => [s.cam, s.arrive]))); });
  it("makes sense in time, and no place comes twice", () => {
    for (const n of nights(5, 25)) {
      const { stops } = n.mystery; expect(new Set(stops.map((s) => s.cam)).size).toBe(stops.length);
      stops.forEach((s, i) => { expect(s.leave).toBeGreaterThan(s.arrive); if (i) expect(s.arrive).toBeGreaterThan(stops[i - 1].leave); if (s.out.kind === "train") { const run = s.out.run, a = run.calls.findIndex((c) => c.hub === n.cam(s.cam).name), b = run.calls.findIndex((c) => c.hub === n.cam(stops[i + 1].cam).name); expect(a).toBeGreaterThanOrEqual(0); expect(b).toBeGreaterThan(a); } });
    }
  });
  it("leaves only one house that fits every clue", () => {
    for (const n of nights(4, 25)) { const m = n.mystery, h = m.hideouts[m.hideout], fits = m.hideouts.filter((x) => x.way === h.way && x.far === h.far && soundsOf(x).join() === soundsOf(h).join()); expect(fits).toEqual([h]); }
  });
  it.each([1, 2, 3, 4, 5])("can be solved in time on level %i", (level) => {
    for (const n of nights(level, 12, level * 1000)) { solve(n); expect(n.phase).toBe("found"); expect(n.right).toBe(true); expect(n.left).toBeGreaterThan(0); }
  });
  it("ends too late when nobody does anything", () => { const n = night(e, 9, 1); for (let i = 0; i < 200 && n.phase === "search"; i++) n.wait(); expect(n.phase).toBe("late"); });
  it("gets shorter after a wrong house", () => { const n = night(e, 11, 1), dawn = n.dawn, m = n.mystery, wrong = m.hideout ? 0 : 1, last = m.stops[m.stops.length - 1]; n.raid(m.hideout, m.culprit); expect(n.phase).toBe("search"); n.watch(last.cam, slotAt(last.leave)); n.point(last.cam, slotAt(last.leave), "krish"); n.raid(wrong, n.mystery.culprit); expect(n.phase).toBe("search"); expect(n.dawn).toBeLessThan(dawn); expect(n.wrong).toBe(1); });
  it("lets you try the fight again, for time", () => { const n = night(e, 12, 1); solve(n); const now = n.now; n.fought(false); expect(n.phase).toBe("found"); expect(n.now).toBeGreaterThan(now); n.fought(true); expect(n.phase).toBe("home"); });
});

describe("a video", () => {
  it("shows Krish at the right place and time, and nowhere else", () => {
    for (const n of nights(3, 15)) for (const s of n.mystery.stops) for (let slot = slotAt(s.arrive) - 1; slot <= slotAt(s.leave) + 1; slot++) {
      if (slot < 0 || slot > 23) continue; const clip = film(n, s.cam, slot), k = clip.bodies.find((b) => b.who === "krish"), from = slotTime(slot), there = s.arrive < from + SLOT && s.leave > from; expect(!!k).toBe(there); if (!k) continue;
      const at = (t: number) => ((t - from) / SLOT) * LENGTH, mid = at((s.arrive + s.leave) / 2); if (mid >= 0 && mid <= LENGTH) { const p = stand(k, mid)!; expect(Math.abs(p.x)).toBeLessThan(13); expect(p.z).toBeGreaterThan(-3); expect(p.z).toBeLessThan(9); }
      for (let i = 1; i < k.path.length; i++) expect(k.path[i].t).toBeGreaterThanOrEqual(k.path[i - 1].t);
    }
  });
  it("looks the same every time", () => { const n = night(e, 21, 2); expect(film(n, 3, 5)).toEqual(film(n, 3, 5)); });
});
