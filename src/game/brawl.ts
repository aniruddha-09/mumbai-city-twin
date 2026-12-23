import { go, turn, type Actor, type Input, type Option } from "./journey";
import type { Story } from "./story";
import type { Ground, Point } from "./town";

/** What is on the cart: its name, its colours, how hard it hits, and how much of it can be carried. */
export type Ammo = { name: string; colours: string[]; /** How big a piece is. */ size: number; hit: number; plate: number };
export const FRUIT: Ammo = { name: "fruit", colours: ["#d8322a", "#f2c52e", "#f08a24", "#3f9a45"], size: 1, hit: 26, plate: 6 };
/** How the other side fights. pace, hit and tough are 1 for the boys at the Malad back road. */
export type Rules = { ammo: Ammo; pace: number; hit: number; tough: number; shouts: string[] };
/** Where a fight is. */
export type Place = { middle: Point; cart: (Point & { r: number }) | null; /** Keeps a point on the ground and out of what stands there. */ keep: (p: Point) => Point; /** The way out from a point, and how far out nobody sees them any more. */ away: (p: Point) => number; gone: number };
/** One of the two groups. */
export type Fighter = { who: Actor; ours: boolean; hp: number; cool: number; swing: number; stun: number; /** Seconds on the ground. */ down: number; /** Has had enough and runs. */ gone: boolean; /** Got up once already. */ again: boolean; throws: boolean; /** Not in the fight yet. */ wait: boolean; /** The leader. */ boss: boolean; /** The leader lifts the stick: seconds until it comes down. */ wind: number; /** The leader is out of breath and open. */ tired: number; /** Goes for the gate. */ breaks: boolean };
export type Fruit = Point & { y: number; dx: number; dz: number; up: number; ours: boolean; kind: number; mine: boolean };
export type Splat = Point & { kind: number; age: number };
/** Where a place on the open ground is: away from the road, and to the side. */
export const onGround = (g: Ground, f: number, side: number): Point => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side });
export const CART = { f: 0.26, side: -0.36, r: 0.075 };
/** An open piece of ground with a cart, and maybe more things to walk around. */
export function openGround(g: Ground, more: { f: number; side: number; r: number }[] = [], cart = CART): Place {
  const things = [cart, ...more].map((o) => ({ ...onGround(g, o.f, o.side), r: o.r }));
  return { middle: g, cart: things[0], gone: 2.2,
    keep: (p) => { const d = Math.hypot(p.x - g.x, p.z - g.z), k = g.r - 0.05; let q = d > k ? { x: g.x + ((p.x - g.x) / d) * k, z: g.z + ((p.z - g.z) / d) * k } : p; for (const c of things) { const e = Math.hypot(q.x - c.x, q.z - c.z); if (e < c.r) q = { x: c.x + ((q.x - c.x) / (e || 1)) * c.r, z: c.z + ((q.z - c.z) / (e || 1)) * c.r }; } return q; },
    away: (p) => { const way = Math.atan2(p.z - g.z, p.x - g.x), off = turn(way - g.out); return Math.abs(off) < 1.2 ? g.out + Math.sign(off || 1) * 1.5 : way; } };
}
export function fighter(who: Actor, ours: boolean, i: number, random: () => number, more: Partial<Fighter> = {}): Fighter { return { who, ours, hp: 100, cool: 0.6 + random() * 1.4, swing: 0, stun: 0, down: 0, gone: false, again: false, throws: i % 3 === 2, wait: false, boss: false, wind: 0, tired: 0, breaks: false, ...more }; }

const REACH = 0.078, STRIKE = 0.115, WIND = 0.8, TIRED = 1.9;
/** A fight with sticks, and with whatever is on the cart. Both sides fight on their own, the player joins in. */
export class Brawl {
  readonly fruit: Fruit[] = []; readonly splats: Splat[] = []; stock = 0; hp = 100; downs = 0; hits = 0; big = ""; on = false; t = 0; down = 0;
  /** What is left of the gate, if there is one to guard. */ gate: (Point & { left: number; least: number }) | null = null;
  private cool = 0; private swing = 0; private safe = 0; private shout = 6; private bigLeft = 0;
  constructor(private readonly game: Story, readonly place: Place, readonly fighters: Fighter[], readonly rules: Rules, private readonly random: () => number) {}

