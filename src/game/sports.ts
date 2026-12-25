import { Carrom } from "./carrom";
import type { Actor, Hud, Input, Noise, Option } from "./journey";
import { COURT, lane, POOL, TENNIS, THINGS, type Lot } from "./lots";
import type { Point } from "./town";

type Shot = { from: Point & { y: number }; to: Point & { y: number } };
/** What a game needs from the one who plays it. */
export type Host = Point & { heading: number; yaw: number; pace: number; stride: number; height: number; energy: number; arms: [number, number] | null; lean: number; fallen: boolean; sitting: boolean; fitness: number; ball: (Point & { y: number }) | null; noises: Noise[] };
/** A game at the club or in the gym. */
export interface Sport { readonly kind: "swim" | "rally" | "carrom" | "dance" | "gym"; readonly id: string; /** The end, and how it went. */ over: { won: boolean; text: string } | null; /** Where the mark of the timing bar is, or null for no bar. */ meter: number | null; begin(): void; update(dt: number, input: Input): void; options(): [Option | null, Option | null]; press(id: string): boolean; hud(h: Hud): void; camera(): Shot | null }
const three = (left: number) => (left > 0 ? String(Math.min(3, Math.ceil(left))) : left > -0.7 ? "Go!" : "");

/** Two lengths of the pool. Left arm, right arm, never the same one twice. */
export class Swim implements Sport {
  readonly kind = "swim"; readonly id = "swim"; over: Sport["over"] = null; readonly meter = null; private count = 3; readonly at: number[]; private readonly speed: number[]; private last = ""; private since = 9; private readonly best: number[]; private time = 0; private readonly length = POOL.v1 - POOL.v0 - 0.1; private readonly mine: number;
  constructor(private readonly g: Host, private readonly lot: Lot, readonly rivals: Actor[], random: () => number) { this.mine = Math.min(rivals.length, 3); this.at = [0, ...rivals.map(() => 0)]; this.speed = this.at.map(() => 0); this.best = rivals.map((_, i) => 0.118 + i * 0.008 + random() * 0.01); }
  private readonly laneOf = (i: number) => (i === 0 ? this.mine : i - 1 < this.mine ? i - 1 : i) + 2;
  /** Along the pool for a distance swum, and the way it goes. */
  private place(d: number, i: number) { const back = d > this.length, on = back ? 2 * this.length - d : d; return { v: POOL.v1 - 0.05 - on, u: lane(this.laneOf(i)), back }; }
  begin() { this.put(); }
  private put() {
    const { g, lot } = this; this.at.forEach((d, i) => { const q = this.place(d, i), p = lot.at(q.v, q.u), w = lot.angle + (q.back ? 0 : Math.PI), swim = d > 0 && d < this.length * 2, phase = d * 46; if (i) { const a = this.rivals[i - 1]; Object.assign(a, { ...p, heading: w, pace: 0, pose: 0, y: swim ? -0.001 : 0.006, lean: swim ? -1.42 : -0.35, arms: swim ? [phase, phase + Math.PI] : [2.6, 2.6] }); } else Object.assign(g, { ...p, heading: w, yaw: w, height: swim ? -0.004 : 0.003, lean: swim ? -1.42 : -0.35, arms: swim ? [phase, phase + Math.PI] : [2.6, 2.6], pace: 0 }); });
  }
  update(dt: number) {
    const was = this.count; this.count -= dt; if (was > 0 && this.count <= 0) this.g.noises.push("whistle"); if (this.over || this.count > 0) return; this.time += dt; this.since += dt; const end = this.length * 2;
    this.speed[0] *= Math.exp(-1.7 * dt); this.at.forEach((d, i) => { if (i) { const w = this.best[i - 1] * (1 + Math.sin(this.time * 0.7 + i * 2) * 0.08) + (this.at[0] - d > 0.5 ? 0.012 : 0); this.speed[i] += (w - this.speed[i]) * Math.min(1, dt * 1.5); } this.at[i] = Math.min(end, d + this.speed[i] * dt); });
    if (this.at[0] >= end || this.at.filter((d, i) => i && d >= end).length === this.rivals.length) { const place = 1 + this.at.filter((d, i) => i && d > this.at[0] - (this.at[0] >= end ? 0.0001 : 0)).length, names = ["first", "second", "third", "fourth", "last"]; this.over = { won: place === 1, text: `You came ${names[place - 1]} in ${this.time.toFixed(1)} seconds.` }; this.g.noises.push("whistle"); }
    this.put();
  }
  options(): [Option | null, Option | null] { return this.count > 0 ? [null, null] : [{ id: "right", text: "Right arm" }, { id: "left", text: "Left arm" }]; }
  press(id: string) { if (this.count > 0 || this.over) return false; const good = id !== this.last, late = Math.min(1, this.since / 0.16); this.speed[0] = Math.max(0, this.speed[0] + (good ? 0.052 * late * (1 + this.g.fitness * 0.012) : -0.03)); this.last = id; this.since = 0; this.g.noises.push("paper"); return true; }
  get rank() { return 1 + this.at.filter((d, i) => i && d > this.at[0]).length; }
  hud(h: Hud) { h.task = `Swimming race: ${this.count > 0 ? "get ready" : `you are number ${this.rank} of ${this.at.length}`}`; h.far = this.at[0] > this.length ? "Last length" : "First length. Right, left, right, left"; h.big = three(this.count); h.duel = null; }
  camera(): Shot { const q = this.place(this.at[0], 0), k = q.back ? -1 : 1, at = (v: number, u: number, y: number) => ({ ...this.lot.at(v, u), y }); return { from: at(q.v + k * 0.26, q.u - 0.3, 0.25), to: at(q.v - k * 0.14, q.u + 0.03, 0) }; }
}

