import { ANGRY, FIRST, LAST, MY_CLASS, RACE, SCOLDING, SIR, SORE, STOREYS, TALKS } from "../data/college";
import { box, END, FRONT, HALL, HIGH, seat, STATUE, type Campus, type Local } from "./campus";
import { Cricket } from "./cricket";
import { go, type Actor, type Input } from "./journey";
import type { Story } from "./story";
import type { Point } from "./town";

/** The middle of the cricket ground. */
export const CRICKET = { u: -0.79, v: 0.72 };
export type Student = Actor & { floor: number; shirt: string; trousers: string; place: "seat" | "hall" | "garden"; way: 1 | -1; speed: number; lane: number; wait: number; runner: boolean };
/** Two people hitting each other. Both start at 100. */
export type Fight = { foe: Actor; mine: number; theirs: number; phase: "start" | "on" | "sir"; t: number; next: number; warn: boolean; guard: number; stun: number; cool: number; swing: number; blow: number; fist: 0 | 1; crowd: Actor[]; from: Point };
export type Race = { at: number; foe: number; count: number };
type Walk = { who: Actor; path: Point[]; pace: number; then: () => void };

const SHIRTS = ["#d9534f", "#4f86c6", "#f2b134", "#6aa84f", "#8e6bbf", "#e8e4da", "#3aa6a0", "#e07b39", "#c2457a", "#2f3e55"], TROUSERS = ["#2f3540", "#37507a", "#5b4a3c", "#20242b"];
const CLOSE = 0.075, MID = (HALL[0] + HALL[1]) / 2, HERE = { u: -0.5, v: -0.5 }, LAPS = 2, SHOUTS = ["Fight! Fight! Fight!", "Come fast, there is a fight!", "Leave it, yaar!", "Someone stop them!", "Sir is coming, run!"];
/** Round the garden: past the porch, and round the statue. */
const COURSE: Local[] = [{ u: -0.55, v: 0.02 }, { u: -0.62, v: 0.3 }, { u: -0.95, v: 0.27 }, { u: -1.1, v: 0 }, { u: -0.95, v: -0.28 }, HERE];
const off = (a: Local, b: Local) => Math.hypot(a.u - b.u, a.v - b.v);

/** Everybody in the college who is not in the story: where they are, and what happens when the player talks to them, hits them or races them. */
export class CampusLife {
  readonly students: Student[] = []; readonly cricket: Cricket; /** Names of the boys on the ground. */ readonly boys: string[]; fight: Fight | null = null; race: Race | null = null; fights = 0; raced: "" | "won" | "lost" = ""; played: "" | "won" | "lost" | "tied" = "";
  private readonly homes = new Map<Actor, { x: number; z: number; heading: number; pose: Actor["pose"] }>(); private readonly walks: Walk[] = []; private readonly sore = new Set<Actor>(); private sirAt: (Point & { heading: number; floor?: number; y?: number }) | null = null; private now = 0; private topic = 0; private shout = 0;