  start(yaw: number) { const g = this.game; this.on = true; this.t = 0; g.talk = null; g.replies0(); g.mode = "brawl"; g.stick = true; g.yaw = yaw; this.stock = 3; for (const f of this.fighters) f.who.stick = true; this.call("Fight!"); }
  /** Everyone stops where they are. */
  stop() { const g = this.game; this.on = false; g.fallen = false; g.arms = null; g.stick = false; for (const f of this.fighters) { f.who.arms = null; f.who.lean = 0; f.who.stick = false; f.wind = f.tired = 0; if (!f.boss) f.who.pose = f.who.pose === 1 ? 1 : 0; f.down = 0; if (!f.ours && !f.boss) f.gone = true; } }
  call(w: string, s = 1.3) { this.big = w; this.bigLeft = s; }
  /** How many of the others are still in the fight, or on their way to it. */
  get left() { return this.fighters.filter((f) => !f.ours && !f.gone && !f.boss).length; }
  /** Those who are here now. */
  get here() { return this.fighters.filter((f) => !f.ours && !f.gone && !f.boss && !f.wait).length; }
  get boss() { return this.fighters.find((f) => f.boss); }
  /** The last one steps in. */
  wake() { const b = this.boss!; b.wait = false; b.cool = 1; this.hp = Math.max(this.hp, 70); this.call(`${b.who.name}!`, 1.6); }
  get mean() { const all = this.fighters.filter((f) => !f.ours && !f.boss); return all.reduce((n, f) => n + (f.gone ? 0 : f.again ? f.hp : f.hp + 60), 0) / (all.length * 1.6 || 1); }

