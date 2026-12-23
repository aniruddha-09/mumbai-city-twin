import { INSPECTOR, LINES, RIVALS, THERE } from "../data/matter";
import { go, metres, turn, type Actor, type Hud, type Input, type Option } from "./journey";
import { HALL } from "./society";
import type { Story } from "./story";
import type { Ground, Point } from "./town";

const WITH = ["Krish", "Anand", "Vedant"], PLATE = 6, REACH = 0.078, LONG = 60, WAIT = 15;
/** Places on the ground: away from the road, and to the side. */
export const CART = { f: 0.26, side: -0.36, r: 0.075 }; const TAPRI = { f: 0.2, side: 0, r: 0.095 };
/** One of the two groups. */
export type Fighter = { who: Actor; ours: boolean; hp: number; cool: number; swing: number; stun: number; /** Seconds on the ground. */ down: number; /** Has had enough and runs. */ gone: boolean; /** Got up once already. */ again: boolean; throws: boolean };
export type Fruit = Point & { y: number; dx: number; dz: number; up: number; ours: boolean; kind: number; mine: boolean };
export type Splat = Point & { kind: number; age: number };
/** Where a place on the open ground is. */
export const onGround = (g: Ground, f: number, side: number): Point => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side });

/** A matter at the Malad back road: sticks and fruit against the other group, and then the police all the way to Siddhivinayak. */
export class Matter {
  phase: "talk" | "fight" | "run" | "chase" | "home" | "caught" = "talk"; readonly fighters: Fighter[]; readonly fruit: Fruit[] = []; readonly splats: Splat[] = []; stock = 0; hp = 100; downs = 0; hits = 0; big = "";
  /** The police, and how far behind they are. */ jeep: (Point & { heading: number; pace: number }) | null = null; gap = 99;
  private t = 0; private cool = 0; private swing = 0; private down = 0; private safe = 0; private shout = 6; private bigLeft = 0; private told = 0; private readonly track: Point[] = []; private readonly flee: { bike: number; path: Point[]; on: string[]; off: boolean; side: number }[] = [];

  constructor(private readonly game: Story, readonly ground: Ground, private readonly random: () => number) {
    const who = (n: string) => game.cast.find((a) => a.name === n)!;
    this.fighters = [...WITH, ...THERE].map((n, i) => this.fighter(who(n), true, i)).concat(RIVALS.map((r, i) => this.fighter(who(r.name), false, i)));
  }
  private fighter(who: Actor, ours: boolean, i: number): Fighter { return { who, ours, hp: 100, cool: 0.6 + this.random() * 1.4, swing: 0, stun: 0, down: 0, gone: false, again: false, throws: i % 3 === 2 }; }
  /** Everyone who waits there before the player comes. */
  static places(g: Ground): [string, Point, number][] { return [...THERE.map((n, i): [string, Point, number] => [n, onGround(g, -0.26 + i * 0.085, -0.075 - (i % 2) * 0.05), g.out + Math.PI / 2]), ...RIVALS.map((r, i): [string, Point, number] => [r.name, onGround(g, -0.33 + (i % 5) * 0.095, 0.06 + (i > 4 ? 0.075 : 0) + (i % 2) * 0.02), g.out - Math.PI / 2])]; }
  get left() { return this.fighters.filter((f) => !f.ours && !f.gone).length; }