  constructor(readonly campus: Campus, private readonly game: Story, private readonly random: () => number) {
    this.cricket = new Cricket(random); const names = new Set<string>(), pick = <T>(l: T[]) => l[Math.floor(random() * l.length)], name = () => { let n = ""; do n = `${pick(FIRST)} ${pick(LAST)}`; while (names.has(n)); names.add(n); return n; };
    this.topic = Math.floor(random() * TALKS.length); this.boys = Array.from({ length: 8 }, () => pick(FIRST));
    const add = (place: Student["place"], p: Local, floor: number, heading: number, pose: Actor["pose"] = 0) => { const s: Student = { ...campus.world(p), name: name(), dog: false, heading: campus.ground.out + heading, pace: 0, stride: random() * 9, pose, ball: false, y: floor * HIGH, floor, place, shirt: pick(SHIRTS), trousers: pick(TROUSERS), way: random() < 0.5 ? 1 : -1, speed: 0.05 + random() * 0.035, lane: p.u, wait: 0, runner: false }; this.students.push(s); return s; };
    STOREYS.forEach((s, f) => {
      s.rooms.forEach((r, i) => { if (r.kind !== "class" || (f === MY_CLASS.floor && i === MY_CLASS.room)) return; const b = box(i); for (let k = 0; k < 16; k++) if (random() < 0.55) add("seat", seat(b, k), f, (Math.PI / 2) * b.toward, 3); });
      for (let i = 0; i < 10; i++) { const w = add("hall", { u: 0.11, v: (random() * 2 - 1) * (END - 0.1) }, f, 0); w.lane = w.way > 0 ? 0.055 + random() * 0.035 : 0.13 + random() * 0.035; Object.assign(w, campus.world({ u: w.lane, v: campus.local(w).v })); }
    });
    // In the garden people stand together in twos and threes, and some walk about.
    for (const [u, v, n] of [[-0.62, -0.2, 2], [-1.02, 0.44, 3], [-0.72, -0.62, 3], [-1, -0.62, 2], [-0.45, 0.72, 2]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + u * 9; add("garden", { u: u + Math.cos(a) * 0.026, v: v + Math.sin(a) * 0.026 }, 0, a + Math.PI); }
    for (let i = 0; i < 4; i++) { const w = add("garden", { u: [-0.44, -0.46, -0.6, -1.15][i], v: (random() * 2 - 1) * 0.5 }, 0, 0); w.wait = -1; }
    const r = add("garden", HERE, 0, Math.PI / 2); r.runner = true; r.shirt = "#e0322f"; r.trousers = "#20242b";
  }
  get runner() { return this.students.at(-1)!; }
  private outside(a: Point) { return !this.campus.inside(this.campus.local(a)); }
  /** Where a man on the cricket ground is in the city. */
  spot(m: { x: number; y: number }): Point { return this.campus.world({ u: CRICKET.u + m.x, v: CRICKET.v + m.y }); }
  get onGround() { const p = this.campus.local(this.game); return Math.hypot(p.u - CRICKET.u, p.v - CRICKET.v) < 0.33; }

  /** The nearest person who can be talked to. */
  near(): Actor | null {
    const g = this.game, inside = g.indoors, floor = this.campus.floor; let best: Actor | null = null, least = CLOSE;
    const look = (a: Actor) => { const d = Math.hypot(a.x - g.x, a.z - g.z); if (d < least && !this.walks.some((w) => w.who === a) && !g.walking(a)) { least = d; best = a; } };
    for (const s of this.students) if (Math.abs(s.x - g.x) < CLOSE && (inside ? s.floor === floor : true) && this.outside(s) !== inside) look(s); if (inside) for (const a of g.cast) if (a.floor === floor) look(a); return best;
  }

  // ---- Talking -----------------------------------------------------------------------------------------------------

  talk(a: Actor) {
    const g = this.game; if (this.sore.has(a)) { g.say(`${a.name}: ${SORE[Math.floor(this.random() * SORE.length)]}`, 2.5); return; }
    g.begin("talk"); this.face(a); const done = () => g.back();
    if (a === this.runner) { g.speak(a.name, RACE.ask); g.choose(["Two rounds. Go!", "Not now"], (yes) => { if (yes) this.ready(); else { g.speak(a.name, "Scared? I am here all day."); g.after(1.8, done); } }); return; }
    if (a.name === SIR) { g.ask1({ who: SIR, text: "Any doubt from today's NLP lecture?", replies: ["What comes in the exam?", "No sir, all clear"], then: ["Everything. Also what I did not teach.", "Good. Then you explain it tomorrow, at the board."] }, done); return; }
    g.ask1({ who: a.name, ...TALKS[this.topic++ % TALKS.length] }, done);
  }
  private face(a: Actor) { const g = this.game; g.heading = Math.atan2(a.z - g.z, a.x - g.x); g.yaw = g.heading + 0.5; g.pace = 0; if (a.pose === 0) a.heading = g.heading + Math.PI; a.pace = 0; if ("wait" in a) (a as Student).wait = (a as Student).wait < 0 ? -1 : 9; }

  // ---- A quarrel ---------------------------------------------------------------------------------------------------

  hit(foe: Actor) {
    const g = this.game, c = this.campus; g.begin("fight"); this.fights++; this.keep(foe); this.face(foe); foe.pose = 0; const p = c.slide(g, { x: g.x + Math.cos(g.heading) * 0.044, z: g.z + Math.sin(g.heading) * 0.044 }), d = Math.hypot(p.x - g.x, p.z - g.z);
    if (d > 0.03) { foe.x = p.x; foe.z = p.z; } else { foe.x = g.x + Math.cos(g.heading) * 0.03; foe.z = g.z + Math.sin(g.heading) * 0.03; }
    this.fight = { foe, mine: 100, theirs: 88, phase: "start", t: 0, next: 1.3, warn: false, guard: 0, stun: 0, cool: 0, swing: 0.25, blow: 0, fist: 0, crowd: [], from: { x: g.x, z: g.z } }; g.speak(foe.name, ANGRY[Math.floor(this.random() * ANGRY.length)]); this.gather(foe);
  }
  private keep(a: Actor) { if (!this.homes.has(a)) this.homes.set(a, { x: a.x, z: a.z, heading: a.heading, pose: a.pose }); }
  /** Everyone around comes running and stands in a ring. */
  private gather(foe: Actor) {
    const g = this.game, c = this.campus, inside = g.indoors, mid = { x: (g.x + foe.x) / 2, z: (g.z + foe.z) / 2 }, m = c.local(mid), spots: Local[] = [], view = g.ringside(foe).from, open = Math.atan2(view.z - mid.z, view.x - mid.x) - c.ground.out; // nobody stands in front of the camera
    for (const [r, n] of [[0.1, 9], [0.135, 13], [0.17, 17]]) for (let i = 0; i < n; i++) { const a = ((i + (r > 0.12 ? 0.5 : 0)) / n) * Math.PI * 2, q = { u: m.u + Math.cos(a) * r, v: m.v + Math.sin(a) * r }; if (Math.cos(a - open) > 0.72 || c.wall(m, Math.cos(a), Math.sin(a), r + 0.012) < r + 0.01 || c.inside(q) !== inside) continue; const w = c.world(q), s = c.slide(w, w); if (Math.hypot(s.x - w.x, s.z - w.z) < 0.004) spots.push(q); }
    const all: Actor[] = [...this.students.filter((s) => (inside ? s.floor === c.floor && !this.outside(s) : this.outside(s) || (s.floor === 0 && s.place === "hall"))), ...(inside ? g.cast.filter((a) => a.floor === c.floor && a.name !== SIR && !g.walking(a)) : [])].filter((a) => a !== foe && !this.walks.some((w) => w.who === a)); all.sort((a, b) => Math.hypot(a.x - mid.x, a.z - mid.z) - Math.hypot(b.x - mid.x, b.z - mid.z));
    this.fight!.crowd = all.slice(0, spots.length); this.fight!.crowd.forEach((a, i) => { this.keep(a); a.pose = 0; this.walks.push({ who: a, path: this.trail(c.local(a), spots[i]).map((q) => c.world(q)), pace: 0.34 + this.random() * 0.14, then: () => { a.heading = Math.atan2(mid.z - a.z, mid.x - a.x); } }); });
  }
  /** Through the doors from one place on a floor to another. */
  private trail(p: Local, q: Local): Local[] {
    const c = this.campus, a = c.inside(p) ? c.roomAt(p) : -2, b = c.inside(q) ? c.roomAt(q) : -2, out: Local[] = []; if (a === b) return [q];
    if (a >= 0) { const r = box(a); out.push({ u: r.u, v: p.v }, { u: r.u, v: r.door }, { u: MID, v: r.door }); } if (a === -2) out.push({ u: FRONT - 0.05, v: 0 }, { u: MID, v: 0 }); if (b === -2) out.push({ u: MID, v: 0 }, { u: FRONT - 0.05, v: 0 }); if (b >= 0) { const r = box(b); out.push({ u: MID, v: r.door }, { u: r.u, v: r.door }); } return [...out, q];
  }
  /** The two moves in a fight. */
  strike(id: "punch" | "block") {
    const f = this.fight; if (f?.phase !== "on" || f.cool > 0) return false;
    if (id === "block") { f.guard = 0.55; f.cool = 0.7; return true; }
    f.cool = 0.34; f.swing = 0.2; f.fist = f.fist ? 0 : 1; f.theirs = Math.max(0, f.theirs - (f.stun > 0 ? 17 : 8)); f.blow = 0.2; return true;
  }
  private quarrel(dt: number) {
    const f = this.fight!, g = this.game, foe = f.foe, dir = Math.atan2(foe.z - g.z, foe.x - g.x); f.t += dt; for (const k of ["guard", "stun", "cool", "swing", "blow"] as const) f[k] = Math.max(0, f[k] - dt);
    if (f.phase !== "sir") {
      g.heading = dir; foe.heading = dir + Math.PI; g.arms = f.guard ? [2.1, 2.1] : f.swing ? (f.fist ? [1.65, 0.6] : [0.6, 1.65]) : [1 + Math.sin(this.now * 9) * 0.12, 1 - Math.sin(this.now * 9) * 0.12];
      foe.arms = f.stun ? [0.2, -0.2] : f.warn ? [2.7, 0.9] : [1 + Math.sin(this.now * 8) * 0.15, 1.1]; const push = f.blow ? 0.006 : f.swing && !f.fist ? 0 : 0.002 * Math.sin(this.now * 7); foe.lean = f.blow ? 0.3 : 0; foe.stride += push;
      if ((this.shout -= dt) < 0 && f.t > 1.4 && f.crowd.length) { this.shout = 1.9; g.speak(f.crowd[Math.floor(this.random() * f.crowd.length)].name, SHOUTS[Math.floor(this.random() * (SHOUTS.length - (f.t > 9 ? 0 : 1)))]); }
      if (f.phase === "start") { if (f.t > 1) f.phase = "on"; return; }
      if (!f.stun && (f.next -= dt) < 0) {
        if (!f.warn) { f.warn = true; f.next = 0.55; }
        else { f.warn = false; f.next = 0.7 + this.random() * 0.9; if (f.guard) f.stun = 1.1; else { f.mine = Math.max(0, f.mine - 20); g.energy = Math.max(5, g.energy - 6); f.from = { ...f.from }; g.hurt(); } }
      }
      if (f.mine > 0 && f.theirs > 0 && f.t < 22) return;
      f.phase = "sir"; f.t = 0; f.warn = false; if (!f.theirs) foe.pose = 4; else if (!f.mine) g.fallen = true; g.arms = null; foe.arms = null; foe.lean = 0; this.sore.add(foe); g.speak(f.crowd[0]?.name ?? foe.name, "Sir is coming! Run!"); this.sirRuns(); return;
    }
    const sir = g.cast.find((a) => a.name === SIR)!; if (f.t > 1.6) { g.fallen = false; if (foe.pose === 4) foe.pose = 0; }
    if (f.t < 9 && this.walks.some((w) => w.who === sir)) return; if (f.next !== -99) { f.next = -99; f.t = 1.7; sir.heading = Math.atan2(g.z - sir.z, g.x - sir.x); g.speak(SIR, SCOLDING[(this.fights - 1) % SCOLDING.length]); }
    if (f.t > 4.6) this.over();
  }
  /** The teacher comes from as far away as can be seen. */
  private sirRuns() {
    const g = this.game, c = this.campus, sir = g.cast.find((a) => a.name === SIR)!, m = c.local(g); this.sirAt = { x: sir.x, z: sir.z, heading: sir.heading, floor: sir.floor, y: sir.y }; let far = 0, way = 0; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = c.wall(m, Math.cos(a), Math.sin(a), 0.62); if (d > far) { far = d; way = a; } }
    const start = far > 0.1 ? far - 0.03 : 0.07, at = (r: number) => c.world({ u: m.u + Math.cos(way) * r, v: m.v + Math.sin(way) * r }); Object.assign(sir, at(start), { floor: g.indoors ? c.floor : -1, y: c.floor * HIGH, pose: 0 }); this.walks.push({ who: sir, path: [at(Math.min(start, 0.062))], pace: 0.36, then: () => {} });
  }
  private over() {
    const f = this.fight!, g = this.game, won = f.theirs <= 0, sir = g.cast.find((a) => a.name === SIR)!; this.fight = null; g.arms = null; g.fallen = false; for (const a of [...f.crowd, f.foe]) this.home(a); Object.assign(sir, this.sirAt); this.sirAt = null;
    g.back(); g.say(won ? `You beat ${f.foe.name}. Sir has written down your name.` : f.mine > 0 ? "Sir stopped the fight." : `${f.foe.name} beat you. Better to talk next time.`, 5);
  }
  private home(a: Actor) {
    const h = this.homes.get(a); a.arms = null; a.lean = 0; for (let i = this.walks.length - 1; i >= 0; i--) if (this.walks[i].who === a) this.walks.splice(i, 1); if (!h) return; this.homes.delete(a); const c = this.campus;
    this.walks.push({ who: a, path: this.trail(c.local(a), c.local(h)).map((q) => c.world(q)), pace: 0.2, then: () => { a.x = h.x; a.z = h.z; a.heading = h.heading; a.pose = h.pose; a.pace = 0; } });
  }