  /** The nearest on the other side. */
  nearest(p: Point, ours: boolean) { let best: Fighter | null = null, far = 9; for (const f of this.fighters) { if (f.ours === ours || f.gone || f.wait || f.down > 0) continue; const d = Math.hypot(f.who.x - p.x, f.who.z - p.z); if (d < far) { far = d; best = f; } } return best && { f: best, d: far }; }
  private atCart() { const c = this.place.cart; return !!c && Math.hypot(c.x - this.game.x, c.z - this.game.z) < c.r + 0.07; }
  options(): [Option | null, Option | null] { if (!this.on || this.down > 0) return [null, null]; const { name, plate } = this.rules.ammo; return [{ id: "swing", text: "Hit with the stick" }, this.stock < plate && this.atCart() ? { id: "take", text: `Take ${name}` } : this.stock ? { id: "fruit", text: `Throw ${name} (${this.stock})` } : { id: "fruit", text: `Throw ${name}`, off: "Get some at the cart" }]; }
  press(id: string): boolean {
    const g = this.game, near = this.nearest(g, true); if (id === "take") { this.stock = this.rules.ammo.plate; g.say("Vendor: Hey! You are paying for that!", 2.5); return true; } if (this.cool > 0) return false;
    if (near && near.d < 0.7) g.heading = Math.atan2(near.f.who.z - g.z, near.f.who.x - g.x);
    if (id === "swing") { this.cool = 0.42; this.swing = 0.3; if (near && near.d < REACH) { this.hits++; this.hurt(near.f, 36, g.heading, true); } return true; }
    if (id !== "fruit" || !this.stock) return false; this.stock--; this.cool = 0.4; this.swing = 0.25; this.toss(g, near && near.d < 0.9 ? near.f.who : { x: g.x + Math.cos(g.heading), z: g.z + Math.sin(g.heading) }, true, true); return true;
  }
  private toss(from: Point, to: Point, ours: boolean, mine = false) { const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, v = 0.95, miss = mine ? 0 : (this.random() - 0.5) * 0.25, c = Math.cos(miss), s = Math.sin(miss), time = Math.min(d, 0.8) / v; this.fruit.push({ x: from.x + (dx / d) * 0.02, z: from.z + (dz / d) * 0.02, y: 0.052, dx: ((dx * c - dz * s) / d) * v, dz: ((dz * c + dx * s) / d) * v, up: 0.31 * time - 0.014 / Math.max(0.1, time), ours, mine, kind: Math.floor(this.random() * this.rules.ammo.colours.length) }); }
  private hurt(f: Fighter, by: number, dir: number, mine: boolean) {
    if (f.boss) { this.wound(f, by, dir, mine); return; }
    f.stun = mine ? 0.55 : 0.25; f.who.lean = 0.3; const p = this.place.keep({ x: f.who.x + Math.cos(dir) * (mine ? 0.03 : 0.012), z: f.who.z + Math.sin(dir) * (mine ? 0.03 : 0.012) }); f.who.x = p.x; f.who.z = p.z; f.hp -= f.ours ? by : by / this.rules.tough; if (f.hp > 0) return;
    if (f.ours) { f.hp = 55; f.down = 1.8; } else { f.hp = 0; f.down = 1.5; if (mine) this.call(["Down!", "One more down!", "Clean hit!"][this.hits % 3], 0.8); } f.who.pose = 4; f.who.arms = null;
  }
  /** The leader hardly feels a hit, unless out of breath. */
  private wound(f: Fighter, by: number, dir: number, mine: boolean) {
    if (!mine || f.hp <= 0) return; f.hp -= (by * (f.tired > 0 ? 0.42 : 0.1)) / this.rules.tough; if (f.tired > 0) { f.stun = 0.12; f.who.lean = 0.35; const p = this.place.keep({ x: f.who.x + Math.cos(dir) * 0.008, z: f.who.z + Math.sin(dir) * 0.008 }); f.who.x = p.x; f.who.z = p.z; this.call(["Hit!", "Again!", "Clean hit!"][this.hits % 3], 0.5); }
    if (f.hp <= 0) { f.hp = 0; f.wind = f.tired = 0; f.down = 99; f.who.pose = 4; f.who.arms = null; f.who.stick = false; }
  }
  private struck(by: number) { if (this.down > 0) return; const g = this.game; this.hp -= by; this.safe = 0; g.hurt(); if (this.hp > 0) return; this.hp = 0; this.downs++; this.down = 2.2; g.fallen = true; g.say("Krish: Get up, get up!", 2.2); }