type Rules = { long: number; stand: number; wide: number; hand: number; net: number; arc: number; time: number; reach: number; run: number; foe: number; /** Bounces on a table this high. */ table: number };
const RULES: Record<"tennis" | "badminton", Rules> = {
  tennis: { long: TENNIS.long, stand: 0.082, wide: 0.052, hand: 0.032, net: 0.028, arc: 0.014, time: 1.05, reach: 0.017, run: 0.11, foe: 0.062, table: 0.022 },
  badminton: { long: COURT.long, stand: 0.135, wide: 0.15, hand: 0.05, net: 0.045, arc: 0.075, time: 1.45, reach: 0.036, run: 0.22, foe: 0.115, table: 0 },
};
export const POINTS = 7;
/** Table tennis and badminton: be where the ball comes down, and hit it when the mark is in the green. */
export class Rally implements Sport {
  readonly kind = "rally"; over: Sport["over"] = null; meter: number | null = 0; score: [number, number] = [0, 0]; private readonly r: Rules; private count = 2.2; private me = 0; private foe = 0; private t = 0; private time = 1; private way: 1 | -1 = 1; private from = 0; private to = 0; private live = false; private wait = 0; private late = 0; private hits = 0; private swing = 0; private swung = 0; private note = ""; private aim = 0; private smashed = false; private serves: 1 | -1 = 1;
  constructor(private readonly g: Host, private readonly lot: Lot, readonly id: "tennis" | "badminton", private readonly v: number, private readonly u: number, readonly rival: Actor, private readonly random: () => number) { this.r = RULES[id]; }
  begin() { this.put(); }
  private put() {
    const { g, lot, r } = this, p = lot.at(this.v + this.me, this.u - r.stand), q = lot.at(this.v + this.foe, this.u + r.stand), hit = (k: number): [number, number] => [0.4, k > 0 ? 2.8 - k * 6 : 1.1]; Object.assign(g, { ...p, heading: lot.out, yaw: lot.out, arms: hit(this.swing), height: 0.004 }); Object.assign(this.rival, { ...q, heading: lot.out + Math.PI, pose: 0, arms: hit(this.swung), y: 0 });
    if (!this.live) { g.ball = { ...lot.at(this.v + (this.serves > 0 ? this.me : this.foe) - this.serves * 0.006, this.u - this.serves * (r.stand - 0.012)), y: r.hand }; return; }
    const k = this.t, out = k > 1 ? (k - 1) * 0.8 : 0, y = !r.table ? r.hand + 4 * r.arc * k * (1 - k) : k < 0.62 ? r.hand + (r.table + 0.002 - r.hand) * (k / 0.62) + 4 * r.arc * (k / 0.62) * (1 - k / 0.62) : r.table + 0.002 + (r.hand - r.table) * ((k - 0.62) / 0.38) + 0.018 * ((k - 0.62) / 0.38) * (1 - (k - 0.62) / 0.38);
    g.ball = { ...lot.at(this.v + this.from + (this.to - this.from) * k, this.u - this.way * (r.stand - 0.012) + this.way * 2 * (r.stand - 0.012) * (k + out * 0.2)), y: Math.max(0.004, y - out * 0.05) };
  }
  private launch(way: 1 | -1, to: number, power: number) { this.way = way; this.from = way > 0 ? this.me : this.foe; this.to = Math.max(-this.r.wide * 0.6, Math.min(this.r.wide * 0.6, to)); this.t = 0; this.time = this.r.time / power; this.live = true; this.smashed = power > 1.3; if (way > 0) this.swing = 0.3; else this.swung = 0.3; this.g.noises.push("hit"); }
  private point(mine: boolean, why: string) {
    this.live = false; this.score[mine ? 0 : 1]++; this.note = why; this.wait = 1.1; this.hits = 0; this.serves = mine ? 1 : -1; if (Math.max(...this.score) >= POINTS) { const won = this.score[0] > this.score[1]; this.over = { won, text: `${won ? "You beat" : "You lost to"} ${this.rival.name}, ${this.score.join(" : ")}.` }; this.g.ball = null; this.meter = null; }
  }
  update(dt: number, input: Input) {
    const was = this.count, { r, g } = this; this.count -= dt; if (was > 0 && this.count <= 0) g.noises.push("whistle"); this.swing = Math.max(0, this.swing - dt); this.swung = Math.max(0, this.swung - dt); if (this.over) return; this.late -= dt; this.aim = input.x;
    // To the right on the screen is against the direction of v.
    const step = -input.x * r.run * dt; this.me = Math.max(-r.wide * 0.8, Math.min(r.wide * 0.8, this.me + step)); g.pace = Math.abs(input.x) > 0.1 ? 0.12 : 0; g.stride += Math.abs(step);
    if (this.count <= 0) {
      if (!this.live) { if ((this.wait -= dt) < 0) { this.note = ""; this.launch(this.serves, (this.random() - 0.5) * r.wide * 0.7, 0.85); } }
      else {
        this.t += dt / this.time; const goal = this.way > 0 ? this.to : 0, left = goal - this.foe, k = Math.sign(left) * Math.min(Math.abs(left), r.foe * dt); this.foe += k; this.rival.pace = Math.abs(k) > 0.0001 ? 0.12 : 0; this.rival.stride += Math.abs(k);
        if (this.way < 0) { // The feet help a little, so that a phone is enough to play.
          if (Math.abs(input.x) < 0.1) { const d = this.to - this.me; this.me += Math.sign(d) * Math.min(Math.abs(d), r.run * 0.34 * dt); }
          if (this.t > 1.17) this.point(false, "Missed it!");
        } else if (this.t >= 1) { const miss = 0.07 + this.hits * 0.008 + (this.smashed ? 0.3 : 0); if (Math.abs(this.foe - this.to) > r.reach) this.point(true, "What a shot!"); else if (this.random() < miss) this.point(true, "Into the net!"); else { this.hits++; this.foe = this.to; this.launch(-1, (this.random() - 0.5) * r.wide * 1.15, 1 + Math.min(0.35, this.hits * 0.025) + this.random() * 0.12); } }
      }
    }
    this.meter = this.over ? null : this.live && this.way < 0 ? Math.min(1, this.t * 0.8) : 0; this.put();
  }
  options(): [Option | null, Option | null] { return this.count > 0 ? [null, null] : [{ id: "hit", text: "Hit" }, { id: "smash", text: "Smash" }]; }
  press(id: string) {
    if (this.count > 0 || this.over || !this.live || this.way > 0 || this.late > 0) return false; const off = Math.abs(this.t - 1), hard = id === "smash", window = hard ? 0.1 : 0.17; this.swing = 0.3;
    if (this.t < 0.6) { this.late = 0.35; return true; } if (Math.abs(this.me - this.to) > this.r.reach * 1.7 || off > window) { this.late = 0.35; if (off <= window) this.note = "Too far away"; return true; }
    this.launch(1, -this.aim * this.r.wide * 0.6 + (this.random() - 0.5) * this.r.wide * (0.25 + off * 2), hard ? 1.5 : 1.05); return true;
  }
  hud(h: Hud) { h.task = `You ${this.score[0]} : ${this.score[1]} ${this.rival.name}`; h.far = this.note || `First to ${POINTS}. Hit in the green`; h.big = three(this.count); h.meter = "bat"; }
  camera(): Shot { const r = this.r, far = r.table ? 0.13 : 0.24, at = (v: number, u: number, y: number) => ({ ...this.lot.at(v, u), y }); return { from: at(this.v + this.me * 0.5, this.u - r.stand - far, r.table ? 0.155 : 0.17), to: at(this.v, this.u + r.stand * 0.4, r.table ? 0.022 : 0.03) }; }
}