  // ---- The fight -----------------------------------------------------------------------------------------------------
  /** Words first. */
  begin() {
    const g = this.game, put = (n: string, f: number, s: number) => { const a = g.cast.find((x) => x.name === n)!; Object.assign(a, onGround(this.ground, f, s), { pose: 0, pace: 0, heading: this.ground.out + Math.PI / 2 }); }; put("Krish", -0.31, -0.17); put("Anand", -0.05, -0.2); put("Vedant", -0.15, -0.21); Object.assign(g, onGround(this.ground, -0.2, -0.155)); g.heading = this.ground.out + Math.PI / 2; g.yaw = g.heading; g.height = 0.003;
    const say = (i: number) => { const c = LINES.start[i]; if (c) g.ask1(c, () => say(i + 1)); else this.start(); }; say(0);
  }
  private start() { const g = this.game; this.phase = "fight"; this.t = 0; g.talk = null; g.replies0(); g.mode = "brawl"; g.stick = true; g.yaw = this.ground.out; this.stock = 3; for (const f of this.fighters) f.who.stick = true; this.call("Fight!"); }
  private call(w: string, s = 1.3) { this.big = w; this.bigLeft = s; }
  /** The nearest on the other side. */
  private nearest(p: Point, ours: boolean) { let best: Fighter | null = null, far = 9; for (const f of this.fighters) { if (f.ours === ours || f.gone || f.down > 0) continue; const d = Math.hypot(f.who.x - p.x, f.who.z - p.z); if (d < far) { far = d; best = f; } } return best && { f: best, d: far }; }
  private atCart() { const c = onGround(this.ground, CART.f, CART.side); return Math.hypot(c.x - this.game.x, c.z - this.game.z) < CART.r + 0.07; }
  options(): [Option | null, Option | null] { if (this.phase !== "fight" || this.down > 0) return [null, null]; return [{ id: "swing", text: "Hit with the stick" }, this.stock < PLATE && this.atCart() ? { id: "take", text: "Take fruit" } : this.stock ? { id: "fruit", text: `Throw fruit (${this.stock})` } : { id: "fruit", text: "Throw fruit", off: "Get some at the cart" }]; }
  press(id: string): boolean {
    const g = this.game, near = this.nearest(g, true); if (id === "take") { this.stock = PLATE; g.say("Vendor: Hey! You are paying for that!", 2.5); return true; } if (this.cool > 0) return false;
    if (near && near.d < 0.7) g.heading = Math.atan2(near.f.who.z - g.z, near.f.who.x - g.x);
    if (id === "swing") { this.cool = 0.42; this.swing = 0.3; if (near && near.d < REACH) { this.hits++; this.hurt(near.f, 36, g.heading, true); } return true; }
    if (id !== "fruit" || !this.stock) return false; this.stock--; this.cool = 0.4; this.swing = 0.25; this.toss(g, near && near.d < 0.9 ? near.f.who : { x: g.x + Math.cos(g.heading), z: g.z + Math.sin(g.heading) }, true, true); return true;
  }
  private toss(from: Point, to: Point, ours: boolean, mine = false) { const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, v = 0.95, miss = mine ? 0 : (this.random() - 0.5) * 0.25, c = Math.cos(miss), s = Math.sin(miss), time = Math.min(d, 0.8) / v; this.fruit.push({ x: from.x + (dx / d) * 0.02, z: from.z + (dz / d) * 0.02, y: 0.052, dx: ((dx * c - dz * s) / d) * v, dz: ((dz * c + dx * s) / d) * v, up: 0.31 * time - 0.014 / Math.max(0.1, time), ours, mine, kind: Math.floor(this.random() * 4) }); }
  private hurt(f: Fighter, by: number, dir: number, mine: boolean) {
    f.stun = mine ? 0.55 : 0.25; f.who.lean = 0.3; const p = this.keep({ x: f.who.x + Math.cos(dir) * (mine ? 0.03 : 0.012), z: f.who.z + Math.sin(dir) * (mine ? 0.03 : 0.012) }); f.who.x = p.x; f.who.z = p.z; f.hp -= by; if (f.hp > 0) return;
    if (f.ours) { f.hp = 55; f.down = 1.8; } else { f.hp = 0; f.down = 1.5; if (mine) this.call(["Down!", "One more down!", "Clean hit!"][this.hits % 3], 0.8); } f.who.pose = 4; f.who.arms = null;
  }
  private struck(by: number) { if (this.down > 0) return; const g = this.game; this.hp -= by; this.safe = 0; g.hurt(); if (this.hp > 0) return; this.hp = 0; this.downs++; this.down = 2.2; g.fallen = true; g.say(LINES.up, 2.2); }
  /** Stays on the open ground, and off the cart and the tapri. */
  private keep(p: Point): Point { const g = this.ground, d = Math.hypot(p.x - g.x, p.z - g.z), k = g.r - 0.05; let q = d > k ? { x: g.x + ((p.x - g.x) / d) * k, z: g.z + ((p.z - g.z) / d) * k } : p; for (const o of [CART, TAPRI]) { const c = onGround(g, o.f, o.side), e = Math.hypot(q.x - c.x, q.z - c.z); if (e < o.r) q = { x: c.x + ((q.x - c.x) / (e || 1)) * o.r, z: c.z + ((q.z - c.z) / (e || 1)) * o.r }; } return q; }