  // ---- The race ----------------------------------------------------------------------------------------------------

  private ready() { const g = this.game, r = this.runner, c = this.campus; this.race = { at: 0, foe: 0, count: 3.4 }; g.begin("race"); Object.assign(g, c.world({ u: HERE.u - 0.03, v: HERE.v })); Object.assign(r, c.world({ u: HERE.u + 0.03, v: HERE.v })); g.heading = g.yaw = r.heading = c.ground.out + Math.PI / 2; g.energy = Math.max(70, g.energy); }
  /** The next two points of the course. */
  raceWay(): Point[] { const r = this.race!; return [0, 1].map((i) => r.at + i).filter((i) => i < COURSE.length * LAPS).map((i) => this.campus.world(COURSE[i % COURSE.length])); }
  private left(at: number, p: Point) { const me = this.campus.local(p), to = COURSE[at % COURSE.length]; let d = at < COURSE.length * LAPS ? off(me, to) : 0; for (let i = at; i < COURSE.length * LAPS - 1; i++) d += off(COURSE[i % COURSE.length], COURSE[(i + 1) % COURSE.length]); return d; }
  get leading() { const r = this.race!; return this.left(r.at, this.game) <= this.left(r.foe, this.runner); }
  get lap() { return Math.min(LAPS, 1 + Math.floor(this.race!.at / COURSE.length)); }
  private running(dt: number) {
    const r = this.race!, g = this.game, foe = this.runner, c = this.campus, end = COURSE.length * LAPS; if (r.count > 0) { r.count -= dt; if (r.count <= 0) g.mode = "walk"; return; } if (r.count > -1) r.count -= dt;
    const gap = this.left(r.at, g) - this.left(r.foe, foe), pace = 0.375 + Math.max(-0.05, Math.min(0.035, -gap * 0.12)); if (r.foe < end && go(foe, c.world(COURSE[r.foe % COURSE.length]), pace, dt) < 0.03) r.foe++;
    if (r.at < end && off(c.local(g), COURSE[r.at % COURSE.length]) < 0.12) { r.at++; g.refresh(); }
    if (r.at < end && r.foe < end) return; const won = r.at >= end; this.raced = won ? "won" : this.raced || "lost"; this.race = null; foe.pace = 0; g.begin("talk"); g.speak(foe.name, won ? RACE.won : RACE.lost); this.walks.push({ who: foe, path: [c.world(HERE)], pace: 0.2, then: () => { foe.pace = 0; } }); g.after(2.6, () => { g.back(); g.say(won ? "You won the race!" : "You lost the race. Hold Run all the way.", 4); });
  }

