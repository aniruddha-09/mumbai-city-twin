import type { Car } from "./traffic";
import { outOf, outOfRound } from "./solid";
import type { Point, Town } from "./town";

/** The footpath on one side of a road, without the corners. s is the side. */
type Path = { key: number; road: number; s: 1 | -1; a: number; b: number; from: number; to: number };
/** Somebody on the footpath. off is where they walk on it; with somebody beside them, mate is that person. */
export type Walker = Point & { id: number; path: Path; at: number; way: 1 | -1; off: number; pace: number; now: number; angle: number; y: number; stride: number; crossing: { path: Path; way: 1 | -1 } | null; mate: number; waited: number };

const FOOT = 0.045, REACH = 4.6;

/** People on the footpaths. They keep left, do not walk through one another, and cross the road when it is free. */
export class Walkers {
  readonly all: Walker[] = []; private made = 0; private seed = 7; private readonly paths = new Map<number, Path | null>();
  constructor(private readonly town: Town, private readonly most: number) {}
  private random() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private path(road: number, s: 1 | -1) {
    const key = road * 2 + (s > 0 ? 1 : 0), old = this.paths.get(key); if (old !== undefined) return old; const { town } = this, n = town.city.roadNodes, [from, to] = town.city.roads[road], long = Math.hypot(n[from * 2] - n[to * 2], n[from * 2 + 1] - n[to * 2 + 1]);
    const room = (node: number) => { const w = town.out[node].filter(([, r]) => r !== road).map(([, r]) => town.half(r)); return w.length ? Math.max(...w) + 0.06 : 0.04; }, a = room(from), b = long - room(to), p = b - a > 0.3 ? { key, road, s, a, b, from, to } : null; this.paths.set(key, p); return p;
  }
  private spot(p: Path, at: number, off: number): Point { const n = this.town.city.roadNodes, x = n[p.from * 2], z = n[p.from * 2 + 1], dx = n[p.to * 2] - x, dz = n[p.to * 2 + 1] - z, l = Math.hypot(dx, dz), d = (this.town.half(p.road) + FOOT + off) * p.s; return { x: x + (dx / l) * at - (dz / l) * d, z: z + (dz / l) * at + (dx / l) * d }; }
  private angle(p: Path) { const n = this.town.city.roadNodes; return Math.atan2(n[p.to * 2 + 1] - n[p.from * 2 + 1], n[p.to * 2] - n[p.from * 2]); }
  /** Which half of the footpath belongs to people who walk this way. */
  private half(p: Path, way: number) { return -p.s * way; }

  private spawn(me: Point, fresh: boolean) {
    const roads = this.town.roadsNear(me.x, me.z, 3.5); if (!roads.length) return; const p = this.path(roads[Math.floor(this.random() * roads.length)], this.random() < 0.5 ? 1 : -1); if (!p) return;
    const n = this.town.city.roadNodes, c = Math.cos(this.angle(p)), k = Math.sin(this.angle(p)), at = (me.x - n[p.from * 2]) * c + (me.z - n[p.from * 2 + 1]) * k + (this.random() - 0.5) * 8; if (at < p.a || at > p.b) return;
    const way = this.random() < 0.5 ? 1 : -1, lane = this.half(p, way), two = this.random() < 0.18, q = this.spot(p, at, lane * 0.016), d = Math.hypot(q.x - me.x, q.z - me.z); if (d > REACH || d < (fresh ? 0.15 : 2.6) || this.town.crossing(q.x, q.z, p.road, 0.02) || this.all.some((w) => Math.hypot(w.x - q.x, w.z - q.z) < 0.1)) return;
    const pace = 0.036 + this.random() * 0.022, add = (off: number, mate: number) => { const s = this.spot(p, at, off); this.all.push({ id: this.made++, path: p, at, way, off, pace, now: pace, ...s, angle: this.angle(p) + (way > 0 ? 0 : Math.PI), y: this.town.bridges.rise(p.road, at), stride: this.random() * 9, crossing: null, mate, waited: 0 }); };
    if (two) { add(lane * 0.007, this.made + 1); add(lane * 0.031, this.made - 1); } else add(lane * (0.014 + this.random() * 0.012), -1);
  }