  private brawl(dt: number, input: Input) {
    const g = this.game; this.t += dt; this.cool = Math.max(0, this.cool - dt); this.swing = Math.max(0, this.swing - dt); this.safe += dt; if (this.safe > 3) this.hp = Math.min(100, this.hp + dt * 5);
    if (this.down > 0) { this.down -= dt; g.pace = 0; if (this.down <= 0) { g.fallen = false; this.hp = 60; this.safe = 0; } }
    else { const size = Math.min(1, Math.hypot(input.x, input.y)), v = size > 0.1 ? (input.run ? 0.34 : 0.26) * size : 0; g.pace = v; if (v) { const want = g.yaw + Math.atan2(input.x, input.y); if (this.swing <= 0) g.heading += turn(want - g.heading) * Math.min(1, dt * 14); const p = this.keep({ x: g.x + Math.cos(want) * v * dt, z: g.z + Math.sin(want) * v * dt }); g.x = p.x; g.z = p.z; g.stride += v * dt; } }
    g.arms = this.down > 0 ? null : [0.5, this.swing > 0 ? 0.7 + (this.swing / 0.3) * 2.2 : 1.1];
    for (const f of this.fighters) this.act(f, dt);
    // Nobody stands in someone else.
    const up = this.fighters.filter((f) => !f.gone && f.down <= 0).map((f) => f.who as Point); if (this.down <= 0) up.push(g); for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const p = up[i], q = up[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.001, over = 0.034 - d; if (over > 0) { const m = (over * 0.5) / d; p.x -= dx * m; p.z -= dz * m; q.x += dx * m; q.z += dz * m; } }
    if ((this.shout -= dt) < 0) { this.shout = 6 + this.random() * 3; g.say(LINES.shouts[Math.floor(this.random() * LINES.shouts.length)], 2.6); }
    if (this.left <= 1 || this.t > LONG) this.siren();
  }
  private act(f: Fighter, dt: number) {
    const a = f.who, g = this.game; f.cool -= dt; f.swing = Math.max(0, f.swing - dt); f.stun = Math.max(0, f.stun - dt); if (!f.stun) a.lean = 0; if (a.pose === 1) return;
    if (f.gone) { this.leave(a, dt); return; }
    if (f.down > 0) { f.down -= dt; a.pace = 0; if (f.down <= 0) { a.pose = 0; if (!f.ours) { if (f.again) { f.gone = true; a.stick = false; a.arms = null; } else { f.again = true; f.hp = 60; } } } return; }
    a.arms = [0.5, f.swing > 0 ? 0.7 + (f.swing / 0.3) * 2.2 : 1.1 + Math.sin(this.t * 5 + a.x * 90) * 0.15]; if (f.stun) { a.pace = 0; return; }
    let foe = this.nearest(a, f.ours), me = false; if (!f.ours && this.down <= 0) { const d = Math.hypot(g.x - a.x, g.z - a.z), busy = this.fighters.filter((o) => !o.ours && o !== f && !o.gone && Math.hypot(o.who.x - g.x, o.who.z - g.z) < 0.09).length; if (busy < 2 && (!foe || d < foe.d + 0.03)) { foe = { f, d }; me = true; } }
    if (!foe) { a.pace = 0; return; } const to: Point = me ? g : foe.f.who, dir = Math.atan2(to.z - a.z, to.x - a.x);
    if (foe.d > 0.055) { go(a, to, 0.13, dt); const p = this.keep(a); a.x = p.x; a.z = p.z; if (f.throws && foe.d > 0.16 && f.cool < 0) { f.cool = 2.4 + this.random() * 2; f.swing = 0.25; this.toss(a, to, f.ours); } return; }
    a.pace = 0; a.heading += turn(dir - a.heading) * Math.min(1, dt * 9); if (f.cool > 0) return; f.cool = 1.1 + this.random() * 1.1; f.swing = 0.3; if (me) this.struck(14); else this.hurt(foe.f, f.ours ? 7 : 6, dir, false);
  }
  /** Off the ground and into the dark. */
  private leave(a: Actor, dt: number) { const g = this.ground, d = Math.hypot(a.x - g.x, a.z - g.z) || 1; if (d > 2.2) { a.x = 900; return; } const way = Math.atan2(a.z - g.z, a.x - g.x), off = turn(way - g.out), angle = Math.abs(off) < 1.2 ? g.out + Math.sign(off || 1) * 1.5 : way; go(a, { x: a.x + Math.cos(angle), z: a.z + Math.sin(angle) }, 0.36, dt); }
  private fly(dt: number) {
    for (let i = this.fruit.length - 1; i >= 0; i--) {
      const q = this.fruit[i]; q.x += q.dx * dt; q.z += q.dz * dt; q.up -= 0.62 * dt; q.y += q.up * dt; let hit = q.y < 0.004; const dir = Math.atan2(q.dz, q.dx);
      if (!hit && q.y < 0.062) { if (!q.ours && this.down <= 0 && Math.hypot(q.x - this.game.x, q.z - this.game.z) < 0.02) { this.struck(5); hit = true; } else for (const f of this.fighters) if (f.ours !== q.ours && !f.gone && f.down <= 0 && Math.hypot(q.x - f.who.x, q.z - f.who.z) < 0.022) { if (q.mine) this.hits++; this.hurt(f, q.mine ? 26 : 5, dir, q.mine); if (q.mine && f.hp > 0) this.call("Splat!", 0.6); hit = true; break; } }
      if (hit) { this.splats.push({ x: q.x, z: q.z, kind: q.kind, age: 0 }); if (this.splats.length > 40) this.splats.shift(); this.fruit.splice(i, 1); }
    }
    for (const s of this.splats) s.age += dt;
  }

