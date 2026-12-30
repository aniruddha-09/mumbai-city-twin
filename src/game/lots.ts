import type { Kind, PlaceInfo } from "../data/goregaon";
import { RIVER } from "./slides";
import type { Point } from "./town";

/** From, to along v, and from, to along u. low is something that one can look over. */
export type Piece = [number, number, number, number, low?: boolean];
/** Something to do. at is where one stands, seat is where one sits. */
export type Spot = { id: string; v: number; u: number; r?: number };
export type Block = Point & { w: number; d: number; angle: number; low: boolean };
type Plan = { w: number; d: number; pieces: Piece[]; /** Where one comes in from the footpath. */ gate: number; /** Doors on the way to a spot inside a room. */ door?: { v: number; u: number }; room?: Piece; spots: Spot[]; /** Room that is kept free of buildings, if it is more. */ wide?: number; deep?: number };

const T = 0.006;
/** Four walls with one door in the front. */
const walls = ([a, b, c, d]: Piece, door: number, half = 0.055): Piece[] => [[a, door - half, c - T, c + T], [door + half, b, c - T, c + T], [a, b, d - T, d + T], [a - T, a + T, c, d], [b - T, b + T, c, d]];
const tables = (vs: number[], u: number): Piece[] => vs.map((v): Piece => [v - 0.018, v + 0.018, u - 0.018, u + 0.018, true]);