  update(dt: number, me: Point, cars: Car[], closed: (Point & { r: number }) | null, things: (Point & { r: number })[], fresh: boolean) {
    for (let i = 0; i < (fresh ? 400 : 4) && this.all.length < this.most; i++) this.spawn(me, fresh);
    for (let i = this.all.length - 1; i >= 0; i--) { const w = this.all[i]; if (Math.hypot(w.x - me.x, w.z - me.z) > REACH + 0.8 || (closed && Math.hypot(w.x - closed.x, w.z - closed.z) < closed.r)) this.all.splice(i, 1); }
    const lead = new Map(this.all.map((w) => [w.id, w]));
    for (const w of this.all) {
      const p = w.path, mate = w.mate >= 0 && w.mate < w.id ? lead.get(w.mate) : undefined; let goal = w.pace, tx: number, tz: number;
      if (w.crossing) {
        const q = w.crossing, side = this.half(q.path, q.way) === this.half(p, w.way) ? 1 : -1, s = this.spot(q.path, q.way > 0 ? q.path.a : q.path.b, w.off * side); tx = s.x; tz = s.z; const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), step = w.now * dt;
        // Looks first, and does not stop in the middle of the road.
        if (this.free(w, dx / (d || 1), dz / (d || 1), cars)) { w.waited = 0; goal = w.pace * 1.35; } else { w.waited += dt; goal = 0; }
        w.now += (goal - w.now) * Math.min(1, dt * 6); if (d <= step + 0.002) { w.path = q.path; w.way = q.way; w.at = q.way > 0 ? q.path.a : q.path.b; w.off *= side; w.crossing = null; } else { w.x += (dx / d) * step; w.z += (dz / d) * step; this.face(w, Math.atan2(dz, dx), dt); }
        // Several people at one corner make room for each other.
        for (const o of this.all) { const ex = w.x - o.x, ez = w.z - o.z, far = Math.hypot(ex, ez); if (o === w || far > 0.026 || Math.abs(o.y - w.y) > 0.05) continue; const push = Math.min(0.026 - far, dt * 0.05), a = far > 1e-4 ? Math.atan2(ez, ex) + 0.5 : w.id; w.x += Math.cos(a) * push; w.z += Math.sin(a) * push; }
        // Steps back from a vehicle that turns in close by.
        for (const v of cars) { if (Math.abs(v.x - w.x) > 0.2 || Math.abs(v.z - w.z) > 0.2 || Math.abs(v.y - w.y) > 0.08) continue; const out = { x: w.x, z: w.z }; if (!outOf(out, v, 0.012)) continue; const ex = out.x - w.x, ez = out.z - w.z, far = Math.hypot(ex, ez), k = Math.min(1, (dt * 0.22) / (far || 1)); w.x += ex * k; w.z += ez * k; }
        w.stride += step; w.y += (this.town.deck(w.x, w.z, w.y) - w.y) * Math.min(1, dt * 10); continue;
      }
      for (const o of this.all) if (o !== w && o.path === p && o.way === w.way && !o.crossing && o.id !== w.mate && Math.abs(o.off - w.off) < 0.017) { const f = (o.at - w.at) * w.way; if ((f > 0 || (f === 0 && o.id < w.id)) && f < 0.075) goal = Math.min(goal, f < 0.042 ? o.now * 0.5 : o.now); }
      if (mate && !mate.crossing && mate.path === p && mate.way === w.way) goal = Math.max(0, mate.now + (mate.at - w.at) * w.way * 2);
      w.now += (goal - w.now) * Math.min(1, dt * 4); w.at += w.way * w.now * dt; w.stride += w.now * dt; const s = this.spot(p, w.at, w.off); for (const o of things) if (Math.abs(o.x - s.x) < 0.1 && Math.abs(o.z - s.z) < 0.1) outOfRound(s, o, o.r);
      const pull = Math.min(1, dt * 9); w.x += (s.x - w.x) * pull; w.z += (s.z - w.z) * pull; w.y = this.town.bridges.rise(p.road, w.at); this.face(w, this.angle(p) + (w.way > 0 ? 0 : Math.PI), dt);
      if (w.way > 0 ? w.at >= p.b : w.at <= p.a) { const other = mate?.crossing ?? (mate && mate.path !== p ? { path: mate.path, way: mate.way } : null); w.crossing = other ?? this.turn(w); }
    }
  }
  private face(w: Walker, to: number, dt: number) { w.angle += Math.atan2(Math.sin(to - w.angle), Math.cos(to - w.angle)) * Math.min(1, dt * 7); }
  /** The next footpath: any that starts at this corner. The way back is only for the end of a road. */
  private turn(w: Walker): { path: Path; way: 1 | -1 } {
    const p = w.path, node = w.way > 0 ? p.to : p.from, ways: { path: Path; way: 1 | -1; d: number }[] = [];
    for (const [, r] of this.town.out[node]) for (const s of [1, -1] as const) { const q = this.path(r, s); if (!q || q === p) continue; const way = q.from === node ? 1 : -1, e = this.spot(q, way > 0 ? q.a : q.b, 0), d = Math.hypot(e.x - w.x, e.z - w.z); if (d < 0.75 && Math.abs(this.town.bridges.rise(r, way > 0 ? q.a : q.b) - w.y) < 0.06) ways.push({ path: q, way, d }); }
    if (!ways.length) return { path: p, way: w.way > 0 ? -1 : 1 }; ways.sort((a, b) => a.d - b.d); return ways[Math.min(ways.length - 1, Math.floor(this.random() * this.random() * 4))];
  }
  /** Whether no vehicle is about to drive where somebody wants to step. */
  private free(w: Walker, ux: number, uz: number, cars: Car[]) {
    if (w.waited > 7) return true; const x = w.x + ux * 0.05, z = w.z + uz * 0.05;
    return !cars.some((v) => { const dx = x - v.x, dz = z - v.z; if (Math.abs(dx) > 0.6 || Math.abs(dz) > 0.6 || Math.abs(v.y - w.y) > 0.08) return false; const c = Math.cos(v.angle), k = Math.sin(v.angle), f = dx * c + dz * k, a = Math.abs(dx * k - dz * c); return a < v.wide + 0.028 && f > -v.long - 0.02 && f < v.long + 0.03 + v.speed * 0.9; });
  }
}
