import { readTime, YOU, type Beat, type Line, type Pick } from "./lines";
import { go, turn, type Actor, type Hud, type Input, type Option } from "./journey";
import type { Story } from "./story";
import type { Point } from "./town";

/** Something that happens in a chapter of a story, on the street like everything else. */
export interface Act { /** Shows the way with the yellow light. */ readonly beacon: boolean; begin(): void; update(dt: number, input: Input): void; options(): [Option | null, Option | null]; press(id: string): boolean; target(): Point; hud(h: Hud): void; camera(): { from: Point & { y: number }; to: Point & { y: number } } | null }

/** People talk on the footpath, and now and then the player decides something. */
export class Scene implements Act {
  readonly beacon = false; private readonly queue: Beat[]; private left = 0; private picks: [Pick, Pick] | null = null; private lock = 0.6; private readonly spot: Point & { angle: number };
  constructor(private readonly game: Story, private readonly people: Actor[], beats: Beat[], private readonly random: () => number) { this.queue = [...beats]; const w = game.work; this.spot = game.town.kerb(w.x, w.z); }
  /** Where everybody stands: next to each other along the footpath, a little way from the player. */
  static places(at: Point & { angle: number }, n: number): Point[] { const c = Math.cos(at.angle), s = Math.sin(at.angle); return Array.from({ length: n }, (_, i) => { const a = 0.075 + Math.floor(i / 2) * 0.06, b = n === 1 ? 0 : (i % 2 ? 1 : -1) * 0.024; return { x: at.x + c * a - s * b, z: at.z + s * a + c * b }; }); }
  begin() {
    const g = this.game, s = this.spot; Object.assign(g, { x: s.x, z: s.z, pace: 0, mode: "act" }); g.heading = g.yaw = s.angle; g.closed = { x: s.x, z: s.z, r: 0.75 };
    Scene.places(s, this.people.length).forEach((p, i) => { const a = this.people[i]; Object.assign(a, p, { pace: 0, pose: a.dog ? 2 : 0 }); a.heading = Math.atan2(g.z - p.z, g.x - p.x); }); this.next();
  }
  private next() {
    const g = this.game, b = this.queue.shift(); this.lock = 0.35; if (!b) { g.closed = null; g.stageDone(); return; }
    if ("ask" in b) { g.saying(b.ask); this.left = Infinity; this.picks = b.picks[0].right !== undefined && this.random() < 0.5 ? [b.picks[1], b.picks[0]] : b.picks; } else { this.picks = null; this.left = readTime(b); g.saying(b); }
  }
  private choose(p: Pick) { const g = this.game; g.picked(p); this.picks = null; this.queue.unshift({ who: YOU, say: p.say, en: p.en, hi: p.hi }, ...(p.then ?? [])); this.next(); }
  update(dt: number) { this.lock -= dt; this.left -= dt; const g = this.game, who = this.people.find((a) => a.name === g.talk?.who); if (who) g.heading += turn(Math.atan2(who.z - g.z, who.x - g.x) - g.heading) * Math.min(1, dt * 5); if (this.left < 0 && (!g.speaking || this.left < -6)) this.next(); }
  options(): [Option | null, Option | null] { if (this.lock > 0) return [null, null]; const p = this.picks; return p ? [{ id: "first", text: p[0].say, note: p[0].en }, { id: "second", text: p[1].say, note: p[1].en }] : [{ id: "next", text: "Next" }, null]; }
  press(id: string) { if (this.lock > 0) return false; if (id === "next" && !this.picks) this.next(); else if (this.picks && id !== "next") this.choose(this.picks[id === "first" ? 0 : 1]); else return false; return true; }
  target() { return this.spot; }
  hud(h: Hud) { h.task = this.game.work.name; h.deadline = 0; }
  camera() {
    const s = this.spot, r = this.game.town.nearestRoad(s.x, s.z), d = Math.hypot(r.x - s.x, r.z - s.z) || 1, ox = (r.x - s.x) / d, oz = (r.z - s.z) / d, c = Math.cos(s.angle), k = Math.sin(s.angle), n = this.people.length, mid = 0.03 + n * 0.012;
    return { from: { x: s.x + ox * (0.2 + n * 0.015) - c * 0.05, z: s.z + oz * (0.2 + n * 0.015) - k * 0.05, y: 0.095 }, to: { x: s.x + c * mid, z: s.z + k * mid, y: 0.022 } };
  }
}