/** The pool of the club, and everything else in it. One length of the pool is one lap. */
export const POOL = { v0: -1.6, v1: 0.2, u0: 0.42, u1: 1.18, lanes: 8 }, lane = (i: number) => POOL.u0 + ((i + 0.5) * (POOL.u1 - POOL.u0)) / POOL.lanes;
export const TENNIS = { u: 1.18, v: [0.98, 1.4], long: 0.115, wide: 0.064 }, COURT = { u: 0.56, v: [0.86, 1.22], long: 0.42, wide: 0.19 }, CARROM = { v: 1.55, u: [0.42, 0.66] }, FLOOR: Piece = [0.36, 1.62, 1.62, 2.4], BOOTH: Piece = [0.86, 1.12, 2.28, 2.33, true], BAR: Piece = [1.48, 1.52, 1.72, 2.16, true];
export const FOOD = { u: 2.02, at: [-1.38, -1, -0.62, -0.24], tables: [-1.38, -1, -0.62, -0.24], tableU: 1.68 };
export const GYM: Piece = [-0.47, 0.47, 0.14, 0.8], THINGS = { bench: { v: -0.26, u: 0.56 }, mill: { v: 0.27, u: 0.6 }, rack: { v: 0, u: 0.74 }, bag: { v: 0.36, u: 0.3 } };
export const KATTA = { v: 0.42, u: 0.52 }, HOUSES: Piece[] = [[-1.34, -0.24, 0.8, 1.12], [-1.34, -0.24, 1.36, 1.68], [-1.34, -0.24, 1.9, 2.22], [0.24, 1.34, 1.02, 1.34], [0.24, 1.34, 1.56, 1.88], [0.5, 1.34, 2.04, 2.24]];
export const SEA = 1.55;
export const TERRACE = { u: 0.19, v: [-0.25, 0, 0.25] };
/** Ani's Beach: a cafe on the sand, and the big heart at the water. */
export const SHACK: Piece = [-1.12, -0.42, 0.6, 0.86], SANDS = { u: 1.2, v: [-1.02, -0.7, -0.38] }, HEART = { v: 0.12, u: 1.46 };
/** Ani's Waterpark. */
export const COUNTER: Piece = [-2.36, -1.42, 0.74, 0.98], LAWN = { u: 0.4, v: [-2.26, -1.98, -1.7, -1.42] }, RAIN: Piece = [1.46, 2.34, 0.3, 0.92], VOLLEY = { v: 0.78, u: 0.66, long: 0.46, wide: 0.3 }, FIGHT = { v: -0.74, me: 0.42, they: 0.9, half: 0.26, walls: [-0.18, 0, 0.18] }, SPLASH: Piece = [-0.78, 0.78, 1.38, 1.9], WAVES: Piece = [-2.42, -1.18, 1.44, 3.1];
/** The house of Bada Boss: the garden with the pool in front, then the living room between the bedroom and the kitchen, and the small room behind. */
export const VILLA: Piece = [-1.2, 1.2, 0.5, 2.1], GLASS = 1.1, SIDES = [-0.42, 0.5] as const, SMALL: Piece = [-0.14, 0.26, 1.8, 2.1], DIP: Piece = [-1.02, -0.5, 0.66, 0.94, true], STAGE = { v: 0.05, u: 1.38 };
export const SOFAS: Piece[] = [[-0.36, -0.28, 1.5, 1.74, true], [0.38, 0.46, 1.5, 1.74, true], [-0.28, -0.06, 1.68, 1.74, true], [0.18, 0.38, 1.68, 1.74, true]], ROUND: Piece = [0.56, 0.86, 0.66, 0.84, true], ISLAND: Piece = [0.88, 1.1, 1.6, 1.7, true], STOVE: Piece = [0.62, 1.18, 2, 2.09, true], BEDS = [-1.09, -0.92, -0.75, -0.58], BED = { wide: 0.12, u0: 1.86, u1: 2.09 };
export type RoomName = "garden" | "living" | "kitchen" | "bedroom";
/** Where the housemates stand. */
export const HOUSE_SPOTS: Record<RoomName, { v: number; u: number }[]> = { garden: [{ v: 0.28, u: 0.72 }, { v: -0.3, u: 0.78 }, { v: 0.98, u: 0.96 }, { v: -0.8, u: 1.02 }], living: [{ v: -0.2, u: 1.22 }, { v: 0.3, u: 1.52 }, { v: -0.16, u: 1.56 }, { v: 0.34, u: 1.2 }], kitchen: [{ v: 0.72, u: 1.9 }, { v: 0.66, u: 1.6 }, { v: 1.06, u: 1.46 }], bedroom: [{ v: -0.92, u: 1.32 }, { v: -0.66, u: 1.66 }, { v: -1.06, u: 1.68 }] };
/** From the living room through the door of each other room. */
export const DOORS: Record<Exclude<RoomName, "living">, { v: number; u: number }[]> = { garden: [{ v: 0, u: 1.17 }, { v: 0, u: 1.03 }], kitchen: [{ v: 0.44, u: 1.34 }, { v: 0.56, u: 1.34 }], bedroom: [{ v: -0.36, u: 1.34 }, { v: -0.48, u: 1.34 }] };
/** Where people sit down to eat. */
export const TABLES: Partial<Record<Kind, { v: number[]; u: number; /** Where one gets up. */ up: number }>> = { eat: { ...TERRACE, up: 0.1 }, cafe: { ...TERRACE, up: 0.1 }, club: { v: FOOD.tables, u: FOOD.tableU, up: 0.12 }, beach: { ...SANDS, up: -0.12 }, park: { ...LAWN, up: 0.12 } };

