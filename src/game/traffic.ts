import { SIZES, type Box } from "./solid";
import type { Point, Town } from "./town";

/** auto, taxi, car, bus, motorbike */
export type Kind = 0 | 1 | 2 | 3 | 4;
type Curve = { p: number[]; at: number; long: number; to: number; road: number; lane: number; y0: number; y1: number };
/** Someone driving past. off is how far the vehicle is from the middle of the road, to the left. */
export type Car = Box & { id: number; kind: Kind; y: number; pitch: number; road: number; from: number; at: number; lane: number; off: number; pace: number; speed: number; brake: boolean; paint: number; next: number; turn: Curve | null; waited: number };
export type Around = { me: Point & { height: number } | null; flow: Float32Array | null; blocks: Point[]; closed: (Point & { r: number }) | null; /** People who are crossing the road. */ crossing: Point[] };

const GAP = 0.03, CYCLE = 17;
/** How far the lanes are from the middle of the road. */
export const lanes = (half: number, count: number, /** Taken by pillars. */ middle = 0) => Array.from({ length: count }, (_, k) => middle + ((k + 0.5) * (half - middle)) / count);

/** Traffic around one person: it keeps left, stays in its lane, keeps its distance, turns along a curve and stops at signals. */
export class Traffic {
  readonly cars: Car[] = []; time = 0; private made = 0; private seed = 1; private readonly corners = new Map<number, { signal: boolean; group: Map<number, number>; room: Map<number, number> }>();
  constructor(private readonly town: Town, private readonly most: number) {}
  private random() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private long(road: number) { const n = this.town.city.roadNodes, [a, b] = this.town.city.roads[road]; return Math.hypot(n[a * 2] - n[b * 2], n[a * 2 + 1] - n[b * 2 + 1]); }
  private end(road: number, from: number) { const [a, b] = this.town.city.roads[road]; return from === a ? b : a; }
  /** A junction: whether it has signals, which roads are green together, and where the vehicles stop. */
  corner(node: number) {
    let c = this.corners.get(node); if (c) return c; const n = this.town.city.roadNodes, roads = this.town.out[node], room = new Map<number, number>(), group = new Map<number, number>(), turn = (to: number) => Math.atan2(n[to * 2 + 1] - n[node * 2 + 1], n[to * 2] - n[node * 2]);
    const main = roads.reduce((a, b) => (this.town.half(b[1]) > this.town.half(a[1]) ? b : a)); let least = Infinity;
    for (const [to, r] of roads) {
      const long = this.long(r), wide = Math.max(this.town.half(r), ...roads.filter((o) => o[1] !== r).map((o) => this.town.half(o[1]))); least = Math.min(least, long); room.set(r, Math.min(long * 0.42, wide + (roads.length > 2 ? 0.13 : 0.06)));
      group.set(r, Math.abs(Math.cos(turn(to) - turn(main[0]))) > 0.7 ? 0 : 1);
    }
    c = { signal: roads.length > 2 && least > 0.7 && this.town.city.roads[main[1]][3] > 1 && new Set(group.values()).size > 1, group, room }; this.corners.set(node, c); return c;
  }
  /** 0 is red, 1 yellow and 2 green, for vehicles coming along a road. */
  light(node: number, road: number) { const c = this.corner(node); if (!c.signal) return 2; const t = (this.time + ((node * 7) % CYCLE) + (c.group.get(road) ? CYCLE / 2 : 0)) % CYCLE; return t < 6 ? 2 : t < 7 ? 1 : 0; }
  private place(road: number, from: number, at: number, off: number): Point { const n = this.town.city.roadNodes, to = this.end(road, from), x = n[from * 2], z = n[from * 2 + 1], l = this.long(road) || 1, ux = (n[to * 2] - x) / l, uz = (n[to * 2 + 1] - z) / l; return { x: x + ux * at + uz * off, z: z + uz * at - ux * off }; }
  private way(road: number, from: number) { const n = this.town.city.roadNodes, to = this.end(road, from); return Math.atan2(n[to * 2 + 1] - n[from * 2 + 1], n[to * 2] - n[from * 2]); }
  private rise(road: number, from: number, at: number) { return this.town.bridges.rise(road, from === this.town.city.roads[road][0] ? at : this.long(road) - at); }