/** The board itself is drawn over the picture. */
export class Board implements Sport {
  readonly kind = "carrom"; readonly id = "carrom"; over: Sport["over"] = null; readonly meter = null; readonly game: Carrom; private heard = 0;
  constructor(private readonly g: Host, private readonly lot: Lot, private readonly v: number, private readonly u: number, readonly rival: Actor, random: () => number) { this.game = new Carrom(random); }
  begin() { const { g, lot } = this; Object.assign(g, { ...lot.at(this.v - 0.036, this.u), heading: lot.angle, yaw: lot.angle, sitting: true, pace: 0, height: -0.008 }); Object.assign(this.rival, { ...lot.at(this.v + 0.036, this.u), heading: lot.angle + Math.PI, pose: 3, pace: 0, y: -0.008 }); }
  update(dt: number) { const c = this.game; c.update(dt); if (c.clicks !== this.heard) { this.heard = c.clicks; this.g.noises.push("hit"); } if (c.won !== null && !this.over) this.over = { won: c.won, text: c.won ? `You beat ${this.rival.name}${c.queen === "me" ? ", with the queen" : ""}.` : `${this.rival.name} cleared the board.` }; }
  options(): [Option | null, Option | null] { return [null, null]; }
  press() { return false; }
  hud(h: Hud) { h.task = `Carrom with ${this.rival.name}`; h.far = this.game.note; }
  camera(): Shot { const at = (v: number, u: number, y: number) => ({ ...this.lot.at(v, u), y }); return { from: at(this.v - 0.02, this.u - 0.16, 0.15), to: at(this.v, this.u, 0.02) }; }
}