  // ---- Every frame -------------------------------------------------------------------------------------------------

  /** Starts a match. Who bats first is tossed. */
  match() { const g = this.game, bat = this.random() < 0.5; g.begin("cricket"); this.cricket.start(bat); }
  update(dt: number, input: Input) {
    const g = this.game, c = this.campus, inside = g.indoors, k = this.cricket; this.now += dt; if (!inside) k.update(dt, { x: k.batting ? input.x : -input.x });
    if (g.mode === "cricket") {
      if (k.on) { const m = k.men[k.me], p = this.spot(m), was = { x: g.x, z: g.z }; g.x = p.x; g.z = p.z; g.heading = c.ground.out + m.face; g.yaw = c.ground.out + (k.batting ? 0 : Math.PI); g.arms = m.arms; g.pace = m.run ? 0.3 : 0; g.stride += Math.hypot(p.x - was.x, p.z - was.z); }
      else { this.played = k.result; const [a, b] = k.runs; g.arms = null; Object.assign(g, c.world({ u: CRICKET.u, v: CRICKET.v - 0.27 })); g.heading = g.yaw = c.ground.out - Math.PI / 2; g.back(); g.matchOver(); g.say(k.result === "won" ? `You won, ${a} to ${b}! They want another match.` : k.result === "lost" ? `You lost, ${a} to ${b}. Ask for another match.` : `A tie, ${a} all!`, 7); }
    }
    for (let i = this.walks.length - 1; i >= 0; i--) { const w = this.walks[i]; if (go(w.who, w.path[0], w.pace, dt) < 0.004) { w.path.shift(); if (!w.path.length) { w.who.pace = 0; this.walks.splice(i, 1); w.then(); } } }
    if (this.fight) { for (const a of this.fight.crowd) if (!a.pace) a.arms = this.fight.phase === "sir" ? null : [2.5 + Math.sin(this.now * 9 + a.stride) * 0.35, 2.5 + Math.cos(this.now * 8 + a.stride) * 0.35]; this.quarrel(dt); } if (this.race) this.running(dt);
    const me = c.local(g);
    for (const s of this.students) {
      if (this.homes.has(s) || s.place === "seat" || s.runner || (s.place === "hall" ? !inside || s.floor !== c.floor : s.wait === 0 || inside)) continue; if (this.walks.some((w) => w.who === s)) continue;
      const p = c.local(s), d = off(p, me); if (d < 0.07 && s.wait >= 0 && s.wait < 3) { s.wait += dt; s.pace = 0; s.heading = Math.atan2(g.z - s.z, g.x - s.x); continue; } if (d > 0.12 && s.wait > 0) s.wait = 0; // stops for a moment for the player
      const most = s.place === "hall" ? END - 0.06 : 0.62; if (Math.abs(p.v) > most) { s.way = p.v > 0 ? -1 : 1; if (s.place === "hall") s.lane = s.way > 0 ? 0.055 + this.random() * 0.035 : 0.13 + this.random() * 0.035; }
      let u = s.lane; if (s.place === "garden" && Math.abs(p.v) < 0.24 && Math.abs(u - STATUE.u) < 0.22) u = STATUE.u + 0.24; go(s, c.world({ u, v: p.v + s.way * 0.05 }), s.speed, dt);
    }
  }
}