  // ---- The police ----------------------------------------------------------------------------------------------------
  private siren() {
    const g = this.game, { ground } = this; this.phase = "run"; this.t = 0; this.call("POLICE!", 2.4); g.fallen = false; g.arms = null; g.stick = false; g.height = 0; for (const f of this.fighters) { f.who.arms = null; f.who.lean = 0; f.who.stick = false; f.who.pose = 0; f.down = 0; if (!f.ours) f.gone = true; }
    g.stageDone(); g.say(LINES.siren, 5); g.heading = g.yaw = ground.out + Math.PI;
    // They come from the side that does not lead home.
    const home = g.town.route(ground.gate, g.work).path, k = Math.min(home.length - 2, 4), dir = Math.atan2(home[k + 1] - ground.gate.z, home[k] - ground.gate.x), from = g.town.kerb(ground.gate.x - Math.cos(dir) * 5, ground.gate.z - Math.sin(dir) * 5), way = g.town.route(from, ground.gate).path;
    this.jeep = { x: way[0], z: way[1], heading: Math.atan2(way[3] - way[1], way[2] - way[0]), pace: 0 }; this.track.length = 0; for (let i = 2; i < way.length; i += 2) this.track.push({ x: way[i], z: way[i + 1] }); this.track.push({ ...ground.gate });
    const path: Point[] = []; for (let i = 0; i < home.length; i += 2) path.push({ x: home[i], z: home[i + 1] }); ([["Anand", "Vedant"], ["Neel", "Shahbuddin"], ["Parth", "Prathamesh"], ["Prashil"]]).forEach((on, i) => this.flee.push({ bike: i + 1, on, off: false, path: [{ ...ground.gate }, ...path], side: (i % 2 ? 1 : -1) * 0.03 }));
  }
  /** On the scooty. */
  ride() { this.phase = "chase"; this.t = 0; this.game.say(LINES.ride, 3.5); }
  /** The others split up and take their own way home. */
  private run(dt: number) {
    const g = this.game, krish = this.fighters[0].who; if (this.phase === "run" && krish.pose === 0) { const s = g.scooters[0]; if (go(krish, { x: s.x - Math.cos(s.heading) * 0.05, z: s.z - Math.sin(s.heading) * 0.05 }, 0.34, dt) < 0.01) krish.pace = 0; }
    for (const f of this.flee) {
      const b = g.scooters[f.bike], who = f.on.map((n) => g.cast.find((a) => a.name === n)!);
      if (!f.off) { let all = true; for (const a of who) if (a.pose !== 1) { if (go(a, b, 0.36, dt) < 0.02) a.pose = 1; else all = false; } if (all) { f.off = true; b.on = f.on; } continue; }
      if (!f.path.length) continue; if (go(b, f.path[0], 1.45, dt) < 0.03) f.path.shift(); for (const a of who) { a.x = b.x; a.z = b.z; a.heading = b.heading; }
      if (Math.hypot(b.x - g.x, b.z - g.z) > 5 || !f.path.length) { f.path.length = 0; this.park(f.bike, who); }
    }
    for (const f of this.fighters) if (!f.ours && f.who.x < 800) this.leave(f.who, dt);
  }
  /** Already home, behind the wall of Siddhivinayak. */
  private park(i: number, who: Actor[]) { const s = this.game.town.society!, b = this.game.scooters[i]; Object.assign(b, s.at(HALL.mid + (i % 2 ? 0.2 : -0.2) + (i > 2 ? (i % 2 ? 0.1 : -0.1) : 0), 0.33), { heading: s.out + Math.PI, on: [] }); for (const a of who) { const n = this.fighters.findIndex((f) => f.who === a); Object.assign(a, s.at(HALL.mid - 0.13 + n * 0.037, 0.32 + (n % 2) * 0.035), { pose: 0, pace: 0, heading: s.out + Math.PI }); } }
  private drive(dt: number) {
    const g = this.game, j = this.jeep!, chase = this.phase === "chase", last = this.track.at(-1); if (chase && (!last || Math.hypot(last.x - g.x, last.z - g.z) > 0.04)) this.track.push({ x: g.x, z: g.z });
    let gap = 0, p: Point = j; for (const q of this.track) { gap += Math.hypot(q.x - p.x, q.z - p.z); p = q; } this.gap = gap; const want = chase ? 0.87 + Math.max(-0.08, Math.min(0.4, (gap - 1.4) * 0.13)) : (5 / WAIT) * 1.1; j.pace += (want - j.pace) * Math.min(1, dt * 2);
    let step = j.pace * dt; while (this.track.length && step > 0) { const q = this.track[0], d = Math.hypot(q.x - j.x, q.z - j.z); if (d > 0.004) j.heading += turn(Math.atan2(q.z - j.z, q.x - j.x) - j.heading) * Math.min(1, dt * 9); if (d <= step) { j.x = q.x; j.z = q.z; step -= d; this.track.shift(); } else { j.x += ((q.x - j.x) / d) * step; j.z += ((q.z - j.z) / d) * step; step = 0; } }
    if (chase) { const near = gap < 0.7; if ((this.told -= dt) < 0) { if (near) { this.told = 5; g.say(LINES.close[Math.floor(this.random() * 3)], 2.4); } else if (gap > 3) { this.told = 9; g.say(LINES.away, 2.4); } } }
    if (Math.hypot(j.x - g.x, j.z - g.z) < 0.13 || (!chase && !this.track.length)) this.take();
  }
  private take() {
    const g = this.game, j = this.jeep!; this.phase = "caught"; j.pace = 0; this.call("Caught!", 2); g.begin("talk"); const at = { x: j.x + Math.cos(j.heading + 1.5) * 0.07, z: j.z + Math.sin(j.heading + 1.5) * 0.07 }, cop = g.cast.find((a) => a.name === INSPECTOR.name)!; Object.assign(cop, at, { heading: Math.atan2(g.z - at.z, g.x - at.x) }); g.yaw = Math.atan2(at.z - g.z, at.x - g.x) + 0.4; g.speak(LINES.caught.who, LINES.caught.text); g.after(4.5, () => g.stageDone());
  }
  /** In through the gate of Siddhivinayak. */
  safeHome() {
    const g = this.game, s = g.town.society!; this.phase = "home"; this.t = 0; g.begin("talk"); this.flee.forEach((f) => { f.path.length = 0; f.off = true; this.park(f.bike, f.on.map((n) => g.cast.find((a) => a.name === n)!)); }); const me = s.at(HALL.mid + 0.01, 0.29), krish = this.fighters[0].who; Object.assign(krish, s.at(HALL.mid - 0.05, 0.29), { pose: 0, pace: 0, heading: s.out + Math.PI }); Object.assign(g.scooters[0], s.at(HALL.mid - 0.28, 0.33), { on: [], heading: s.out + Math.PI }); g.x = me.x; g.z = me.z; g.heading = s.out + Math.PI; g.yaw = g.heading; g.height = 0;
    // The police drive on along the road.
    this.track.length = 0; const a = s.at(HALL.mid - 1.3, 0.05), b = s.at(HALL.mid + 2.2, 0.05), j = this.jeep!; Object.assign(j, a); j.heading = s.angle; this.track.push(b); g.speak(LINES.hide.who, LINES.hide.text);
    g.after(4.2, () => { this.call("We won!", 3); g.speak(LINES.home.who, LINES.home.text); for (const f of this.fighters) if (f.ours) f.who.arms = [2.9, 2.9]; g.arms = [2.9, 2.9]; g.after(3.4, () => { g.speak(LINES.last.who, LINES.last.text); g.after(3, () => g.stageDone()); }); });
  }

