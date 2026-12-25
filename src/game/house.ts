import type { Block as Solid } from "./society";
import type { Point } from "./town";

/** The bungalow. v runs along its road and u away from it, both from the middle of the plot at the road. y is up. */
export const PLOT = { v0: -0.95, v1: 0.86, u0: 0.215, u1: 1.31 };
export const HOUSE = { v0: -0.05, v1: 0.75, u0: 0.62, u1: 1.2, wall: 0.012, high: 0.15, door: 0.12, wide: 0.05, mid: 0.42, arch: 0.74 };
export const GARAGE = { v0: -0.86, v1: -0.05, u0: 0.68, u1: 1.06, high: 0.15, bays: [-0.735, -0.575, -0.36, -0.25, -0.14], u: 0.86 };
export const GATE = { v: -0.3, half: 0.13 }, CABIN = [-0.56, -0.47, 0.235, 0.32] as const, POOL = [0.34, 0.74, 0.3, 0.48] as const;
/** The stairs go up towards the garage: v from the lowest step to the highest. */
export const STAIRS = { low: 0.36, high: 0.06, u0: 1.1, u1: HOUSE.u1 };
export const BALCONY = { v0: -0.05, v1: 0.42, u0: 0.5 };
/** From, to along v, and from, to along u. low is something that one can look over. */
export type Piece = [number, number, number, number, low?: boolean];
export const THINGS: { floor: 0 | 1; what: "bed" | "sofa" | "table" | "tv" | "dining" | "counter" | "fridge" | "temple" | "plant" | "pool" | "king" | "desk" | "wardrobe" | "bags" | "screen" | "shelf"; at: [number, number, number, number] }[] = [
  { floor: 0, what: "bed", at: [-0.036, 0.018, 0.78, 0.89] }, { floor: 0, what: "sofa", at: [0.19, 0.235, 0.87, 1.01] }, { floor: 0, what: "table", at: [0.28, 0.32, 0.9, 0.98] }, { floor: 0, what: "tv", at: [0.396, 0.414, 0.86, 1.02] }, { floor: 0, what: "temple", at: [0.33, 0.4, 0.632, 0.672] }, { floor: 0, what: "plant", at: [-0.036, -0.006, 0.636, 0.666] },
  { floor: 0, what: "dining", at: [0.545, 0.625, 0.86, 1.02] }, { floor: 0, what: "counter", at: [0.712, 0.744, 0.64, 1.1] }, { floor: 0, what: "fridge", at: [0.7, 0.744, 1.13, 1.18] },
  { floor: 1, what: "pool", at: [0.17, 0.27, 0.78, 0.94] }, { floor: 1, what: "bags", at: [-0.02, 0.03, 0.82, 0.98] }, { floor: 1, what: "screen", at: [-0.044, -0.034, 0.8, 1] }, { floor: 1, what: "shelf", at: [0.33, 0.4, 0.632, 0.655] },
  { floor: 1, what: "king", at: [0.63, 0.744, 0.86, 1.02] }, { floor: 1, what: "desk", at: [0.47, 0.6, 1.15, 1.19] }, { floor: 1, what: "wardrobe", at: [0.66, 0.744, 1.14, 1.194] },
];
const t = HOUSE.wall / 2, H = HOUSE;
/** A wall along the road with one opening. */
const front = (a: number, b: number, u: number, hole: number, half: number): Piece[] => [[a, hole - half, u - t, u + t], [hole + half, b, u - t, u + t]];
const rooms = (floor: 0 | 1): Piece[] => [
  ...front(H.v0, H.v1, H.u0, H.door, H.wide), [H.v0, H.v1, H.u1 - t, H.u1 + t], [H.v0 - t, H.v0 + t, H.u0, H.u1], [H.v1 - t, H.v1 + t, H.u0, H.u1],
  [H.mid - t, H.mid + t, H.u0, H.arch - H.wide], [H.mid - t, H.mid + t, H.arch + H.wide, H.u1], [STAIRS.high, STAIRS.low, STAIRS.u0 - 0.008, STAIRS.u0 + 0.004],
  floor ? [STAIRS.low, STAIRS.low + 0.01, STAIRS.u0, H.u1] : [STAIRS.high - 0.01, STAIRS.high, STAIRS.u0, H.u1], ...THINGS.filter((x) => x.floor === floor).map((x): Piece => x.at),
];
const P = PLOT, G = GARAGE;
const PIECES: [Piece[], Piece[]] = [
  [...rooms(0), [G.v0, G.v1, G.u1 - t, G.u1 + t], [G.v0 - t, G.v0 + t, G.u0, G.u1], [-0.475, -0.46, G.u0, G.u0 + 0.02], [...POOL, true], [...CABIN],
    ...front(P.v0, P.v1, P.u0, GATE.v, GATE.half).map((p): Piece => [p[0], p[1], p[2], p[3], true]), [P.v0, P.v1, P.u1 - t, P.u1 + t, true], [P.v0 - t, P.v0 + t, P.u0, P.u1, true], [P.v1 - t, P.v1 + t, P.u0, P.u1, true]],
  [...rooms(1), [BALCONY.v0, BALCONY.v1, BALCONY.u0 - t, BALCONY.u0 + t], [BALCONY.v0 - t, BALCONY.v0 + t, BALCONY.u0, H.u0], [BALCONY.v1 - t, BALCONY.v1 + t, BALCONY.u0, H.u0]],
];

