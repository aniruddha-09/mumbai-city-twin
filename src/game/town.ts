import { STREET } from "../data/home";
import { PLACES } from "../data/my-life";
import { Bridges } from "./bridges";
import { SIZE } from "./campus";
import { House } from "./house";
import { PLACES_OF_MINE } from "../data/goregaon";
import { Lot, PLANS } from "./lots";
import { HALL, Society } from "./society";
import { Track, type City } from "../sim/city";
import { place } from "../sim/scenarios";

export type Point = { x: number; z: number };
/** A named place that someone can start from or go to. */
export type Spot = Point & { name: string };
/** One stop of a suburban line. side 0 is the platform for trains that run up the line, side 1 the one for trains back. */
export type Stop = { line: number; index: number; hub: string; at: number; x: number; z: number; angle: number };

/** How far a platform is from the middle of the tracks, and half of its width and length. */
export const PLATFORM = { off: 0.215, half: 0.085, long: 1.2, height: 0.024 };
/** The footbridge at the end of the platforms: where it is along the track, where its stairs start and end, half its width, its height. */
export const BRIDGE = { along: 1.33, foot: 0.62, top: 0.36, half: 0.07, height: 0.2 };
/** A lane from the nearest road to the footbridge of a station. Most stations have one on each side of the tracks. */
export type Lane = { hub: string; /** The stop it leads to. Lines that share their platforms share it. */ stop: Stop; x0: number; z0: number; x1: number; z1: number; side: number };
/** gate is where it meets the footpath, out the direction away from the road. */
export type Ground = Point & { r: number; gate: Point; out: number; /** Has a name board of its own. */ own?: boolean };
const LANE = 0.13, GROUND = 0.62;

/** Everything about the city that a person on foot runs into: roads to follow, walls, platforms. */
export class Town {
  readonly tracks: (Track | null)[]; readonly stops: Stop[] = [];
  readonly lanes: Lane[] = []; /** Open pieces of ground next to a road, by the key of their place. Nothing is built on them. */ readonly grounds = new Map<string, Ground>(); /** The road in BEST Nagar. */ readonly society: Society | null = null; /** The player's bungalow across the road from it. */ readonly villa: House | null = null; /** The colony, the club, the cafes and the shops. */ readonly lots: Lot[] = [];
  readonly bridges: Bridges; /** Roads that go over on a bridge. */ readonly high = new Set<number>(); private readonly roadsAt = new Map<number, number[]>(); private readonly wallsAt = new Map<number, number[]>(); /** Roads that meet at a junction: the far end, and the road. */ readonly out: [number, number][][];