  update(dt: number, input: Input) {
    if ((this.bigLeft -= dt) < 0) this.big = ""; this.fly(dt); if (this.phase === "fight") this.brawl(dt, input); if (this.phase === "run" || this.phase === "chase") { this.run(dt); this.drive(dt); }
    if (this.phase === "home") { this.t += dt; const j = this.jeep!, q = this.track[0], d = Math.hypot(q.x - j.x, q.z - j.z); if (d > 0.05) { j.x += ((q.x - j.x) / d) * dt * 0.75; j.z += ((q.z - j.z) / d) * dt * 0.75; } }
  }
  camera(): { from: Point & { y: number }; to: Point & { y: number } } | null {
    const g = this.game, c = Math.cos(g.yaw), s = Math.sin(g.yaw); if (this.phase === "fight") return { from: { x: g.x - c * 0.42, z: g.z - s * 0.42, y: 0.35 }, to: { x: g.x + c * 0.07, z: g.z + s * 0.07, y: 0.02 } };
    if (this.phase === "home") { const h = g.town.society!; return { from: { ...h.at(HALL.mid + 0.16, -0.28), y: 0.2 }, to: { ...h.at(HALL.mid - 0.02, 0.3), y: 0.045 } }; } return null;
  }
  hud(h: Hud) {
    h.big = this.big; if (this.phase === "run" || this.phase === "chase") h.deadline = -1; if (this.phase === "fight") { const them = this.fighters.filter((f) => !f.ours); h.task = "Fight!"; h.far = `${this.left} of ${them.length} still standing`; h.duel = { name: "Them", mine: this.hp, theirs: them.reduce((n, f) => n + (f.gone ? 0 : f.again ? f.hp : f.hp + 60), 0) / (them.length * 1.6), warn: this.hp < 30 }; }
    else if (this.phase === "run") { h.task = "Run to the scooty!"; h.far = `Police ${metres(this.gap)} away`; } else if (this.phase === "chase") { h.task = "Reach Siddhivinayak!"; h.riding = `Police ${metres(this.gap)} behind`; } else { h.task = this.phase === "home" ? "Home, Siddhivinayak" : this.phase === "caught" ? "Caught" : "The matter"; h.far = h.riding = ""; }
  }
}