  /** Things in the air and words on the screen go on after the fight. */
  update(dt: number, input: Input) { if ((this.bigLeft -= dt) < 0) this.big = ""; this.fly(dt); if (this.on) this.fight(dt, input); else for (const f of this.fighters) if (!f.ours && !f.boss && f.gone && f.who.x < 800) this.leave(f.who, dt); }
  private fight(dt: number, input: Input) {
    const g = this.game; this.t += dt; this.cool = Math.max(0, this.cool - dt); this.swing = Math.max(0, this.swing - dt); this.safe += dt; if (this.safe > 3) this.hp = Math.min(100, this.hp + dt * 5);
    if (this.down > 0) { this.down -= dt; g.pace = 0; if (this.down <= 0) { g.fallen = false; this.hp = 60; this.safe = 0; } }
    else { const size = Math.min(1, Math.hypot(input.x, input.y)), v = size > 0.1 ? (input.run ? 0.34 : 0.26) * size : 0; g.pace = v; if (v) { const want = g.yaw + Math.atan2(input.x, input.y); if (this.swing <= 0) g.heading += turn(want - g.heading) * Math.min(1, dt * 14); const p = this.place.keep({ x: g.x + Math.cos(want) * v * dt, z: g.z + Math.sin(want) * v * dt }); g.x = p.x; g.z = p.z; g.stride += v * dt; } }
    g.arms = this.down > 0 ? null : [0.5, this.swing > 0 ? 0.7 + (this.swing / 0.3) * 2.2 : 1.1];
    this.fighters.forEach((f, i) => this.act(f, dt, i));
    // Nobody stands in someone else.
    const up = this.fighters.filter((f) => !f.gone && !f.wait && f.down <= 0).map((f) => f.who as Point); if (this.down <= 0) up.push(g); for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) { const p = up[i], q = up[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.001, over = 0.034 - d; if (over > 0) { const m = (over * 0.5) / d; p.x -= dx * m; p.z -= dz * m; q.x += dx * m; q.z += dz * m; } }
    if ((this.shout -= dt) < 0) { this.shout = 6 + this.random() * 3; const s = this.rules.shouts; g.say(s[Math.floor(this.random() * s.length)], 2.6); }
  }
  private act(f: Fighter, dt: number, i: number) {
    const a = f.who, g = this.game; if (f.wait) return; f.cool -= dt; f.swing = Math.max(0, f.swing - dt); f.stun = Math.max(0, f.stun - dt); if (!f.stun) a.lean = 0; if (a.pose === 1) return;
    if (f.gone) { this.leave(a, dt); return; }
    if (f.down > 0) { f.down -= dt; a.pace = 0; if (f.down <= 0) { a.pose = 0; if (!f.ours) { if (f.again) { f.gone = true; a.stick = false; a.arms = null; } else { f.again = true; f.hp = 60; } } } return; }
    if (f.boss) { this.lead(f, dt); return; }
    a.arms = [0.5, f.swing > 0 ? 0.7 + (f.swing / 0.3) * 2.2 : 1.1 + Math.sin(this.t * 5 + a.x * 90) * 0.15]; if (f.stun) { a.pace = 0; return; }
    // With only the leader left the friends make room and shout.
    const b = this.boss; if (f.ours && b && !b.wait && !this.left) { const m = this.place.middle, k = (i / 8) * Math.PI * 2, to = this.place.keep({ x: m.x + Math.cos(k) * 0.42, z: m.z + Math.sin(k) * 0.42 }); if (Math.hypot(a.x - g.x, a.z - g.z) < 0.09 || Math.hypot(a.x - to.x, a.z - to.z) > 0.04) go(a, to, 0.22, dt); else { a.pace = 0; a.heading += turn(Math.atan2(g.z - a.z, g.x - a.x) - a.heading) * Math.min(1, dt * 5); const up = Math.sin(this.t * 6 + i * 2) > 0 ? 2.8 : 1.6; a.arms = [up, up]; } return; }
    let foe = this.nearest(a, f.ours), me = false; if (!f.ours && this.down <= 0) { const d = Math.hypot(g.x - a.x, g.z - a.z), busy = this.fighters.filter((o) => !o.ours && o !== f && !o.gone && !o.wait && Math.hypot(o.who.x - g.x, o.who.z - g.z) < 0.09).length; if (busy < 2 && (!foe || d < foe.d + 0.03)) { foe = { f, d }; me = true; } }
    if (f.breaks && this.gate && (!foe || foe.d > 0.06)) { this.batter(f, dt, i); return; }
    if (!foe || (f.ours && foe.f.boss)) { a.pace = 0; return; } const to: Point = me ? g : foe.f.who, dir = Math.atan2(to.z - a.z, to.x - a.x);
    if (foe.d > 0.055) { go(a, to, f.ours ? 0.13 : 0.13 * this.rules.pace, dt); const p = this.place.keep(a); a.x = p.x; a.z = p.z; if (f.throws && foe.d > 0.16 && f.cool < 0) { f.cool = 2.4 + this.random() * 2; f.swing = 0.25; this.toss(a, to, f.ours); } return; }
    a.pace = 0; a.heading += turn(dir - a.heading) * Math.min(1, dt * 9); if (f.cool > 0) return; f.cool = 1.1 + this.random() * 1.1; f.swing = 0.3; if (me) this.struck(14 * this.rules.hit); else this.hurt(foe.f, f.ours ? 7 : 6 * this.rules.hit, dir, false);
  }
  /** One of those who want to break the gate. */
  private batter(f: Fighter, dt: number, i: number) {
    const a = f.who, t = this.gate!, k = ((i % 5) - 2) * 0.036, m = this.place.middle, c = Math.atan2(t.z - m.z, t.x - m.x), to = { x: t.x - Math.sin(c) * k, z: t.z + Math.cos(c) * k }; if (go(a, to, 0.13 * this.rules.pace, dt) > 0.03) return;
    a.pace = 0; a.heading += turn(c - a.heading) * Math.min(1, dt * 9); if (f.cool > 0) return; f.cool = 0.9 + this.random() * 0.5; f.swing = 0.3; t.left = Math.max(0, t.left - 2.2); t.least = t.left;
  }
  /** The leader goes for the player. A big swing with a warning, and then no breath left. */
  private lead(f: Fighter, dt: number) {
    const a = f.who, g = this.game, d = Math.hypot(g.x - a.x, g.z - a.z), dir = Math.atan2(g.z - a.z, g.x - a.x); a.arms = [0.5, 1.1];
    if (f.tired > 0) { f.tired -= dt; a.pace = 0; a.arms = [0.3, 0.2]; a.lean = f.stun ? 0.35 : -0.22; if (f.tired <= 0) { a.lean = 0; f.cool = 0.5; } return; }
    if (f.wind > 0) { f.wind -= dt; a.pace = 0; a.arms = [2.6, 3]; a.lean = 0.18; if (f.wind > 0) return; a.lean = -0.25; f.swing = 0.3; f.tired = TIRED; if (this.down <= 0 && d < STRIKE + 0.012) { this.struck(38 * this.rules.hit); this.call("Ouch!", 0.7); f.tired = 0.7; } else this.call("Now hit!", 1); return; }
    a.heading += turn(dir - a.heading) * Math.min(1, dt * 7); if (this.down > 0) { a.pace = 0; return; }
    if (d > 0.075) { go(a, g, 0.17 * Math.min(1.25, this.rules.pace), dt); const p = this.place.keep(a); a.x = p.x; a.z = p.z; } else a.pace = 0; if (d < 0.1 && f.cool <= 0) { f.wind = WIND; this.call("Move back!", WIND); }
  }
  /** How near the leader's stick is to coming down, from 0 to 1, for the ring on the ground. */
  get danger() { const b = this.boss; return b && b.wind > 0 ? { x: b.who.x, z: b.who.z, r: STRIKE, k: 1 - b.wind / WIND } : null; }
  /** Off the ground and into the dark. */
  leave(a: Actor, dt: number) { const m = this.place.middle; if (Math.hypot(a.x - m.x, a.z - m.z) > this.place.gone) { a.x = 900; return; } const angle = this.place.away(a); go(a, { x: a.x + Math.cos(angle), z: a.z + Math.sin(angle) }, 0.36, dt); }
  private fly(dt: number) {
    for (let i = this.fruit.length - 1; i >= 0; i--) {
      const q = this.fruit[i]; q.x += q.dx * dt; q.z += q.dz * dt; q.up -= 0.62 * dt; q.y += q.up * dt; let hit = q.y < 0.004; const dir = Math.atan2(q.dz, q.dx);
      if (!hit && q.y < 0.062 && this.on) { if (!q.ours && this.down <= 0 && Math.hypot(q.x - this.game.x, q.z - this.game.z) < 0.02) { this.struck(5 * this.rules.hit); hit = true; } else for (const f of this.fighters) if (f.ours !== q.ours && !f.gone && !f.wait && f.down <= 0 && Math.hypot(q.x - f.who.x, q.z - f.who.z) < 0.022) { if (q.mine) this.hits++; this.hurt(f, q.mine ? this.rules.ammo.hit : 5, dir, q.mine); if (q.mine && f.hp > 0 && !f.boss) this.call("Splat!", 0.6); hit = true; break; } }
      if (hit) { this.splat(q, q.kind); this.fruit.splice(i, 1); }
    }
    for (const s of this.splats) s.age += dt;
  }
  splat(p: Point, kind: number) { this.splats.push({ x: p.x, z: p.z, kind, age: 0 }); if (this.splats.length > 40) this.splats.shift(); }
}