  /** blocks: x, z, width, depth, height, angle, kind for every building. solid lists the ones that are really drawn. */
  constructor(readonly city: City, private readonly blocks: Int32Array, solid?: number[]) {
    this.tracks = city.lines.map((l) => (l.kind === "local" ? new Track(l.path) : null));
    const p = [0, 0, 0];
    city.lines.forEach((l, line) => { const t = this.tracks[line]; if (t) l.stops.forEach((s, index) => { t.point(s.at, p); this.stops.push({ line, index, hub: s.hub, at: s.at, x: p[0], z: p[1], angle: p[2] }); }); });
    this.bridges = new Bridges(city); for (const r of this.bridges.raised) this.high.add(r);
    const n = city.roadNodes, put = (m: Map<number, number[]>, k: number, v: number) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
    this.out = Array.from({ length: n.length / 2 }, () => []);
    city.roads.forEach(([a, b], r) => {
      this.out[a].push([b, r]); this.out[b].push([a, r]);
      const x0 = cell(Math.min(n[a * 2], n[b * 2]) - 1, 4), x1 = cell(Math.max(n[a * 2], n[b * 2]) + 1, 4), z0 = cell(Math.min(n[a * 2 + 1], n[b * 2 + 1]) - 1, 4), z1 = cell(Math.max(n[a * 2 + 1], n[b * 2 + 1]) + 1, 4);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) put(this.roadsAt, key(x, z), r);
    });
    for (const s of this.stops) {
      if (this.lanes.some((l) => together(l.stop, s))) continue; const found: Lane[] = [];
      for (const side of [0, 1]) {
        const foot = this.spot(s, BRIDGE.along, BRIDGE.foot * (side ? -1 : 1)); let best = 7, at: Point | null = null;
        for (const r of this.roadsNear(foot.x, foot.z, 7)) { const [a, b] = city.roads[r], l = Math.hypot(n[a * 2] - n[b * 2], n[a * 2 + 1] - n[b * 2 + 1]), k = Math.max(1, Math.ceil(l / 0.25)); for (let i = 0; i <= k; i++) { const q = { x: n[a * 2] + ((n[b * 2] - n[a * 2]) * i) / k, z: n[a * 2 + 1] + ((n[b * 2 + 1] - n[a * 2 + 1]) * i) / k }, d = Math.hypot(q.x - foot.x, q.z - foot.z) + (this.high.has(r) && this.bridges.rise(r, (i / k) * l) > 0.012 ? 2.5 : 0); if (d < best && this.across(s, q.x, q.z)[1] * (side ? -1 : 1) > 0.45) { best = d; at = q; } } }
        if (at) found.push({ hub: s.hub, stop: s, x0: at.x, z0: at.z, x1: foot.x, z1: foot.z, side });
      }
      if (!found.length) { const side = 0, foot = this.spot(s, BRIDGE.along, BRIDGE.foot), at = this.nearestRoad(foot.x, foot.z); found.push({ hub: s.hub, stop: s, x0: at.x, z0: at.z, x1: foot.x, z1: foot.z, side }); }
      this.lanes.push(...found);
    }
    const [px, pz] = place(STREET.lon, STREET.lat), road = this.nearestRoad(px, pz); if (road.d < 3) {
      const [a, b] = city.roads[road.road], home = place(PLACES.goregaon.lon, PLACES.goregaon.lat), far = (i: number) => Math.hypot(n[i * 2] - home[0], n[i * 2 + 1] - home[1]), [i, j] = far(a) > far(b) ? [a, b] : [b, a], from = { x: n[i * 2], z: n[i * 2 + 1] }, dx = n[j * 2] - from.x, dz = n[j * 2 + 1] - from.z;
      const s = this.society = new Society(from, Math.atan2(dz, dx), dx * (pz - from.z) - dz * (px - from.x) > 0 ? 1 : -1); this.grounds.set("goregaon", { ...s.at(HALL.mid, 0.72), r: 0.42, gate: s.at(HALL.mid, this.half(road.road) + 0.05), out: s.out, own: true });
      // The bungalow stands on the far side of the next road.
      const spot = s.at(1.25, -0.6), k = this.nearestRoad(spot.x, spot.z), [p, q] = city.roads[k.road], way = Math.atan2(n[q * 2 + 1] - n[p * 2 + 1], n[q * 2] - n[p * 2]), right = (spot.z - k.z) * Math.cos(way) - (spot.x - k.x) * Math.sin(way) > 0; this.villa = new House({ x: k.x, z: k.z }, right ? way : way + Math.PI);
    }
    for (const [k, p] of Object.entries(PLACES)) if (p.ground && p.ground !== "hall") { const [x, z] = place(p.lon, p.lat); if (this.nearestRoad(x, z).road >= 0) this.grounds.set(k, p.ground === "beach" ? { x, z, r: GROUND, gate: { x: x + GROUND + 0.1, z }, out: Math.PI } : this.ground(x, z, p.ground === "college" ? SIZE : GROUND)); }
    for (const p of PLACES_OF_MINE) { const l = this.lot(p); if (l) this.lots.push(l); }
    const wall = (i: number) => { const o = i * 7, x = blocks[o] / 100, z = blocks[o + 1] / 100; if (this.onLane(x, z, Math.max(blocks[o + 2], blocks[o + 3]) / 200)) return; const r = Math.hypot(blocks[o + 2], blocks[o + 3]) / 200 + 0.05; for (let a = cell(x - r, 2); a <= cell(x + r, 2); a++) for (let b = cell(z - r, 2); b <= cell(z + r, 2); b++) put(this.wallsAt, key(a, b), i); };
    this.wall = wall; if (solid) this.build(solid); else for (let i = 0; i < blocks.length / 7; i++) wall(i);
  }
  private readonly wall: (i: number) => void;
  /** Adds walls, when it is only known later which buildings are drawn. */
  build(solid: number[]) { solid.forEach(this.wall); }

  /** Whether something of this size would stand in the way of a station lane or its bridge. */
  onLane(x: number, z: number, r: number) { if (this.society?.covers(x, z, r) || this.villa?.covers(x, z, r) || this.lots.some((l) => Math.abs(l.from.x - x) < 9 && Math.abs(l.from.z - z) < 9 && l.covers(x, z, r))) return true; for (const g of this.grounds.values()) if (Math.hypot(x - g.x, z - g.z) < r + g.r) return true; for (const l of this.lanes) if (toLine(x, z, l.x0, l.z0, l.x1, l.z1).d < r + LANE || Math.hypot(x - l.x1, z - l.z1) < r + 0.4) return true; return this.stops.some((s) => { const k = r + 0.12; if (Math.abs(x - s.x) > 2.5 || Math.abs(z - s.z) > 2.5) return false; const [a, b] = this.across(s, x, z); return Math.abs(a) < PLATFORM.long + 0.3 + k && Math.abs(b) < BRIDGE.foot + 0.1 + k; }); }
  /** Position measured along the track at a stop, and across it. Platform 0 is on the positive side. */
  across(s: Stop, x: number, z: number): [number, number] { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.angle), k = Math.sin(s.angle); return [dx * c + dz * k, dx * k - dz * c]; }
  spot(s: Stop, along: number, side: number): Point { const c = Math.cos(s.angle), k = Math.sin(s.angle); return { x: s.x + c * along + k * side, z: s.z + k * along - c * side }; }

  roadsNear(x: number, z: number, reach: number) {
    const out = new Set<number>();
    for (let a = cell(x - reach, 4); a <= cell(x + reach, 4); a++) for (let b = cell(z - reach, 4); b <= cell(z + reach, 4); b++) for (const r of this.roadsAt.get(key(a, b)) ?? []) out.add(r);
    return [...out];
  }
  /** The nearest point on any road, how far along that road it is (0 to 1), and how far away. */
  nearestRoad(x: number, z: number) {
    const n = this.city.roadNodes; let best = { x, z, road: -1, t: 0, d: Infinity };
    for (const reach of [1, 6, 20, 60]) {
      for (const r of this.roadsNear(x, z, reach)) {
        const [a, b] = this.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
        if (d < best.d) best = { x: px, z: pz, road: r, t, d };
      }
      if (best.d < reach) break;
    }
    return best;
  }
  /** Half the width of a road, footpaths not included. */
  half(road: number) { return 0.05 + this.city.roads[road][3] * 0.05; }
  /** The height of the road or footpath at a place, for someone who is at a height h. Under a bridge that is the ground. */
  deck(x: number, z: number, h = 0): number {
    if (!this.high.size) return 0; let best = 0, off = Infinity, over = false; const n = this.city.roadNodes, near = this.roadsNear(x, z, 0.35); if (!near.some((r) => this.high.has(r))) return 0;
    for (const r of near) { const [a, b] = this.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], q = toLine(x, z, ax, az, n[b * 2], n[b * 2 + 1]); if (q.d > this.half(r) + 0.095) continue; const y = this.high.has(r) ? this.bridges.rise(r, q.t * Math.hypot(n[b * 2] - ax, n[b * 2 + 1] - az)) : 0; if (y > 0.12) over = true; if (Math.abs(y - h) < off) { off = Math.abs(y - h); best = y; } }
    return (over && h < 0.12 && this.byRails(x, z, 0.5)) || (h < 0.05 && this.under(x, z, 0.08)) ? 0 : best;
  }
  /** Whether a footpath to a station runs here. It goes under the slopes of the bridges. */
  under(x: number, z: number, room: number) { return this.lanes.some((l) => Math.abs(l.x0 - x) < 12 && Math.abs(l.z0 - z) < 12 && toLine(x, z, l.x0, l.z0, l.x1, l.z1).d < room); }
  /** Whether somebody is up on a road bridge, and not in the station below it. */
  onDeck(p: Point & { height?: number }) { const h = p.height ?? 0; if (h < 0.03) return false; const d = this.deck(p.x, p.z, h); return d > 0.03 && Math.abs(d - h) < 0.045; }
  /** Whether the railway is this close. */
  byRails(x: number, z: number, room: number) { return this.bridges.crossings.some((c) => { if (Math.abs(c.x - x) > 3 || Math.abs(c.z - z) > 3) return false; return this.city.lines.some((l) => l.kind === "local" && l.path.some((_, i, p) => i % 2 === 0 && i + 3 < p.length && Math.abs(p[i] - x) < 14 && Math.abs(p[i + 1] - z) < 14 && toLine(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]).d < room)); }); }
  /** A place on the footpath closest to a point. */
  kerb(x: number, z: number, along = 0): Point & { angle: number } {
    const at = this.nearestRoad(x, z), [a, b] = this.city.roads[at.road], n = this.city.roadNodes, dx = n[b * 2] - n[a * 2], dz = n[b * 2 + 1] - n[a * 2 + 1], l = Math.hypot(dx, dz) || 1;
    const side = (x - at.x) * -dz + (z - at.z) * dx >= 0 ? 1 : -1, off = this.half(at.road) + 0.04, go = at.t + along / l < 0 || at.t + along / l > 1 ? -along : along; let t = Math.max(0, Math.min(1, at.t + go / l)); // turns round at the end of the road
    if (this.high.has(at.road)) for (let k = 0; k <= l && this.bridges.rise(at.road, t * l) > 0.01; k += 0.1) for (const s of [k, -k]) { const u = at.t + (go + s) / l; if (u >= 0 && u <= 1 && this.bridges.rise(at.road, u * l) <= 0.01) { t = u; break; } } // nobody stops on a bridge
    return { x: n[a * 2] + dx * t - (dz / l) * off * side, z: n[a * 2 + 1] + dz * t + (dx / l) * off * side, angle: Math.atan2(dz, dx) };
  }

  /** The nearest piece of roadside where a place fits: off every other road, off the tracks, and not on top of something else. */
  private lot(info: (typeof PLACES_OF_MINE)[number]): Lot | null {
    const [x, z] = place(info.lon, info.lat), plan = PLANS[info.kind], w = plan.w, d = plan.d, n = this.city.roadNodes; let best: Lot | null = null, least = Infinity;
    for (const r of this.roadsNear(x, z, 9)) {
      const [a, b] = this.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; if (l < Math.min(1.6, w * 0.7) || this.high.has(r)) continue; const off = this.half(r) + 0.09;
      const edge = Math.min(0.5, w * 0.35); for (let t = edge; t <= l - edge; t += 0.15) for (const side of [1, -1]) {
        const from = { x: ax + ux * t - uz * off * side, z: az + uz * t + ux * off * side }, far = Math.hypot(from.x - x, from.z - z); if (far >= least || far > 14) continue; const lot = new Lot(info, from, Math.atan2(uz, ux) + (side > 0 ? 0 : Math.PI));
        if (info.kind === "beach" && Math.cos(lot.out) > -0.6) continue; if (this.fits(lot, r, w, d)) { least = far; best = lot; }
      }
    }
    return best;
  }
  private fits(lot: Lot, own: number, w: number, d: number) {
    const n = this.city.roadNodes, mid = lot.at(0, d / 2), size = Math.hypot(w, d) / 2, near = this.roadsNear(mid.x, mid.z, size + 0.6).filter((r) => r !== own).map((r) => { const [a, b] = this.city.roads[r]; return [n[a * 2], n[a * 2 + 1], n[b * 2], n[b * 2 + 1], this.half(r) + 0.09]; });
    for (const l of this.city.lines) if (!l.underground) for (let i = 0; i + 3 < l.path.length; i += 2) if (toLine(mid.x, mid.z, l.path[i], l.path[i + 1], l.path[i + 2], l.path[i + 3]).d < size + 0.5) near.push([l.path[i], l.path[i + 1], l.path[i + 2], l.path[i + 3], l.kind === "local" ? 0.42 : 0.12]);
    const s = this.society, v = this.villa, nu = Math.ceil(d / 0.14), nv = Math.ceil(w / 0.14);
    for (let i = 0; i <= nv; i++) for (let k = 0; k <= nu; k++) { const p = lot.at(-w / 2 + (w * i) / nv, (d * k) / nu); if (near.some((q) => toLine(p.x, p.z, q[0], q[1], q[2], q[3]).d < q[4]) || s?.covers(p.x, p.z, 0.05) || v?.covers(p.x, p.z, 0.08) || this.onLane(p.x, p.z, 0.03)) return false; }
    return true;
  }

  /** The best place for an open piece of ground near a point: beside a road, away from other roads and from the tracks. */
  private ground(x: number, z: number, size: number): Ground {
    const near = this.nearestRoad(x, z), [a, b] = this.city.roads[near.road], n = this.city.roadNodes, dx = n[b * 2] - n[a * 2], dz = n[b * 2 + 1] - n[a * 2 + 1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, half = this.half(near.road); let best: Ground | null = null, most = -Infinity;
    for (let along = -3; along <= 3; along += 0.25) for (const side of [1, -1]) {
      const t = near.t * l + along; if (t < 0.3 || t > l - 0.3) continue; const at = (off: number) => ({ x: n[a * 2] + ux * t - uz * (half + off) * side, z: n[a * 2 + 1] + uz * t + ux * (half + off) * side }), c = at(size + 0.09), gate = at(0.04);
      const roads = this.roadsNear(c.x, c.z, size + 1.4).filter((r) => r !== near.road).map((r) => { const [p, q] = this.city.roads[r]; return toLine(c.x, c.z, n[p * 2], n[p * 2 + 1], n[q * 2], n[q * 2 + 1]).d - this.half(r); }), rails = this.city.lines.flatMap((line) => (line.kind === "local" ? line.path.flatMap((_, i, p) => (i % 2 || i + 3 >= p.length || Math.abs(p[i] - c.x) > 12 ? [] : [toLine(c.x, c.z, p[i], p[i + 1], p[i + 2], p[i + 3]).d - 0.25])) : []));
      const room = Math.min(size + 0.15, ...roads, ...rails), score = room - Math.abs(along) * 0.04 - (this.bridges.rise(near.road, t) > 0.012 ? 1 : 0); if (score > most) { most = score; best = { ...c, r: size, gate: { ...gate }, out: Math.atan2(c.z - gate.z, c.x - gate.x) }; }
    }
    return best ?? { x, z, r: size, gate: this.kerb(x, z), out: 0 };
  }

  /** One step on foot. Walls stop it, or make it slide along them. */
  slide(from: Point & { height?: number }, to: Point, r: number): Point {
    const p = this.along(from, to, r); if (from.height === undefined || !this.high.size) return p; this.railing(from as Point & { height: number }, p, r); return p;
  }
  private along(from: Point, to: Point, r: number): Point {
    const p = { ...to }; for (let i = 0; i < 6; i++) if (!this.clear(p, r)) return p;
    // Where two buildings stand into each other it never settles fully. A hair's breadth is close enough, else one hangs there.
    if (!this.clear({ ...p }, r * 0.85) && Math.hypot(p.x - to.x, p.z - to.z) < r) return p; return this.clear({ ...from }, r * 0.5) ? p : from;
  }
  /** The walls of the road bridges. Nobody drives over the edge from above, or through the wall from outside. Vehicles do not fit between the pillars either. */
  private railing(from: Point & { height: number }, p: Point, r: number) {
    const near = this.roadsNear(p.x, p.z, 0.4); if (!near.some((k) => this.high.has(k))) return; const n = this.city.roadNodes, h = from.height; const car = r > 0.025, all = near.map((k) => {
      const [a, b] = this.city.roads[k], x0 = n[a * 2], z0 = n[a * 2 + 1], x1 = n[b * 2], z1 = n[b * 2 + 1], long = Math.hypot(x1 - x0, z1 - z0), q = toLine(p.x, p.z, x0, z0, x1, z1), was = toLine(from.x, from.z, x0, z0, x1, z1), high = this.high.has(k); return { k, x0, z0, x1, z1, q, was, out: this.half(k) + 0.09, y: high ? this.bridges.rise(k, q.t * long) : 0, y0: high ? this.bridges.rise(k, was.t * long) : 0 }; });
    if (h > 0.02 && all.some((o) => o.was.d <= o.out && Math.abs(o.y0 - h) < 0.05)) { // up on the road
      // Where roads meet on a slope their heights differ a little, and the corner between them is open.
      const meets = new Set(all.flatMap((o) => this.city.roads[o.k].slice(0, 2) as number[]).filter((e) => this.out[e].length > 1 && Math.hypot(n[e * 2] - p.x, n[e * 2 + 1] - p.z) < 0.55));
      let best = all[0], most = Infinity; for (const o of all) { const over = o.q.d - (o.out - r), [a, b] = this.city.roads[o.k]; if ((Math.abs(o.y - h) < 0.07 || meets.has(a) || meets.has(b)) && over < most) { most = over; best = o; } } if (most <= 0 || most === Infinity) return;
      const mx = best.x0 + (best.x1 - best.x0) * best.q.t, mz = best.z0 + (best.z1 - best.z0) * best.q.t, k = (best.out - r) / best.q.d; p.x = mx + (p.x - mx) * k; p.z = mz + (p.z - mz) * k; return;
    }
    if (h > 0.02 || (!car && this.under(p.x, p.z, 0.1))) return;
    for (const o of all) { // down beside it
      const wall = o.out + 0.008, d = Math.hypot(p.x - (o.x0 + (o.x1 - o.x0) * o.q.t), p.z - (o.z0 + (o.z1 - o.z0) * o.q.t)); if (o.y < 0.012 || o.was.d < wall - 0.004 || d >= wall + r || d < 1e-6 || o.q.t <= 0 || o.q.t >= 1) continue; if (o.y >= 0.17 && !car) continue;
      const mx = o.x0 + (o.x1 - o.x0) * o.q.t, mz = o.z0 + (o.z1 - o.z0) * o.q.t, ux = (p.x - mx) / d, uz = (p.z - mz) / d, edge = this.half(o.k) + 0.045; if (this.crossing(mx + ux * edge, mz + uz * edge, o.k, 0.02)) continue; p.x = mx + ux * (wall + r); p.z = mz + uz * (wall + r);
    }
  }
  private stood: (Point & { angle: number; road: number })[] | null = null; private readonly split = new Set<number>();
  /** The pillars of the metro. On a road they stand in the middle, and never on a junction. */
  get piers() {
    if (this.stood) return this.stood; this.stood = []; const p = [0, 0, 0], n = this.city.roadNodes;
    for (const l of this.city.lines) if (l.kind === "metro" && !l.underground) { const t = new Track(l.path); for (let d = 0.2; d < t.length; d += 0.8) { t.point(d, p); if (this.byRails(p[0], p[1], 0.3) || this.stops.some((s) => Math.hypot(s.x - p[0], s.z - p[1]) < 0.9)) continue; const c = Math.cos(p[2]), k = Math.sin(p[2]);
      // The closest place that stands in nobody's lane: off the road, or right in the middle of one.
      for (let i = 0, off = 0; i < 15; i++, off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.02) {
        let q: Point = { x: p[0] - k * off, z: p[1] + c * off }, road = -1; const own = this.nearestRoad(q.x, q.z); if (own.road >= 0 && own.d < this.half(own.road) + 0.025) { road = own.road; q = { x: own.x, z: own.z }; if (Math.hypot(q.x - p[0], q.z - p[1]) > 0.16) continue; }
        if (this.roadsNear(q.x, q.z, 0.5).some((r) => { const [a, b] = this.city.roads[r]; if (r === road) return [a, b].some((e) => Math.hypot(n[e * 2] - q.x, n[e * 2 + 1] - q.z) < (this.out[e].length > 2 ? 0.42 : 0.1)); return toLine(q.x, q.z, n[a * 2], n[a * 2 + 1], n[b * 2], n[b * 2 + 1]).d < this.half(r) + 0.025; })) continue;
        if (road >= 0) this.split.add(road); this.stood.push({ ...q, angle: p[2], road }); break;
      } } }
    return this.stood;
  }
  /** How much of the middle of a road the metro takes. */
  middle(road: number) { return this.piers.length && this.split.has(road) ? 0.032 : 0; }
  /** Moves a point out of any building it is inside. The camera looks over low walls. */
  clear(p: Point, r: number, low = true) {
    let hit = false; const s = this.society, h = this.villa; if (h && Math.abs(p.x - h.from.x) < 3 && Math.abs(p.z - h.from.z) < 3) for (const o of h.blocks) if ((low || !o.low) && push(p, o.x, o.z, o.w / 2 + r, o.d / 2 + r, o.angle)) hit = true;
    if (s && Math.abs(p.x - s.from.x) < 5 && Math.abs(p.z - s.from.z) < 5) for (const o of s.blocks) if (push(p, o.x, o.z, o.w / 2 + r, o.d / 2 + r, o.angle)) hit = true;
    for (const l of this.lots) if (Math.abs(p.x - l.from.x) < l.reach && Math.abs(p.z - l.from.z) < l.reach) { if (r > 0.025 && l.bar && push(p, l.bar.x, l.bar.z, l.bar.w / 2 + r, l.bar.d / 2 + r, l.bar.angle)) hit = true; for (const o of l.blocks) if ((low || !o.low) && push(p, o.x, o.z, o.w / 2 + r, o.d / 2 + r, o.angle)) hit = true; }
    for (const i of this.wallsAt.get(key(cell(p.x, 2), cell(p.z, 2))) ?? []) {
      const o = i * 7, b = this.blocks; if (push(p, b[o] / 100, b[o + 1] / 100, b[o + 2] / 200 + r, b[o + 3] / 200 + r, b[o + 5] / 1000)) hit = true;
    }
    return hit;
  }

  /** Shortest way along the roads as a flat [x, z, …] path with the road used for each piece. Closed roads are left out if there is another way. */
  route(from: Point, to: Point, avoid: (road: number) => boolean = () => false): { path: number[]; roads: number[]; length: number } {
    const n = this.city.roadNodes, a = this.nearestRoad(from.x, from.z), b = this.nearestRoad(to.x, to.z), straight = { path: [from.x, from.z, to.x, to.z], roads: [a.road], length: Math.hypot(from.x - to.x, from.z - to.z) };
    if (a.road === b.road) return { path: [a.x, a.z, b.x, b.z], roads: [a.road], length: Math.hypot(a.x - b.x, a.z - b.z) };
    if (a.road < 0 || b.road < 0) return straight;
    const cost = new Float64Array(this.out.length).fill(Infinity), via = new Int32Array(this.out.length).fill(-1), back = new Int32Array(this.out.length).fill(-1), heap: [number, number][] = [];
    const push = (c: number, node: number) => { let i = heap.push([c, node]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], end = heap.pop()!; if (heap.length) { heap[0] = end; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
    const long = (r: number) => { const [p, q] = this.city.roads[r]; return Math.hypot(n[p * 2] - n[q * 2], n[p * 2 + 1] - n[q * 2 + 1]); }, price = (r: number) => (avoid(r) ? 400 : 1);
    const [a0, a1] = this.city.roads[a.road], [b0, b1] = this.city.roads[b.road], la = long(a.road) * price(a.road), lb = long(b.road) * price(b.road);
    cost[a0] = la * a.t; cost[a1] = la * (1 - a.t); push(cost[a0], a0); push(cost[a1], a1);
    let best = Infinity, end = -1;
    while (heap.length) {
      const [c, node] = pop(); if (c > cost[node]) continue; if (c >= best) break;
      if (node === b0 && c + lb * b.t < best) { best = c + lb * b.t; end = node; } if (node === b1 && c + lb * (1 - b.t) < best) { best = c + lb * (1 - b.t); end = node; }
      for (const [next, r] of this.out[node]) { const d = c + long(r) * price(r); if (d < cost[next]) { cost[next] = d; via[next] = r; back[next] = node; push(d, next); } }
    }
    if (end < 0) return straight;
    const nodes: number[] = [], roads: number[] = [b.road]; for (let k = end; k >= 0; k = back[k]) { nodes.unshift(k); if (via[k] >= 0) roads.unshift(via[k]); } roads.unshift(a.road);
    const path = [a.x, a.z, ...nodes.flatMap((k) => [n[k * 2], n[k * 2 + 1]]), b.x, b.z]; let length = 0; for (let i = 2; i < path.length; i += 2) length += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    return { path, roads, length };
  }

  /** From somewhere in a station to one side of its tracks, over the bridge if need be. a and b are the place along and across the track. */
  private cross(s: Stop, a: number, b: number, side: number): Point[] {
    const at = b > 0 ? 0 : 1, foot = (k: number) => this.spot(s, BRIDGE.along, BRIDGE.foot * (k ? -1 : 1)), on = Math.abs(a - BRIDGE.along) < 0.1;
    if (on && Math.abs(b) < BRIDGE.foot - 0.06) return [foot(side)]; // already on the bridge
    return at === side ? [] : on ? [foot(side)] : [foot(at), foot(side)];
  }
  /** Whether a point is on a road or its footpath. */
  onRoad(x: number, z: number) { const r = this.nearestRoad(x, z); return r.road >= 0 && r.d < this.half(r.road) + 0.06; }
  /** Whether another road runs through this spot. */
  crossing(x: number, z: number, own: number, room: number) { const n = this.city.roadNodes; return this.roadsNear(x, z, 0.4).some((r) => { if (r === own) return false; const [a, b] = this.city.roads[r]; return toLine(x, z, n[a * 2], n[a * 2 + 1], n[b * 2], n[b * 2 + 1]).d < this.half(r) + room; }); }
  /** The better of the two ways into a station, coming along the roads. */
  entrance(from: Point, stop: Stop, side: number, avoid?: (road: number) => boolean) {
    const ways = this.lanes.filter((l) => together(l.stop, stop)).map((lane) => { const r = this.route(from, { x: lane.x0, z: lane.z0 }, avoid); return { lane, route: r, length: r.length + size(lane) + (lane.side === side ? 0 : 1.2) }; });
    return ways.reduce((a, b) => (b.length < a.length ? b : a));
  }
  /** Whether someone stands on the platforms or the bridge of a station. */
  private above(s: Stop, p: Point) { const [a, b] = this.across(s, p.x, p.z); return (Math.abs(a) < PLATFORM.long && Math.abs(b) < PLATFORM.off + PLATFORM.half) || (Math.abs(a - BRIDGE.along) < 0.1 && Math.abs(b) < BRIDGE.foot - 0.04); }
  /** The way on foot, as a flat path. Stations are reached and left by their lanes, and tracks are crossed by the bridge. */
  way(from: Point & { height?: number }, to: Point, stop: Stop | null, side: number, avoid?: (road: number) => boolean): number[] {
    const over = this.onDeck(from), flat = (...p: Point[]) => p.flatMap((a) => [a.x, a.z]), road = over || this.onRoad(from.x, from.z) && !this.stops.some((s) => this.above(s, from)), // some roads run under a station
       foot = (l: Lane) => ({ x: l.x1, z: l.z1 }), gate = (l: Lane) => ({ x: l.x0, z: l.z0 }), on = (l: Lane) => toLine(from.x, from.z, l.x0, l.z0, l.x1, l.z1);
    const inside = (s: Stop) => { const [a, b] = this.across(s, from.x, from.z); return Math.abs(a) < 1.7 && Math.abs(b) < 0.75 ? ([a, b] as const) : null; }, near = this.lanes.reduce((a, b) => (on(b).d < on(a).d ? b : a));
    if (stop) {
      const here = over ? null : inside(stop); if (here) return flat(from, ...this.cross(stop, here[0], here[1], side), to);
      const across = (l: Lane) => (l.side === side ? [] : this.cross(stop, BRIDGE.along, BRIDGE.foot * (l.side ? -1 : 1), side));
      if (together(near.stop, stop) && on(near).d < (road ? 0.12 : 1.2)) return flat(from, foot(near), ...across(near), to);
      const { lane, route } = this.entrance(from, stop, side, avoid); return [...flat(from), ...route.path.slice(road ? 2 : 0), ...flat(foot(lane), ...across(lane), to)];
    }
    if (road) return [...flat(from), ...this.route(from, to, avoid).path.slice(2), ...flat(to)]; // no need to go back to the middle of the road
    const s = over ? undefined : this.stops.find((x) => inside(x)), out = on(near).d < 0.12;
    if (out && !s) return [...flat(from, gate(near)), ...this.route(gate(near), to, avoid).path, ...flat(to)];
    if (s) { const [a, b] = inside(s)!, ways = this.lanes.filter((l) => together(l.stop, s)).map((l) => { const r = this.route(gate(l), to, avoid), c = this.cross(s, a, b, l.side); const steps = out && l === near ? [from, gate(l)] : [from, ...c, foot(l), gate(l)]; return { path: [...flat(...steps), ...r.path, ...flat(to)], length: r.length + steps.reduce((d, q, i) => (i ? d + Math.hypot(q.x - steps[i - 1].x, q.z - steps[i - 1].z) : 0), 0) }; }); if (ways.length) return ways.reduce((x, y) => (y.length < x.length ? y : x)).path; }
    if (on(near).d < Math.min(1.2, this.nearestRoad(from.x, from.z).d)) return [...flat(from, gate(near)), ...this.route(gate(near), to, avoid).path, ...flat(to)];
    return [...flat(from), ...this.route(from, to, avoid).path, ...flat(to)];
  }

  /** The middle of a platform. */
  platform(s: Stop, side: number, along = 0): Point { const k = PLATFORM.off * (side ? -1 : 1); return { x: s.x + Math.sin(s.angle) * k + Math.cos(s.angle) * along, z: s.z - Math.cos(s.angle) * k + Math.sin(s.angle) * along }; }
}
/** Moves a point out of a turned box, the shortest way. */
function push(p: Point, x: number, z: number, w: number, d: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle), dx = p.x - x, dz = p.z - z; let u = dx * c + dz * s, v = -dx * s + dz * c; if (Math.abs(u) >= w || Math.abs(v) >= d) return false;
  if (w - Math.abs(u) < d - Math.abs(v)) u = u < 0 ? -w : w; else v = v < 0 ? -d : d; p.x = x + u * c - v * s; p.z = z + u * s + v * c; return true;
}
export const together = (a: Stop, b: Stop) => a.hub === b.hub && Math.hypot(a.x - b.x, a.z - b.z) < 0.15;
const size = (l: Lane) => Math.hypot(l.x0 - l.x1, l.z0 - l.z1);
export function toLine(x: number, z: number, x0: number, z0: number, x1: number, z1: number) { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); return { t, d: Math.hypot(x - x0 - dx * t, z - z0 - dz * t) }; }
const cell = (v: number, size: number) => Math.floor(v / size), key = (a: number, b: number) => (a + 5000) * 10000 + b + 5000;

