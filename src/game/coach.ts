/** The inside of one coach. a runs with the train and s across it, towards the platform. 1 is 100 m, and people are drawn large, so the coach is too. */
export const COACH = { half: 0.46, wide: 0.065, middle: 0.06, floor: 0.03, doors: [-0.3, 0, 0.3], door: 0.032, porch: 0.046, aisle: 0.023 };
const BODY = 0.0112, SIDE = COACH.wide - 0.012, PACE = 0.115;
export type Rider = { a: number; s: number; /** Where they want to stand. */ ha: number; hs: number; face: number; shirt: number; out: boolean; door: number; size: number };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The nearest of the three doors. */
export const doorAt = (a: number) => COACH.doors.reduce((x, y) => (Math.abs(y - a) < Math.abs(x - a) ? y : x));

/** A packed coach. Everyone is soft: people give way a little, and more when they are pushed. */
export class Coach {
  readonly me = { a: 0, s: 0.03 }; readonly riders: Rider[] = []; /** Seconds left of a push, and of having asked. */ shove = 0; asked = 0; /** Which way the player faces: 0 is the platform. */ face = 0; moving = 0;
  private coming = 0; private wait = 0; private halted = true; private sweep = 1.6; private owed = 0; private number = 0;

  constructor(load: number, private readonly random: () => number = Math.random) { for (let i = this.wanted(load); i > 0; i--) this.riders.push(this.rider()); for (let i = 0; i < 80; i++) this.step(1 / 60, 0, 0, false); Object.assign(this.me, { a: 0, s: 0.045 }); }
  private wanted(load: number) { return Math.round(15 + 23 * clamp(load, 0, 1)); }
  /** Someone with a place to stand: mostly round the doors, the way it always is. */
  private rider(door = COACH.doors[Math.floor(this.random() * 3)]): Rider { const porch = this.random() < 0.72, a = porch ? door + (this.random() * 2 - 1) * 0.036 : clamp(door + (this.random() < 0.5 ? -1 : 1) * (0.06 + this.random() * 0.085), -COACH.half + 0.02, COACH.half - 0.02), s = porch ? (this.random() * 2 - 1) * SIDE : 0; return { a, s, ha: a, hs: s, face: this.random() * Math.PI * 2, shirt: this.number++, out: false, door, size: 0.94 + this.random() * 0.12 }; }

  /** Close enough to a door on the platform side to step out. */
  get atDoor() { return Math.abs(this.me.a - doorAt(this.me.a)) < COACH.door && this.me.s > 0.03; }
  push() { if (this.shove > 0.12) return false; this.shove = 0.3; return true; }
  /** Asking works too, for a moment. */
  ask() { if (this.asked > 0) return false; this.asked = 5; return true; }

  /** x is along the train and y towards the platform. */
  update(dt: number, x: number, y: number, halted: boolean, load: number) {
    this.shove = Math.max(0, this.shove - dt); this.asked = Math.max(0, this.asked - dt); this.sweep = Math.max(0, this.sweep - dt);
    if (halted && !this.halted) this.stop(load); this.halted = halted;
    if (halted) { if (this.wait > 0) this.wait -= dt; else if (this.coming) { this.coming--; this.wait = 0.17; const d = COACH.doors[Math.floor(this.random() * 3)], r = this.rider(d); r.a = d + (this.random() - 0.5) * 0.03; r.s = COACH.wide + 0.02; r.hs = Math.min(r.hs, 0.03); this.riders.push(r); if (d === doorAt(this.me.a) && this.me.s > 0) this.sweep = Math.max(this.sweep, 0.35); } }
    else for (let i = this.riders.length - 1; i >= 0; i--) { const r = this.riders[i]; if (r.out) { if (r.s > COACH.wide) this.riders.splice(i, 1); else r.out = false; } else if (r.s > SIDE) r.s = SIDE; }
    this.moving = Math.min(1, Math.hypot(x, y)); if (this.moving > 0.1) this.face = Math.atan2(x, y);
    this.owed = Math.min(0.1, this.owed + dt); while (this.owed >= 1 / 60) { this.step(1 / 60, x, y, true); this.owed -= 1 / 60; }
  }
  /** At a station some get off, and then others push in. */
  private stop(load: number) {
    const near = this.riders.filter((r) => Math.abs(r.a - doorAt(r.a)) < 0.12).sort(() => this.random() - 0.5), n = 3 + Math.floor(this.random() * 5); near.slice(0, n).forEach((r) => { r.out = true; r.door = doorAt(r.a); }); this.wait = 1.1; this.coming = Math.max(2, this.wanted(load) - this.riders.length + Math.min(n, near.length));
  }

  private step(dt: number, x: number, y: number, mine: boolean) {
    const { me, riders } = this, size = Math.hypot(x, y), k = size > 1 ? 1 / size : 1, pushing = this.shove > 0;
    for (const r of riders) {
      let ta = r.ha, ts = r.hs, pace = 0.055; if (r.out) { pace = 0.12; ta = r.door; ts = Math.abs(r.a - r.door) < 0.024 ? COACH.wide + 0.05 : 0; }
      const da = ta - r.a, ds = ts - r.s, d = Math.hypot(da, ds); if (d > 0.002) { const m = Math.min(d, pace * dt); r.a += (da / d) * m; r.s += (ds / d) * m; }
    }
    if (mine) { const fast = pushing ? 1.25 : 1; me.a += x * k * PACE * fast * dt; me.s += y * k * PACE * fast * dt; if (this.sweep > 0) me.s -= 0.055 * dt; }
    for (let round = 0; round < 2; round++) {
      if (mine) for (const r of riders) { const da = r.a - me.a, ds = r.s - me.s, d = Math.hypot(da, ds) || 0.001, over = BODY * 1.9 - d; if (over <= 0) continue; const give = pushing ? 0.9 : this.asked > 3 ? 0.65 : 0.22, na = da / d, ns = ds / d; r.a += na * over * give; r.s += ns * over * give; me.a -= na * over * (1 - give); me.s -= ns * over * (1 - give); if (pushing) { r.ha += na * 0.0012; r.hs = clamp(r.hs + ns * 0.0012, -SIDE, SIDE); } }
      for (let i = 0; i < riders.length; i++) for (let j = i + 1; j < riders.length; j++) { const p = riders[i], q = riders[j], da = q.a - p.a; if (da > 0.022 || da < -0.022) continue; const ds = q.s - p.s, d = Math.hypot(da, ds) || 0.001, over = BODY * 1.8 - d; if (over > 0) { const m = (over * 0.45) / d; p.a -= da * m; p.s -= ds * m; q.a += da * m; q.s += ds * m; } }
      for (const r of riders) this.keep(r, r.out || r.s > SIDE); if (mine) this.keep(me, false);
    }
  }
  /** Inside the walls and off the benches. Only at a station does anyone go through a door. */
  private keep(p: { a: number; s: number }, through: boolean) {
    p.a = clamp(p.a, -COACH.half + 0.012, COACH.half - 0.012); const door = doorAt(p.a), off = p.a - door, way = COACH.aisle - BODY;
    if (through && p.s > SIDE) { p.a = door + clamp(off, -COACH.door + 0.01, COACH.door - 0.01); return; } p.s = clamp(p.s, -SIDE, SIDE);
    const room = COACH.porch - BODY * 0.6; if (Math.abs(off) > room && Math.abs(p.s) > way) { if (Math.abs(off) - room < Math.abs(p.s) - way) p.a = door + Math.sign(off) * room; else p.s = Math.sign(p.s) * way; }
  }
}