/** Walks along a flat path of points. Returns whether the end has been reached. */
function follow(a: Actor, path: number[], pace: number, dt: number) { while (path.length > 2 && Math.hypot(path[0] - a.x, path[1] - a.z) < 0.03) path.splice(0, 2); return go(a, { x: path[0], z: path[1] }, pace, dt) < 0.02 && path.length <= 2; }

export const TAIL = { close: 0.32, far: 2.3, /** How far somebody who looks around can see. */ sees: 1.15, lost: 7 };
/** Behind somebody who must not notice it. They stop and look around. Whoever stands still then is only one more person on the footpath. */
export class Tail implements Act {
  readonly beacon = false; /** From 0 to 100. */ doubt = 0; /** Looks around, for this long. */ looks = 0; private soon = 6; private gone = 0; private readonly path: number[]; private told = false; private worst = 0; /** Turns before looking, as a warning. */ warn = 0;
  constructor(private readonly game: Story, readonly who: Actor, to: Point, private readonly lines: Line[], private readonly random: () => number) { this.path = game.town.way(game, to, null, 0); }
  begin() {
    const g = this.game, a = this.who, p = this.path; let left = 0.75, x = g.x, z = g.z; g.mode = "walk"; while (p.length > 2 && left > 0) { const l = Math.hypot(p[0] - x, p[1] - z); if (l > left) { x += ((p[0] - x) / l) * left; z += ((p[1] - z) / l) * left; break; } left -= l; x = p[0]; z = p[1]; p.splice(0, 2); }
    Object.assign(a, { x, z, pose: 0 }); g.heading = g.yaw = Math.atan2(z - g.z, x - g.x); g.saying(this.lines[0], 4);
  }
  private get away() { return Math.hypot(this.who.x - this.game.x, this.who.z - this.game.z); }
  update(dt: number) {
    const g = this.game, a = this.who, d = this.away; let more = -3.5;
    if (this.looks > 0) { this.looks -= dt; a.pace = 0; a.heading += turn(Math.atan2(g.z - a.z, g.x - a.x) - a.heading) * Math.min(1, dt * 7); if (d < TAIL.sees && g.pace > 0.03) more = 62 * (1.25 - d / TAIL.sees); if (this.looks <= 0) this.soon = 5 + this.random() * 5; }
    else if (this.warn > 0) { this.warn -= dt; a.pace = 0; if (this.warn <= 0) { this.looks = 1.5 + this.random() * 0.8; g.saying(this.lines[1 + Math.floor(this.random() * (this.lines.length - 1))], 2.4); } }
    else { if ((this.soon -= dt) < 0) this.warn = 0.65; if (follow(a, this.path, d > 1.5 ? 0.11 : 0.165, dt)) { if (d < TAIL.far) { a.pace = 0; if (this.worst > 60) g.clean = false; g.stageDone(); return; } } }
    if (d < TAIL.close) more = Math.max(more, 34); this.doubt = Math.max(0, Math.min(100, this.doubt + more * dt)); this.worst = Math.max(this.worst, this.doubt);
    this.gone = d > TAIL.far ? this.gone + dt : 0; if (this.gone > 1.5 && !this.told) { this.told = true; g.say("You are losing them. Faster!", 3); } if (!this.gone) this.told = false;
    if (this.doubt >= 100) g.fail("They saw you."); else if (this.gone > TAIL.lost) g.fail("You lost them in the crowd.");
  }
  options(): [Option | null, Option | null] { return [null, null]; }
  press() { return false; }
  target() { return this.who; }
  hud(h: Hud) { h.task = `Follow ${this.who.name}`; h.far = this.looks > 0 || this.warn > 0 ? "Stand still!" : this.away < TAIL.close * 1.3 ? "Too close" : `${Math.round(this.away * 100)} m behind`; h.watch = { name: "Suspicion", value: this.doubt, warn: this.looks > 0 || this.warn > 0 || this.doubt > 60 }; }
  camera() { return null; }
}