export type Step = { kind: "train"; line: number; side: number; from: Stop; to: Stop } | { kind: "walk"; to: Spot };
const WALK = 0.0139 / 1.25, TRAIN = 0.1, WAIT = 210; // 100 m per second on the streets, and on a train with its halts; seconds

/** The quickest way by foot and train, with at most one change. */
export function planTrip(town: Town, from: Point, to: Spot): { steps: Step[]; seconds: number } {
  const walk = (a: Point, b: Point) => { const d = Math.hypot(a.x - b.x, a.z - b.z); return Math.min(d / WALK, 240 + (d * 1.3) / 0.045); }; // long walks are done by auto
  const byLine = new Map<number, Stop[]>(); for (const s of town.stops) { const l = byLine.get(s.line); if (l) l.push(s); else byLine.set(s.line, [s]); }
  let best = walk(from, to), steps: Step[] = []; const last: Step = { kind: "walk", to }, ride = (a: Stop, b: Stop) => WAIT + Math.abs(a.at - b.at) / TRAIN, leg = (a: Stop, b: Stop): Step => ({ kind: "train", line: a.line, side: b.at > a.at ? 0 : 1, from: a, to: b });
  const near = (p: Point) => [...town.stops].sort((a, b) => walk(p, a) - walk(p, b)).slice(0, 9), starts = near(from), ends = near(to);
  for (const a of starts) for (const d of ends) {
    if (a.hub === d.hub) continue; const base = walk(from, a) + walk(d, to);
    if (a.line === d.line) { const c = base + ride(a, d); if (c < best) { best = c; steps = [leg(a, d)]; } continue; }
    for (const b of byLine.get(a.line)!) for (const c of byLine.get(d.line)!) if (b.hub === c.hub && b.hub !== a.hub && c.hub !== d.hub) { const t = base + ride(a, b) + ride(c, d) + 120; if (t < best) { best = t; steps = [leg(a, b), leg(c, d)]; } }
  }
  return { steps: [...steps, last], seconds: best };
}