export type Note = { at: number; lane: 0 | 1 | 2 | 3; done: "" | "perfect" | "good" | "miss" };
export const DANCE = { bpm: 116, beats: 72, travel: 1.7, perfect: 0.09, good: 0.19 };
/** Arrows on the beat. */
export class Dance implements Sport {
  readonly kind = "dance"; readonly id = "dance"; over: Sport["over"] = null; readonly meter = null; time = -3; readonly notes: Note[] = []; combo = 0; most = 0; points = 0; word = ""; private pose: [number, number] = [0.4, 0.4]; private spin = 0;
  constructor(private readonly g: Host, private readonly lot: Lot, private readonly v: number, private readonly u: number, random: () => number) {
    const beat = 60 / DANCE.bpm; let last = 0; for (let i = 0; i < DANCE.beats; i++) { const part = i / DANCE.beats; if (part < 0.25 && i % 2) continue; const add = (t: number) => { let l = Math.floor(random() * 4); if (l === last) l = (l + 1) % 4; last = l; this.notes.push({ at: t, lane: l as Note["lane"], done: "" }); }; add(i * beat); if (part > 0.5 && random() < 0.3) add((i + 0.5) * beat); }
  }
  begin() { this.put(); }
  private put() { const { g } = this; Object.assign(g, { ...this.lot.at(this.v, this.u), heading: this.lot.out + Math.PI + this.spin, yaw: this.lot.out + Math.PI, arms: this.pose, height: 0.004 + Math.max(0, Math.sin(this.time * ((DANCE.bpm / 60) * Math.PI * 2))) * 0.0025, pace: 0 }); }
  update(dt: number) {
    if (this.over) return; this.time += dt; this.spin *= Math.exp(-4 * dt); for (const n of this.notes) if (!n.done && this.time - n.at > DANCE.good) { n.done = "miss"; this.combo = 0; this.word = "Miss"; } this.put();
    if (this.time > this.notes.at(-1)!.at + 1) { const all = Math.round((this.points / (this.notes.length * 100)) * 100); this.over = { won: all >= 65, text: `${all}% on the beat, ${this.most} in a row.` }; }
  }
  step(lane: number) {
    const n = this.notes.find((x) => !x.done && x.lane === lane && Math.abs(x.at - this.time) <= DANCE.good); this.pose = ([[2.8, 0.5], [1.2, 1.2], [3, 3], [0.5, 2.8]] as [number, number][])[lane]; this.spin = [0.7, 0, 0, -0.7][lane]; if (!n) { this.combo = 0; this.word = "Early!"; return; }
    n.done = Math.abs(n.at - this.time) <= DANCE.perfect ? "perfect" : "good"; this.points += n.done === "perfect" ? 100 : 65; this.combo++; this.most = Math.max(this.most, this.combo); this.word = n.done === "perfect" ? (this.combo > 9 ? "Aag laga di!" : "Perfect!") : "Good"; if (this.combo % 12 === 0) this.spin = Math.PI * 2;
  }
  options(): [Option | null, Option | null] { return [null, null]; }
  press(id: string) { if (!id.startsWith("step:") || this.over) return false; this.step(Number(id.slice(5))); return true; }
  hud(h: Hud) { h.task = `Dance floor: ${this.combo > 2 ? `${this.combo} in a row` : "hit the arrows on the beat"}`; h.far = this.word; h.big = this.time < 0 ? three(-this.time) : ""; }
  camera(): Shot { const a = Math.sin(this.time * 0.25) * 0.16, at = (v: number, u: number, y: number) => ({ ...this.lot.at(v, u), y }); return { from: at(this.v + a, this.u - 0.27, 0.15), to: at(this.v, this.u + 0.06, 0.035) }; }
}

