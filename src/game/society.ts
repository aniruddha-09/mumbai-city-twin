import type { Point } from "./town";

/** A solid block turned with the road. */
export type Block = Point & { w: number; d: number; angle: number };
/** A piece of the plot: from and to along the road, and from and to away from the middle of the road. */
export type Piece = [number, number, number, number];
export const PLOT = { imperial: [0.28, 1.2, 0.34, 1.16] as Piece, ankur: [1.32, 1.8, 0.4, 0.88] as Piece, all: [0.2, 2.7, 0.24, 1.24] as Piece };
/** The hall takes up the ground floor of the player's building. */
export const HALL = { v0: 1.9, v1: 2.64, u0: 0.42, u1: 1.02, mid: 2.27, door: 0.08, wall: 0.014, high: 0.2 };
const t = HALL.wall / 2;
export const MANDAP: Piece = [HALL.mid - 0.11, HALL.mid + 0.11, 0.87, 1.01], TABLE: Piece = [HALL.v0 + 0.03, HALL.v0 + 0.1, 0.6, 0.82], CHAIRS: Piece = [HALL.v1 - 0.06, HALL.v1 - 0.02, 0.52, 0.8];
/** The outer walls of the hall, open at the door. */
export const WALLS: Piece[] = [[HALL.v0, HALL.mid - HALL.door, HALL.u0 - t, HALL.u0 + t], [HALL.mid + HALL.door, HALL.v1, HALL.u0 - t, HALL.u0 + t], [HALL.v0, HALL.v1, HALL.u1 - t, HALL.u1 + t], [HALL.v0 - t, HALL.v0 + t, HALL.u0, HALL.u1], [HALL.v1 - t, HALL.v1 + t, HALL.u0, HALL.u1]];

/** The three buildings side by side on the road to the player's home. */
export class Society {
  readonly blocks: Block[];
  /** from is the end of the road at Link Road, angle the way it runs, side which side of it the buildings are on. */
  constructor(readonly from: Point, readonly angle: number, readonly side: 1 | -1) {
    this.blocks = [PLOT.imperial, PLOT.ankur, MANDAP, TABLE, CHAIRS, ...WALLS].map(([a, b, c, d]) => ({ ...this.at((a + b) / 2, (c + d) / 2), w: b - a, d: d - c, angle }));
  }
  /** Away from the road. */
  get out() { return this.angle + (this.side * Math.PI) / 2; }
  at(along: number, off: number): Point { const c = Math.cos(this.angle), s = Math.sin(this.angle); return { x: this.from.x + c * along - s * off * this.side, z: this.from.z + s * along + c * off * this.side }; }
  /** Back to along and off. */
  local(p: Point): { v: number; u: number } { const c = Math.cos(this.angle), s = Math.sin(this.angle), dx = p.x - this.from.x, dz = p.z - this.from.z; return { v: dx * c + dz * s, u: (dz * c - dx * s) * this.side }; }
  /** Whether something of this size would stand on the plot. */
  covers(x: number, z: number, r: number) { const { v, u } = this.local({ x, z }), [a, b, c, d] = PLOT.all; return v > a - r && v < b + r && u > c - r && u < d + r; }
  inHall(p: Point) { const { v, u } = this.local(p); return v > HALL.v0 && v < HALL.v1 && u > HALL.u0 - 0.01 && u < HALL.u1; }
  /** The way to a place in the hall, through its door. */
  way(from: Point, to: Point): Point[] { const p = this.local(from), out: Point[] = [from], door = (u: number) => this.at(HALL.mid, u); if (this.inHall(from) !== this.inHall(to)) { if (this.inHall(to)) { if (p.u < HALL.u0 - 0.06) out.push(door(HALL.u0 - 0.05)); out.push(door(HALL.u0 + 0.05)); } else { if (p.u > HALL.u0 + 0.06) out.push(door(HALL.u0 + 0.05)); out.push(door(HALL.u0 - 0.05)); } } return [...out, to]; }
}