export const PLANS: Record<Kind, Plan> = {
  eat: { w: 0.84, d: 0.66, gate: 0, pieces: [[-0.38, 0.38, 0.36, 0.64], ...tables(TERRACE.v, TERRACE.u)], spots: [{ id: "eat", v: 0.125, u: 0.3, r: 0.17 }] },
  cafe: { w: 0.84, d: 0.66, gate: 0.125, pieces: [[-0.38, 0.38, 0.36, 0.64], ...tables(TERRACE.v, TERRACE.u)], spots: [{ id: "eat", v: 0.125, u: 0.3, r: 0.17 }] },
  shop: { w: 0.46, d: 0.4, gate: 0, pieces: [[-0.2, 0.2, 0.2, 0.38], [-0.17, -0.05, 0.13, 0.17, true], [0.05, 0.17, 0.13, 0.17, true]], spots: [{ id: "buy", v: 0, u: 0.12, r: 0.12 }] },
  home: { w: 0.6, d: 0.56, gate: 0, pieces: [[-0.24, 0.24, 0.22, 0.52]], spots: [{ id: "door", v: 0, u: 0.16 }] },
  temple: { w: 0.7, d: 0.66, gate: 0, pieces: [[-0.17, 0.17, 0.26, 0.6]], spots: [{ id: "pray", v: 0, u: 0.2 }] },
  studio: { w: 1.1, d: 0.74, gate: 0, pieces: [[-0.46, -0.13, 0.08, 0.14], [0.13, 0.46, 0.08, 0.14], [-0.46, 0.46, 0.4, 0.7]], spots: [{ id: "film", v: 0, u: 0.28 }] },
  hall: { w: 1.8, d: 1.2, gate: 0.4, pieces: [[-0.84, 0.02, 0.4, 1.06]], spots: [{ id: "play", v: 0.45, u: 0.5, r: 0.2 }] },
  gym: { w: 1.02, d: 0.86, gate: 0, room: GYM, door: { v: 0, u: GYM[2] }, pieces: [...walls(GYM, 0), [-0.3, -0.22, 0.6, 0.72, true], [0.23, 0.31, 0.64, 0.76, true], [-0.12, 0.12, 0.75, 0.79, true], [0.345, 0.375, 0.285, 0.315]], spots: [{ id: "bench", v: -0.26, u: 0.56 }, { id: "mill", v: 0.27, u: 0.6 }, { id: "rack", v: 0, u: 0.7 }] },
  club: { w: 3.5, d: 2.55, gate: 0.45, room: FLOOR, door: { v: 0.6, u: FLOOR[2] }, pieces: [
    [-1.72, 0.45 - 0.15, 0.03, 0.05, true], [0.45 + 0.15, 1.72, 0.03, 0.05, true], [-1.72, 1.72, 2.48, 2.5, true], [-1.73, -1.71, 0.03, 2.5, true], [1.71, 1.73, 0.03, 2.5, true],
    ...TENNIS.v.map((v): Piece => [v - TENNIS.wide / 2, v + TENNIS.wide / 2, TENNIS.u - TENNIS.long / 2, TENNIS.u + TENNIS.long / 2, true]), ...COURT.v.map((v): Piece => [v - COURT.wide / 2, v + COURT.wide / 2, COURT.u - 0.003, COURT.u + 0.003, true]),
    ...tables([CARROM.v], CARROM.u[0]), ...tables([CARROM.v], CARROM.u[1]), [-1.58, -0.04, 2.08, 2.36], ...tables(FOOD.tables, FOOD.tableU), ...walls(FLOOR, 0.6), BOOTH, BAR],
    spots: [{ id: "swim", v: 0.28, u: 0.8, r: 0.16 }, ...TENNIS.v.map((v, i) => ({ id: `tennis:${i}`, v, u: TENNIS.u - 0.1 })), ...COURT.v.map((v, i) => ({ id: `badminton:${i}`, v, u: COURT.u - 0.27, r: 0.1 })), ...CARROM.u.map((u, i) => ({ id: `carrom:${i}`, v: CARROM.v - 0.05, u })), { id: "eat", v: -0.8, u: 1.9, r: 0.75 }, { id: "dance", v: 0.99, u: 1.98, r: 0.2 }] },
  house: { w: 2.8, d: 2.25, gate: 0, room: VILLA, door: { v: 0, u: VILLA[2] }, pieces: [...walls(VILLA, 0), [VILLA[0], -0.14, GLASS - T, GLASS + T], [0.14, VILLA[1], GLASS - T, GLASS + T], ...SIDES.flatMap((v): Piece[] => [[v - T, v + T, GLASS, 1.25], [v - T, v + T, 1.43, VILLA[3]]]), [SMALL[0], 0.01, SMALL[2] - T, SMALL[2] + T], [0.11, SMALL[1], SMALL[2] - T, SMALL[2] + T], [SMALL[0] - T, SMALL[0] + T, SMALL[2], SMALL[3]], [SMALL[1] - T, SMALL[1] + T, SMALL[2], SMALL[3]], DIP, ROUND, ISLAND, STOVE, ...SOFAS, ...BEDS.map((v): Piece => [v - BED.wide / 2, v + BED.wide / 2, BED.u0, BED.u1, true]), [-1.16, -0.7, 0.16, 0.32], [0.29, 0.33, 0.04, 0.08], [-0.33, -0.29, 0.04, 0.08]], spots: [{ id: "confess", v: 0.06, u: 1.94, r: 0.09 }] },
  colony: { w: 2.9, d: 2.36, gate: 0, pieces: [...HOUSES, ...[-1.4, -1.1, -0.8, -0.5, 0.2, 0.5, 0.8, 1.1].map((v): Piece => [v, v + 0.28, 0.14, 0.34]), [1.0, 1.18, 0.62, 0.8], [KATTA.v - 0.1, KATTA.v + 0.1, KATTA.u + 0.045, KATTA.u + 0.065, true]], spots: [{ id: "eat", v: -1.26, u: 0.09, r: 0.12 }, { id: "pray", v: 1.09, u: 0.56 }] },
  beach: { w: 3.4, d: 1.8, gate: 0, wide: 6, deep: 6, pieces: [SHACK, ...tables(SANDS.v, SANDS.u), [HEART.v - 0.04, HEART.v + 0.04, HEART.u - 0.02, HEART.u + 0.02, true], [-1.9, 1.9, SEA + 0.17, SEA + 0.2, true]], spots: [{ id: "eat", v: -0.77, u: 0.95, r: 0.15 }, { id: "photo", v: HEART.v, u: HEART.u - 0.1, r: 0.12 }, { id: "sit", v: 0.8, u: SEA - 0.2, r: 0.22 }] },
  park: { w: 5.2, d: 3.6, gate: 0, pieces: [
    [-2.58, -0.2, 0.03, 0.05, true], [0.2, 2.58, 0.03, 0.05, true], [-2.58, 2.58, 3.53, 3.55, true], [-2.59, -2.57, 0.03, 3.55, true], [2.57, 2.59, 0.03, 3.55, true],
    COUNTER, ...tables(LAWN.v, LAWN.u), ...FIGHT.walls.map((v): Piece => [FIGHT.v + v - 0.035, FIGHT.v + v + 0.035, 0.84, 0.86, true]), [-0.95, 0.98, 1.96, 3.42, true], [WAVES[0], WAVES[1], WAVES[3], WAVES[3] + 0.06, true], [RIVER.v - RIVER.a + 0.14, RIVER.v + RIVER.a - 0.14, RIVER.u - RIVER.b + 0.2, RIVER.u + RIVER.b - 0.2, true]],
    spots: [{ id: "eat", v: -1.88, u: 0.64, r: 0.16 }, { id: "slide:0", v: -0.5, u: 1.28, r: 0.1 }, { id: "slide:1", v: 0, u: 1.28, r: 0.1 }, { id: "slide:2", v: 0.5, u: 1.28, r: 0.1 }, { id: "volley", v: VOLLEY.v, u: 0.28, r: 0.1 }, { id: "balloon", v: FIGHT.v, u: 0.3, r: 0.1 }, { id: "waves", v: -1.8, u: 1.32, r: 0.1 }, { id: "tubes", v: RIVER.v, u: 1.2, r: 0.1 }, { id: "rain", v: 1.9, u: 0.6, r: 0.16 }] },
};