export const REPS = 8;
/** Lifting is about the right moment, the treadmill about a steady pace. */
export class Gym implements Sport {
  readonly kind = "gym"; over: Sport["over"] = null; meter: number | null = 0; reps = 0; failed = 0; private count = 2; private t = 0; private push = 0; private held = 0; private last = ""; private note = "";
  constructor(private readonly g: Host, private readonly lot: Lot, readonly id: "bench" | "rack" | "mill") {}
  begin() { this.put(); }
  private put() {
    const { g, lot, id } = this, k = this.push > 0 ? 1 : 0, at = id === "bench" ? { v: THINGS.bench.v, u: THINGS.bench.u + 0.08 } : id === "mill" ? { v: THINGS.mill.v, u: THINGS.mill.u + 0.1 } : { v: THINGS.rack.v, u: 0.68 };
    if (id === "bench") Object.assign(g, { ...lot.at(at.v, at.u - 0.02), heading: lot.out + Math.PI, yaw: lot.out, fallen: true, height: 0.017, arms: [1.55 - (1 - k) * 0.9, 1.55 - (1 - k) * 0.9] }); else if (id === "mill") { Object.assign(g, { ...lot.at(at.v, at.u), heading: lot.out, yaw: lot.out, height: 0.01, pace: 0.05 + this.t * 0.4 }); g.stride += this.t * 0.012; } else Object.assign(g, { ...lot.at(at.v, at.u), heading: lot.out + Math.PI, yaw: lot.out, arms: k ? [2.7, 2.7] : [0.3, 0.3], height: 0.004 });
  }
  update(dt: number) {
    this.count -= dt; if (this.over) return; this.push -= dt; if (this.count > 0) { this.put(); return; }
    if (this.id === "mill") { this.t = Math.max(0, this.t - dt * 0.42); if (this.t > 0.6 && this.t < 0.94) this.held += dt; this.failed += dt; this.note = this.t < 0.6 ? "Faster!" : this.t > 0.94 ? "Slow down!" : "That is the pace"; if (this.held >= 12) this.end(true, "Twelve seconds at full pace."); else if (this.failed > 32) this.end(false, "The belt was faster than you."); }
    else { this.t += dt * (0.55 + this.reps * 0.055); if (this.t > 1) { this.t = 0; } } this.meter = this.over ? null : this.t; this.put();
  }
  private end(won: boolean, text: string) { this.over = { won, text }; this.meter = null; }
  options(): [Option | null, Option | null] { return this.count > 0 ? [null, null] : this.id === "mill" ? [{ id: "right", text: "Right foot" }, { id: "left", text: "Left foot" }] : [{ id: "lift", text: "Push!" }, null]; }
  press(id: string) {
    if (this.over || this.count > 0) return false; if (this.id === "mill") { if (id !== this.last) this.t = Math.min(1, this.t + 0.085); this.last = id; return true; }
    if (this.push > 0) return true; const good = this.t > 0.6 && this.t < 0.97, best = this.t > 0.68 && this.t < 0.92; if (good) { this.reps++; this.push = 0.45; this.note = best ? "Clean!" : "Just about"; this.g.noises.push("thud"); } else { this.failed++; this.note = "Too early"; } this.t = 0; if (this.reps >= REPS) this.end(true, `${REPS} reps${this.failed ? "" : ", not one of them wasted"}.`); else if (this.failed >= 5) this.end(false, "Arms gone. Rest, and try again."); return true;
  }
  hud(h: Hud) { h.task = this.id === "mill" ? `Treadmill: ${Math.max(0, Math.ceil(12 - this.held))} seconds in the green` : `${this.id === "bench" ? "Bench press" : "Dumbbells"}: ${this.reps} of ${REPS}`; h.far = this.note; h.big = three(this.count); h.meter = "beat"; }
  camera(): Shot { const t = THINGS[this.id], at = (v: number, u: number, y: number) => ({ ...this.lot.at(v, u), y }), s = t.v > 0 ? -1 : 1; return { from: at(t.v + s * 0.2, t.u - 0.2, 0.13), to: at(t.v, t.u + 0.04, 0.03) }; }
}