  private spawn(me: Point, fresh: boolean) {
    const { town } = this, n = town.city.roadNodes, roads = town.roadsNear(me.x, me.z, 5.5).filter((r) => this.long(r) > 0.6); if (!roads.length) return;
    let pick = this.random() * roads.reduce((s, r) => s + Math.min(6, this.long(r)) * town.city.roads[r][3], 0), road = roads[0]; for (const r of roads) { pick -= Math.min(6, this.long(r)) * town.city.roads[r][3]; if (pick <= 0) { road = r; break; } }
    const [a, b, , count] = town.city.roads[road], from = this.random() < 0.5 ? a : b, long = this.long(road), t = ((me.x - n[from * 2]) * (n[this.end(road, from) * 2] - n[from * 2]) + (me.z - n[from * 2 + 1]) * (n[this.end(road, from) * 2 + 1] - n[from * 2 + 1])) / long, at = t + (this.random() - 0.5) * 12, start = this.corner(from).room.get(road)!, stop = long - this.corner(this.end(road, from)).room.get(road)!; if (at < start || at > stop) return;
    const h = this.random(), south = n[a * 2 + 1] > 66, kind: Kind = h < 0.32 ? (south ? 1 : 0) : h < 0.42 ? 1 : h < 0.68 ? 2 : h < 0.76 && count > 1 ? 3 : 4, lane = kind === 3 || kind === 0 ? count - 1 : Math.floor(this.random() * count), off = this.offset(road, lane, kind), p = this.place(road, from, at, off), d = Math.hypot(p.x - me.x, p.z - me.z);
    if (d > 6.5 || d < (fresh ? 0.5 : 3.4) || this.cars.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < SIZES[kind][0] + o.long + 0.08)) return;
    const [l, w] = SIZES[kind], pace = 0.3 + this.random() * 0.16 + (kind === 4 ? 0.06 : kind === 3 ? -0.05 : 0);
    this.cars.push({ id: this.made++, kind, road, from, at, lane, off, ...p, y: this.rise(road, from, at), pitch: 0, angle: this.way(road, from), long: l, wide: w, pace, speed: pace * 0.7, brake: false, paint: Math.floor(this.random() * 997), next: this.choose(road, from), turn: null, waited: 0 });
  }
  private offset(road: number, lane: number, kind: Kind) { const half = this.town.half(road), l = lanes(half, this.town.city.roads[road][3], this.town.middle(road)); return Math.min(half - SIZES[kind][1] - 0.004, l[Math.min(l.length - 1, lane)]); }
  private choose(road: number, from: number) { const node = this.end(road, from), ways = this.town.out[node].filter(([, r]) => r !== road); if (!ways.length) return road; const n = this.town.city.roadNodes, face = this.way(road, from), w = ways.map(([to, r]) => (1.15 + Math.cos(Math.atan2(n[to * 2 + 1] - n[node * 2 + 1], n[to * 2] - n[node * 2]) - face)) * (1 + this.town.city.roads[r][3])); let k = this.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((k -= w[i]) <= 0) return ways[i][1]; return ways[0][1]; }

  /** Whether something in front keeps a vehicle from driving on: the free space before it. */
  private space(v: Car, s: Around) {
    const c = Math.cos(v.angle), k = Math.sin(v.angle); let free = 9;
    const see = (p: Point, long: number, wide: number, room = 0.006) => { const dx = p.x - v.x, dz = p.z - v.z; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) return; const f = dx * c + dz * k, a = Math.abs(dx * k - dz * c); if (f > 0 && a < v.wide + wide + room) free = Math.min(free, f - v.long - long); };
    for (const o of this.cars) {
      if (o === v || Math.abs(o.x - v.x) > 1 || Math.abs(o.z - v.z) > 1 || Math.abs(o.y - v.y) > 0.08) continue; const same = Math.cos(o.angle - v.angle);
      if (!v.turn && !o.turn && o.road === v.road) { if (o.from !== v.from) continue; const f = o.at - v.at; if (f > 0 && Math.abs(o.off - v.off) < v.wide + o.wide + 0.004) free = Math.min(free, f - v.long - o.long); continue; }
      if (same < -0.5 && !v.turn) continue;
      // Two that are in each other's way: the one who came first goes first.
      const dx = v.x - o.x, dz = v.z - o.z, oc = Math.cos(o.angle), ok = Math.sin(o.angle), mutual = dx * oc + dz * ok > 0 && Math.abs(dx * ok - dz * oc) < v.wide + o.wide + 0.02; if (mutual && same < 0.7 && v.id < o.id) continue;
      const reach = Math.abs(same); see(o, o.long * reach + o.wide * (1 - reach), o.wide * reach + o.long * (1 - reach));
    }
    if (s.me && Math.abs(s.me.height - v.y) < 0.08) see(s.me, 0.03, 0.022);
    for (const p of s.crossing) see(p, 0.03, 0.024); for (const p of s.blocks) see(p, 0.45, 0.3);
    return free;
  }

  update(dt: number, me: Point, s: Around) {
    this.time += dt; const { town } = this, n = town.city.roadNodes, fresh = !this.made || this.time < 0.5; for (let i = 0; i < (fresh ? 900 : 4) && this.cars.length < this.most; i++) this.spawn(me, fresh);
    for (let i = this.cars.length - 1; i >= 0; i--) { const v = this.cars[i]; if (Math.hypot(v.x - me.x, v.z - me.z) > 7.2 || (s.closed && Math.hypot(v.x - s.closed.x, v.z - s.closed.z) < s.closed.r)) this.cars.splice(i, 1); }
    for (const v of this.cars) {
      const long = this.long(v.road), node = this.end(v.road, v.from), corner = this.corner(node), stop = long - corner.room.get(v.road)!, left = stop - v.at; let free = this.space(v, s) - GAP, top = v.pace * Math.max(0.3, Math.min(1, s.flow ? Math.abs(s.flow[v.road]) : 1));
      if (v.turn) top = Math.min(top, corner.room.size > 2 || v.next === v.road ? 0.2 : 0.3);
      else if (left < 0.5) {
        const light = this.light(node, v.road), busy = town.out[node].length > 2 && this.cars.some((o) => o.turn && o !== v && Math.hypot(o.x - n[node * 2], o.z - n[node * 2 + 1]) < 0.7 && o.road !== v.road && Math.abs(o.y - v.y) < 0.08);
        if (light === 0 || (light === 1 && left > 0.1) || (busy && !corner.signal && v.waited < 3)) free = Math.min(free, left - v.long); else if (town.out[node].length > 2 && !corner.signal) top = Math.min(top, 0.24);
      }
      const goal = Math.min(top, Math.max(0, free) * 2.6), was = v.speed; v.speed = Math.max(0, goal > v.speed ? Math.min(goal, v.speed + dt * 0.35) : Math.max(goal, v.speed - dt * 1.6)); if (free <= 0) v.speed = 0; v.brake = v.speed < was - dt * 0.2 || v.speed < 0.01;
      v.waited = v.speed < 0.02 ? v.waited + dt : 0; const step = Math.min(v.speed * dt, Math.max(0, free));
      if (v.turn) {
        const q = v.turn; q.at += step; const t = Math.min(1, q.at / q.long), [x0, z0, x1, z1, x2, z2, x3, z3] = q.p, u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; v.x = b[0] * x0 + b[1] * x1 + b[2] * x2 + b[3] * x3; v.z = b[0] * z0 + b[1] * z1 + b[2] * z2 + b[3] * z3; v.y = q.y0 + (q.y1 - q.y0) * t; v.pitch = 0;
        const dx = u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2), dz = u * u * (z1 - z0) + 2 * u * t * (z2 - z1) + t * t * (z3 - z2); if (dx || dz) v.angle = Math.atan2(dz, dx);
        if (t >= 1) { v.turn = null; v.road = q.road; v.from = node; v.lane = q.lane; v.off = this.offset(q.road, q.lane, v.kind); v.at = this.corner(node).room.get(q.road)!; v.next = this.choose(v.road, v.from); }
        continue;
      }
      // Round something slower, if the lane beside it is empty.
      const count = town.city.roads[v.road][3]; if (count > 1 && v.kind !== 3 && v.speed < v.pace * 0.55 && free < 0.25 && left > 0.8 && v.waited < 6) { const lane = v.lane > 0 ? v.lane - 1 : 1, off = this.offset(v.road, lane, v.kind); if (!this.cars.some((o) => o !== v && o.road === v.road && o.from === v.from && Math.abs(o.off - off) < o.wide + v.wide + 0.006 && Math.abs(o.at - v.at) < o.long + v.long + 0.1)) v.lane = lane; }
      const want = this.offset(v.road, v.lane, v.kind), slide = Math.max(-step * 0.35, Math.min(step * 0.35, want - v.off)); v.off += slide; v.at += step;
      const p = this.place(v.road, v.from, v.at, v.off); v.x = p.x; v.z = p.z; v.y = this.rise(v.road, v.from, v.at); v.pitch = Math.atan2(this.rise(v.road, v.from, v.at + 0.04) - this.rise(v.road, v.from, v.at - 0.04), 0.08);
      const face = this.way(v.road, v.from) - (step > 1e-6 ? slide / step : 0) * 0.6; v.angle += Math.atan2(Math.sin(face - v.angle), Math.cos(face - v.angle)) * Math.min(1, dt * 8);
      if (step > 0 && v.at >= stop - 1e-4) {
        const road = v.next, back = road === v.road, lanesThere = town.city.roads[road][3], a0 = this.way(v.road, v.from), a1 = this.way(road, node), bend = Math.sin(a1 - a0), lane = back ? 0 : bend < -0.5 ? lanesThere - 1 : bend > 0.5 ? 0 : Math.min(v.lane, lanesThere - 1), start = this.corner(node).room.get(road)!, off = this.offset(road, lane, v.kind), e = this.place(road, node, start, off), d = Math.hypot(e.x - v.x, e.z - v.z), h = back ? 0.2 : d * 0.4;
        const q = [v.x, v.z, v.x + Math.cos(a0) * h, v.z + Math.sin(a0) * h, e.x - Math.cos(a1) * h, e.z - Math.sin(a1) * h, e.x, e.z]; let size = 0, px = q[0], pz = q[1]; for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t, x = u * u * u * q[0] + 3 * u * u * t * q[2] + 3 * u * t * t * q[4] + t * t * t * q[6], z = u * u * u * q[1] + 3 * u * u * t * q[3] + 3 * u * t * t * q[5] + t * t * t * q[7]; size += Math.hypot(x - px, z - pz); px = x; pz = z; }
        v.turn = { p: q, at: 0, long: size || 0.01, to: node, road, lane, y0: v.y, y1: this.rise(road, node, start) };
      }
    }
  }
}