/** Where things are in and around the bungalow, and what is in the way there. Rules only, no drawing. */
export class House {
  /** Everything on the ground, for people, vehicles and the camera. */ readonly blocks: (Solid & { low: boolean })[];
  /** from is the middle of the plot on the road, angle the way that v goes. u is then to the right of it. */
  constructor(readonly from: Point, readonly angle: number) { this.blocks = PIECES[0].map(([a, b, c, d, low]) => ({ ...this.at((a + b) / 2, (c + d) / 2), w: b - a, d: d - c, angle, low: !!low })); }
  /** Away from the road. */
  get out() { return this.angle + Math.PI / 2; }
  at(v: number, u: number): Point { const c = Math.cos(this.angle), s = Math.sin(this.angle); return { x: this.from.x + c * v - s * u, z: this.from.z + s * v + c * u }; }
  local(p: Point) { const c = Math.cos(this.angle), s = Math.sin(this.angle), dx = p.x - this.from.x, dz = p.z - this.from.z; return { v: dx * c + dz * s, u: dz * c - dx * s }; }
  covers(x: number, z: number, r: number) { const { v, u } = this.local({ x, z }); return v > P.v0 - r && v < P.v1 + r && u > P.u0 - 0.03 - r && u < P.u1 + r; }
  /** Behind the compound wall. */
  onPlot(p: Point, r = 0) { const { v, u } = this.local(p); return v > P.v0 - r && v < P.v1 + r && u > P.u0 - r && u < P.u1 + r; }
  /** In one of the rooms. */
  inside(p: Point) { const { v, u } = this.local(p); return v > H.v0 && v < H.v1 && u > H.u0 - 0.004 && u < H.u1; }
  /** How far up the stairs somebody is, from 0 to 1, or null. */
  climb(p: Point) { const { v, u } = this.local(p); return u > STAIRS.u0 && u < STAIRS.u1 && v < STAIRS.low && v > STAIRS.high ? (STAIRS.low - v) / (STAIRS.low - STAIRS.high) : null; }
  /** One step on foot, on the ground or upstairs. */
  slide(to: Point, floor: 0 | 1, r: number): Point {
    const p = this.local(to);
    for (let k = 0; k < 3; k++) for (const [a, b, c, d] of PIECES[floor]) { if (p.v <= a - r || p.v >= b + r || p.u <= c - r || p.u >= d + r) continue; const sides = [p.v - a + r, b + r - p.v, p.u - c + r, d + r - p.u], least = Math.min(...sides); if (least === sides[0]) p.v = a - r; else if (least === sides[1]) p.v = b + r; else if (least === sides[2]) p.u = c - r; else p.u = d + r; }
    return this.at(p.v, p.u);
  }
  /** Which room somebody is in. */
  room(p: Point, floor: 0 | 1) { const { v, u } = this.local(p); return floor ? (u < H.u0 ? "On the balcony" : v > H.mid ? "Your room" : "Upstairs, the games lounge") : v > H.mid ? "Kitchen" : "Living room"; }
  /** The way over the ground from one place to another, through the gate and the front door. */
  way(from: Point, to: Point): Point[] {
    const zone = (p: Point) => { if (!this.onPlot(p)) return 0; if (!this.inside(p)) return 1; return this.local(p).v > H.mid ? 3 : 2; }, doors: [Point, Point][] = [[this.at(GATE.v, P.u0 - 0.06), this.at(GATE.v, P.u0 + 0.08)], [this.at(H.door, H.u0 - 0.06), this.at(H.door, H.u0 + 0.05)], [this.at(H.mid - 0.05, H.arch), this.at(H.mid + 0.05, H.arch)]];
    const a = zone(from), b = zone(to), out: Point[] = [from]; if (a < b) for (let i = a; i < b; i++) out.push(...doors[i]); else for (let i = a - 1; i >= b; i--) out.push(doors[i][1], doors[i][0]); out.push(to); const d = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
    while (out.length > 2 && d(from, out[2]) < d(out[1], out[2]) + 0.003) out.splice(1, 1); return out; // already past it
  }
}