const GRAB = 0.055;
/** On foot, with people behind. They follow the same way as the player, never through a wall. */
export class Escape implements Act {
  readonly beacon = true; private readonly trail: Point[] = []; private readonly down = new Map<Actor, number>(); private cool = 0; private held = 0; private t = 0; private talk = 3; grabs = 0; private readonly at = new Map<Actor, number>();
  constructor(private readonly game: Story, readonly people: Actor[], private readonly to: Point, private readonly lines: Line[], private readonly random: () => number) {}
  begin() {
    const g = this.game, p = g.town.way(g, this.to, null, 0), a = Math.atan2((p[3] ?? this.to.z) - g.z, (p[2] ?? this.to.x) - g.x); g.mode = "walk"; g.energy = 100; g.heading = g.yaw = a;
    this.people.forEach((x, i) => { const back = 0.8 + i * 0.12, q = g.town.kerb(g.x - Math.cos(a) * back, g.z - Math.sin(a) * back); Object.assign(x, { x: q.x, z: q.z, pose: 0 }); this.at.set(x, 0); }); this.trail.push({ x: g.x, z: g.z }); g.saying(this.lines[0], 3);
  }
  private get near() { let best: Actor | null = null, d = Infinity; for (const a of this.people) { if ((this.down.get(a) ?? 0) > 0) continue; const e = Math.hypot(a.x - this.game.x, a.z - this.game.z); if (e < d) { d = e; best = a; } } return { who: best, d }; }
  update(dt: number) {
    const g = this.game, last = this.trail.at(-1)!; this.t += dt; this.cool = Math.max(0, this.cool - dt); if (Math.hypot(g.x - last.x, g.z - last.z) > 0.05) this.trail.push({ x: g.x, z: g.z });
    if (this.t > 1.5) for (const [i, a] of this.people.entries()) { // a small head start
      const down = this.down.get(a) ?? 0; if (down > 0) { this.down.set(a, down - dt); a.pose = down - dt > 0 ? 4 : 0; a.pace = 0; continue; }
      let k = this.at.get(a)!; while (k < this.trail.length - 1 && Math.hypot(this.trail[k].x - a.x, this.trail[k].z - a.z) < 0.04) k++; this.at.set(a, k);
      const d = Math.hypot(a.x - g.x, a.z - g.z), pace = (0.335 - i * 0.022) * (this.t > 26 ? 0.82 : 1); if (d > GRAB) go(a, d < 0.16 ? g : this.trail[k], pace, dt); else a.pace = 0;
    }
    const { d } = this.near; if (d < GRAB + 0.012) { this.held += dt; if (this.held > 0.9) { this.grabs++; g.clean = false; this.held = 0; g.fail("They got you."); return; } } else this.held = Math.max(0, this.held - dt * 2);
    if ((this.talk -= dt) < 0) { this.talk = 6 + this.random() * 4; g.saying(this.lines[1 + Math.floor(this.random() * (this.lines.length - 1))], 2.4); }
    if (Math.hypot(this.to.x - g.x, this.to.z - g.z) < 0.22) { for (const a of this.people) a.pace = 0; g.stageDone(); }
  }
  options(): [Option | null, Option | null] { return [this.near.d < 0.15 ? { id: "shove", text: "Dhakka maar!", note: "Push them away", off: this.cool > 0 ? "Catch your breath" : undefined } : null, null]; }
  press(id: string) { const n = this.near; if (id !== "shove" || this.cool > 0 || !n.who || n.d >= 0.15) return false; this.down.set(n.who, 2.6); this.cool = 3.2; this.held = 0; this.game.noises.push("hit"); this.game.energy = Math.max(0, this.game.energy - 8); return true; }
  target() { return this.to; }
  hud(h: Hud) { const d = this.near.d; h.task = `Run to ${this.game.work.name}!`; h.watch = { name: this.held > 0 ? "Push them away!" : "They are behind you", value: Math.max(0, Math.min(100, (1 - d / 0.9) * 100)), warn: d < 0.2 }; h.deadline = -1; }
  camera() { return null; }
}