/** One of the places of the roleplay, next to its road. v runs along the road, and u away from it, from the footpath. Rules only, no drawing. */
export class Lot {
  readonly plan: Plan; readonly blocks: Block[]; readonly gate: Point; private readonly c: number; private readonly s: number;
  constructor(readonly info: PlaceInfo, readonly from: Point, readonly angle: number) { this.plan = PLANS[info.kind]; this.c = Math.cos(angle); this.s = Math.sin(angle); this.blocks = this.plan.pieces.map(([a, b, c, d, low]) => ({ ...this.at((a + b) / 2, (c + d) / 2), w: b - a, d: d - c, angle, low: !!low })); this.gate = this.at(this.plan.gate, -0.04); }
  /** Posts along the front that keep vehicles out. Only the lane of the colony is open to them. */ get bar(): Block | null { return this.kind === "colony" ? null : (this.stop ??= { ...this.at(0, 0.02), w: this.plan.w, d: 0.02, angle: this.angle, low: true }); } private stop: Block | null = null;
  get id() { return this.info.id; }
  get kind() { return this.info.kind; }
  /** Away from the road. */ get out() { return this.angle + Math.PI / 2; }
  at(v: number, u: number): Point { return { x: this.from.x + this.c * v - this.s * u, z: this.from.z + this.s * v + this.c * u }; }
  local(p: Point) { const dx = p.x - this.from.x, dz = p.z - this.from.z; return { v: dx * this.c + dz * this.s, u: dz * this.c - dx * this.s }; }
  /** Whether something of this size would stand on it. */
  covers(x: number, z: number, r: number) { const { v, u } = this.local({ x, z }), w = (this.plan.wide ?? this.plan.w) / 2, d = this.plan.deep ?? this.plan.d; return v > -w - r && v < w + r && u > -0.02 - r && u < d + r; }
  on(p: Point, r = 0) { const { v, u } = this.local(p); return Math.abs(v) < this.plan.w / 2 + r && u > -r && u < this.plan.d + r; }
  /** In the room of the gym, or on the dance floor. */
  inside(p: Point) { const k = this.plan.room; if (!k) return false; const { v, u } = this.local(p); return v > k[0] && v < k[1] && u > k[2] && u < k[3]; }
  /** How far away from the gate it still matters. */ get reach() { return Math.hypot(this.plan.w / 2, this.plan.d) + 0.4; }
  /** In the water. */
  wet(p: Point) { const { v, u } = this.local(p); if (this.kind === "park") { const pool = ([a, b, c, d]: Piece) => v > a && v < b && u > c && u < d, ring = Math.hypot((v - RIVER.v) / RIVER.a, (u - RIVER.u) / RIVER.b); return pool(SPLASH) || pool(WAVES) || pool([VOLLEY.v - VOLLEY.wide / 2 - 0.04, VOLLEY.v + VOLLEY.wide / 2 + 0.04, VOLLEY.u - VOLLEY.long / 2 - 0.05, VOLLEY.u + VOLLEY.long / 2 + 0.05]) || Math.abs(ring - 1) < RIVER.half / 0.68; } return this.kind === "club" ? v > POOL.v0 && v < POOL.v1 && u > POOL.u0 && u < POOL.u1 : this.kind === "beach" && u > SEA + 0.02 && Math.abs(v) < 3; }
  spot(id: string) { const s = this.plan.spots.find((x) => x.id === id)!; return this.at(s.v, s.u); }
  /** The spot that somebody is at. */
  near(p: Point): Spot | null { const { v, u } = this.local(p); let best: Spot | null = null, least = Infinity; for (const s of this.plan.spots) { const d = Math.hypot(v - s.v, u - s.u); if (d < (s.r ?? 0.075) && d < least) { least = d; best = s; } } return best; }
  /** The way over the lot, through its gate and its door. */
  way(from: Point, to: Point): Point[] {
    const out: Point[] = [from], here = this.on(from), there = this.on(to), door = this.plan.door, in0 = this.inside(from), in1 = this.inside(to), sill = (k: number) => this.at(door!.v, door!.u + k);
    if (!here && there) { if (Math.hypot(from.x - this.gate.x, from.z - this.gate.z) > 0.08) out.push(this.gate); out.push(this.at(this.plan.gate, 0.08)); }
    if (in0 && !in1) out.push(sill(0.05), sill(-0.07)); if (here && !there) out.push(this.at(this.plan.gate, 0.08), this.gate); if (!in0 && in1) out.push(sill(-0.07), sill(0.05)); out.push(to);
    while (out.length > 2 && Math.hypot(from.x - out[1].x, from.z - out[1].z) < 0.03) out.splice(1, 1); return out;
  }
}
