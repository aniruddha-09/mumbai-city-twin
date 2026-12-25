import { fare, invent, slotAt, type Atlas, type Mystery, type Wish } from "./mystery";
import { Night } from "./night";
import type { Recording } from "./recording";

/** Plays a night with a clear head. It only uses what the game has told, and what can be seen on the videos. blind is how often it overlooks him. */
export function solve(n: Night, blind = 0, random = () => 0.5) {
  const m = n.mystery, { atlas } = n; let looked = false;
  /** Watches one video, or phones somebody when the camera is dead. */
  const look = (cam: number, slot: number) => { if (slot < 0 || slot > 23) return; if (!n.watch(cam, slot)) { n.phone(cam, slot); return; } if (n.visit(cam, slot) && random() >= blind) { n.point(cam, slot, "krish"); looked = true; } };
  const knows = (i: number, what: "came" | "went") => n.seen.some((s) => s.stop === i && s[what]), stopAt = (cam: number) => m.stops.findIndex((s) => s.cam === cam);
  /** Stays with one camera until he leaves. */
  const stay = (cam: number, slot: number) => { for (let k = slot; k < slot + 3 && !knows(stopAt(cam), "went") && n.phase === "search"; k++) look(cam, k); };
  for (const d of [0, 1, -1, 2]) for (const c of m.first) if (!knows(0, "came") && !knows(0, "went")) { const p = n.cam(c); look(c, slotAt(n.leftHome + Math.hypot(p.x - atlas.home.x, p.z - atlas.home.z) * 20) + d); }
  if (n.seen.length) stay(m.stops[0].cam, slotAt(m.stops[0].arrive));
  const ask = (cam: number) => { const free = () => n.helpers.filter((h) => !h.busy).sort((a, b) => n.ride(a, n.cam(cam)) - n.ride(b, n.cam(cam))); while (!free().length && n.phase === "search") n.wait(); if (!n.asked.has(cam)) n.send(free()[0]?.name ?? "", cam); while (!n.asked.has(cam) && n.phase === "search") n.wait(); if (n.canProve(cam)) n.prove(cam); };
  for (let i = 0; i < m.stops.length - 1 && n.phase === "search"; i++) {
    const s = m.stops[i], out = s.out; if (!knows(i, "went")) return n; let next = -1, slot = 0;
    if (out.kind === "train") {
      const from = n.cam(s.cam), begin = out.run.calls.findIndex((c) => c.hub === from.name), told = n.notes.some((x) => x.cam === s.cam && x.text.includes("tickets")) ? fare(Math.hypot(n.cam(out.to).x - from.x, n.cam(out.to).z - from.z)) : null;
      for (const c of out.run.calls.slice(begin + 1)) { if (n.phase !== "search") return n; const cam = atlas.cams.find((x) => x.station && x.name === c.hub)!; if (told && fare(Math.hypot(cam.x - from.x, cam.z - from.z)) !== told) continue; look(cam.id, slotAt(c.at)); if (knows(i + 1, "came")) { next = cam.id; slot = slotAt(c.at); break; } }
    } else if (out.kind === "road") {
      if (!n.plates.includes(out.vehicle)) ask(s.cam); if (!n.plates.includes(out.vehicle)) return n; n.search(out.vehicle.plate); const found = () => n.notes.find((x) => x.who === "Traffic police" && x.text.startsWith(out.vehicle.plate)); while (!found() && n.phase === "search") n.wait(); next = found()?.cam ?? -1; slot = found()?.slot ?? 0; if (next >= 0) look(next, slot);
    }
    if (next < 0 || stopAt(next) !== i + 1) return n; stay(next, slot);
  }
  const end = n.trailEnd; if (!end) return n; ask(end.cam); while (!n.sounds && n.phase === "search") n.wait();
  const fits = m.hideouts.map((h, i) => ({ h, i })).filter(({ h }) => end.out.kind === "walk" && h.way === end.out.way && (!n.distance || h.far === end.out.far) && h.near.join() === n.sounds!.join());
  for (const { i } of fits) if (n.phase === "search") n.raid(i, looked ? m.culprit : m.suspects[0].id); return n;
}

/** Minutes that must be left when nobody makes a mistake. */
const SPARE = 35;
/** A new night. It is played once in secret first, and one that cannot be solved in time is thrown away. */
export function newNight(seed: number, level: number, atlas: Atlas, tape: Recording, areas: string[], college: { x: number; z: number }, wish: Wish & { /** Friends who do not come, and whether the dogs do. */ without?: string[]; noDogs?: boolean } = {}) {
  const make = (m: Mystery) => { const n = new Night(m, atlas, tape, areas, college); n.noDogs = !!wish.noDogs; for (const w of wish.without ?? []) { const i = n.helpers.findIndex((h) => h.name === w); if (i >= 0) n.helpers.splice(i, 1); } return n; }; for (let k = 0; ; k++) { const m = invent(seed + k * 100003, level, atlas, tape, wish), trial = solve(make(m)); if (k > 60 || (trial.phase === "found" && trial.left > SPARE * 60)) return make(m); }
}
