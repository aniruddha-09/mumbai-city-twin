import { STOREYS, type Storey } from "../data/college";
import type { Ground, Point } from "./town";

/** The college building. u runs from the road to the back and v along the front, both from the middle of the ground. 1 is 100 m, and people are drawn large, so the rooms are too. */
export const HIGH = 0.13, WALL = 0.012, FRONT = -0.35, BACK = 0.57, HALL = [0.01, 0.21] as const, CORE = 0.25, WIDE = 0.46, END = CORE + WIDE * 2, STATUE = { u: -0.84, r: 0.16 }, SIZE = 1.36;
export const LIFTS = [-0.175, -0.025], CAR = { u: 0.285, half: 0.063, deep: 0.066 }, STAIRS = { v0: 0.05, v1: CORE, up: 0.1, down: 0.2 };
const DOOR = 0.04, MID = (HALL[0] + HALL[1]) / 2, BODY = 0.015, DOORWAY = 0.075;
/** A block that nobody can walk through: v from, v to, u from, u to. */
export type Block = [number, number, number, number];
/** One place in the building: across, deep, and on which floor. */
export type Local = { u: number; v: number };
/** Where a room is. toward says which end its door and its board are at. */
export type Box = { v0: number; v1: number; u0: number; u1: number; v: number; u: number; toward: 1 | -1; door: number; back: boolean };
export type Lift = { v: number; y: number; to: number; open: number };

export function box(i: number): Box {
  const col = i % 4, back = i > 3, v0 = [-END, -CORE - WIDE, CORE, CORE + WIDE][col], u0 = back ? HALL[1] : FRONT, u1 = back ? BACK : HALL[0], toward = col < 2 ? 1 : -1, v = v0 + WIDE / 2;
  return { v0, v1: v0 + WIDE, u0, u1, v, u: (u0 + u1) / 2, toward, door: v + toward * 0.165, back };
}
/** Desks are in rows of two with an aisle between them. along is towards the board. */
export const DESK = { rows: [0.055, -0.02, -0.095, -0.17], off: 0.092, half: 0.062, deep: 0.013 };
/** Where someone sits: seat 0 and 1 share the first desk. */
export function seat(b: Box, i: number): Local { const row = Math.floor(i / 4), side = i % 4 < 2 ? -1 : 1; return { v: b.v + b.toward * (DESK.rows[row] - 0.032), u: b.u + side * DESK.off + (i % 2 ? 0.031 : -0.031) }; }
/** What stands in a room and is in the way. */
export function furniture(b: Box, kind: string): Block[] {
  const at = (along: number, off: number, deep: number, half: number): Block => { const v = b.v + b.toward * along; return [v - deep, v + deep, b.u + off - half, b.u + off + half]; };
  if (kind === "class") return DESK.rows.flatMap((r) => [-1, 1].map((s) => at(r, s * DESK.off, DESK.deep, DESK.half)));
  if (kind === "office" || kind === "council") return [at(-0.08, 0, 0.05, 0.085)];
  return [-1, 1].flatMap((s) => [at(0.02, s * 0.1, 0.035, 0.045), at(-0.12, s * 0.1, 0.035, 0.045)]);
}

/** Walks and rides inside the college. Rules only, no drawing. */
export class Campus {
  readonly lifts: Lift[] = LIFTS.map((v, i) => ({ v, y: i, to: i, open: 1 })); /** On the stairs: how far, and between which floors. */ climb: { t: number; from: number; to: number } | null = null; floor = 0;
  private readonly walls: Block[][];
  constructor(readonly ground: Ground) { this.walls = STOREYS.map((s, f) => this.plan(s, f)); }

  world(p: Local): Point { const { x, z, out } = this.ground; return { x: x + Math.cos(out) * p.u - Math.sin(out) * p.v, z: z + Math.sin(out) * p.u + Math.cos(out) * p.v }; }
  local(p: Point): Local { const { x, z, out } = this.ground, dx = p.x - x, dz = p.z - z; return { u: dx * Math.cos(out) + dz * Math.sin(out), v: dz * Math.cos(out) - dx * Math.sin(out) }; }
  inside(p: Local) { return p.u > FRONT && p.u < BACK && Math.abs(p.v) < END; }

  /** Every wall and desk of a floor. */
  private plan(s: Storey, f: number): Block[] {
    const t = WALL / 2, out: Block[] = [[-END, END, BACK - t, BACK + t], [-END - t, -END + t, FRONT, BACK], [END - t, END + t, FRONT, BACK]], gap = (u: number, from: number, to: number, holes: number[], half: number) => { let v = from; for (const h of [...holes].sort((a, b) => a - b)) { out.push([v, h - half, u - t, u + t]); v = h + half; } out.push([v, to, u - t, u + t]); };
    if (f) gap(FRONT, -END, END, [], 0); else gap(FRONT, -END, END, [0], DOORWAY);
    for (const back of [false, true]) { const ids = back ? [4, 5, 6, 7] : [0, 1, 2, 3]; for (const half of [ids.slice(0, 2), ids.slice(2)]) { const b = half.map(box); gap(back ? HALL[1] : HALL[0], b[0].v0, b[1].v1, b.map((x) => x.door), DOOR); } }
    for (let i = 0; i < 8; i++) { const b = box(i); if (i % 4 !== 0) out.push([b.v0 - t, b.v0 + t, b.u0, b.u1]); if (i % 4 === 1) out.push([b.v1 - t, b.v1 + t, b.u0, b.u1]); out.push(...furniture(b, s.rooms[i].kind)); }
    if (!f) out.push([END, END + 0.07, FRONT - 0.022, FRONT + 0.24]); // the tower at the end of the front
    // The lifts and the stairs at the back of the hall.
    const [a, b] = LIFTS, w = DOOR + 0.005; out.push([-CORE, a - w, HALL[1] - t, HALL[1] + t], [a + w, b - w, HALL[1] - t, HALL[1] + t], [b + w, STAIRS.v0 + t, HALL[1] - t, HALL[1] + t], [(a + b) / 2 - t, (a + b) / 2 + t, HALL[1], BACK], [STAIRS.v0 - t, STAIRS.v0 + t, HALL[1], BACK], [-CORE, STAIRS.v0, CAR.u + CAR.deep, BACK], [STAIRS.v0, STAIRS.v1, HALL[1] - t, BACK]);
    return out;
  }
  blocks(floor: number) { return this.walls[floor]; }
  /** The lift that someone is standing in. */
  riding(p: Local) { return p.u > HALL[1] - 0.004 && p.u < CAR.u + CAR.deep ? this.lifts.find((l) => Math.abs(p.v - l.v) < CAR.half) ?? null : null; }
  here(l: Lift, floor = this.floor) { return Math.abs(l.y - floor) < 0.01 && l.to === floor; }

  /** One step. Walls, desks and shut lift doors are in the way, and the garden ends at the hedge. */
  slide(from: Point, to: Point): Point {
    const p = this.local(to), was = this.local(from), car = this.riding(was), closed = (l: Lift) => !this.here(l) || l.open < 0.8; if (car && closed(car)) p.u = Math.max(p.u, was.u); // nobody steps out while the doors move
    const shut = this.lifts.filter((l) => l !== car && closed(l)).map((l): Block => [l.v - DOOR, l.v + DOOR, HALL[1] - WALL / 2, HALL[1] + WALL / 2]), all = [...this.walls[this.floor], ...shut];
    const near = this.floor > 0 || (p.u > FRONT - 0.1 && p.u < BACK + 0.1 && Math.abs(p.v) < END + 0.1);
    if (near) for (let k = 0; k < 4; k++) { let hit = false; for (const [v0, v1, u0, u1] of all) {
      const a = p.v - (v0 - BODY), b = v1 + BODY - p.v, c = p.u - (u0 - BODY), d = u1 + BODY - p.u; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) continue; hit = true; const least = Math.min(a, b, c, d); if (least === a) p.v = v0 - BODY; else if (least === b) p.v = v1 + BODY; else if (least === c) p.u = u0 - BODY; else p.u = u1 + BODY;
    } if (!hit) break; if (k === 3) return from; }
    if (near && this.floor && !this.inside(p)) return this.world(was);
    if (!this.floor) { const d = Math.hypot(p.u - STATUE.u, p.v); if (d < STATUE.r && d > 0) { p.u = STATUE.u + ((p.u - STATUE.u) / d) * STATUE.r; p.v = (p.v / d) * STATUE.r; } const e = Math.hypot(p.u, p.v), most = this.ground.r - 0.03; if (e > most) { p.u *= most / e; p.v *= most / e; } }
    return this.world(p);
  }

  /** Moves the lifts. Returns the floor that was reached by the lift with someone in it, or -1. */
  update(dt: number, me: Local): number {
    let reached = -1; const mine = this.climb ? null : this.riding(me);
    for (const l of this.lifts) {
      if (l.to !== l.y) {
        if (l.open > 0) { if (mine !== l || me.u > HALL[1] + 0.022) l.open = Math.max(0, l.open - dt * 2.2); continue; }
        const step = dt * 0.62, left = l.to - l.y; if (Math.abs(left) <= step) { l.y = l.to; if (mine === l) reached = l.y; } else l.y += Math.sign(left) * step;
      } else l.open = Math.min(1, l.open + dt * 2.2);
      if (mine === l) this.floor = Math.floor(l.y + 0.02);
    }
    return reached;
  }
  /** How far the first wall is when looking from someone to the side, up to a limit. */
  wall(p: Local, du: number, dv: number, most: number) {
    for (let d = 0.01; d < most; d += 0.01) { const u = p.u + du * d, v = p.v + dv * d; for (const [v0, v1, u0, u1] of this.walls[this.floor]) if (Math.min(v1 - v0, u1 - u0) <= WALL + 0.001 && v > v0 - 0.004 && v < v1 + 0.004 && u > u0 - 0.004 && u < u1 + 0.004) return d; if (Math.abs(u - FRONT) < 0.008 || (Math.abs(u - HALL[1]) < 0.008 && this.lifts.some((l) => Math.abs(v - l.v) < DOOR))) return d; }
    return most;
  }
  /** The nearest lift that is not busy comes to this floor. */
  call(me: Local) { const free = this.lifts.filter((l) => l !== this.riding(me)); free.sort((a, b) => Math.abs(a.y - this.floor) - Math.abs(b.y - this.floor)); free[0].to = this.floor; }
  coming() { return this.lifts.some((l) => l.to === this.floor && l.y !== l.to); }
  waiting() { return this.lifts.some((l) => this.here(l)); }

  /** Where the feet are on the stairs, and how high, in floors. */
  steps(): Local & { y: number; heading: number } {
    const c = this.climb!, up = c.to > c.from, k = up ? c.t : 1 - c.t, low = Math.min(c.from, c.to), u0 = HALL[1] - 0.03, u1 = BACK - 0.05, turn = 0.1; let at: Local, dir: number;
    if (k < 0.45) { at = { u: u0 + ((u1 - u0) * k) / 0.45, v: STAIRS.up }; dir = 0; } else if (k < 0.45 + turn) { at = { u: u1, v: STAIRS.up + ((STAIRS.down - STAIRS.up) * (k - 0.45)) / turn }; dir = Math.PI / 2; } else { at = { u: u1 - ((u1 - u0) * (k - 0.45 - turn)) / 0.45, v: STAIRS.down }; dir = Math.PI; }
    return { ...at, y: low + (k < 0.45 ? k / 0.9 : k < 0.45 + turn ? 0.5 : 0.5 + (k - 0.45 - turn) / 0.9), heading: this.ground.out + dir + (up ? 0 : Math.PI) };
  }
  atStairs(p: Local) { return !this.climb && p.u > MID - 0.02 && p.u < HALL[1] && p.v > STAIRS.v0 - 0.01 && p.v < STAIRS.v1 + 0.01; }
  atLift(p: Local) { return p.u > MID - 0.04 && p.u < HALL[1] && p.v > LIFTS[0] - 0.08 && p.v < LIFTS[1] + 0.06; }

  /** Which room someone is in, or -1 for the hall. */
  roomAt(p: Local) { if (p.u > HALL[0] && p.u < HALL[1]) return -1; for (let i = 0; i < 8; i++) { const b = box(i); if (p.v > b.v0 && p.v < b.v1 && p.u > b.u0 && p.u < b.u1) return i; } return -1; }
  /** The open floor in front of the board, just inside the door. */
  spot(room: number): Local { const b = box(room); return { v: b.door, u: b.u }; }
  /** From anywhere in the college to a place in the garden, as far as this floor goes. */
  out(from: Point, to: Local): Point[] {
    if (this.climb) return [from]; const p = this.local(from), car = this.riding(p); if (this.floor || (car && car.y)) return this.way(from, 0, 0); const list: Local[] = [];
    if (this.inside(p)) { const r = car ? -1 : this.roomAt(p); if (car) list.push({ u: MID, v: car.v }); if (r >= 0) { const b = box(r); if (Math.abs(p.v - b.door) > 0.022) list.push({ u: b.u, v: b.door }); list.push({ u: MID, v: b.door }); } if (Math.abs(p.v) > 0.03) list.push({ u: MID, v: 0 }); list.push({ u: FRONT - 0.05, v: 0 }); }
    const a = list.at(-1) ?? p, du = to.u - a.u, dv = to.v - a.v, k = Math.max(0, Math.min(1, ((STATUE.u - a.u) * du - a.v * dv) / (du * du + dv * dv || 1))); if (Math.hypot(a.u + du * k - STATUE.u, a.v + dv * k) < STATUE.r + 0.025) list.push({ u: STATUE.u, v: a.v + to.v < 0 ? -0.23 : 0.23 });
    while (list.length && Math.hypot(list[0].u - p.u, list[0].v - p.v) < 0.045) list.shift(); return [from, ...list.map((q) => this.world(q)), this.world(to)];
  }
  /** From where someone is to a room on some floor, as far as this floor goes: to the room itself or into a lift. */
  way(from: Point, floor: number, room: number): Point[] {
    const p = this.local(from), out: Local[] = [p], hall = (v: number): Local[] => (out.length === 1 && Math.abs(p.v - v) < 0.022 ? [] : [{ u: MID, v }]); if (this.climb) return [from];
    const car = this.riding(p); if (car) { if (car.y !== floor) return p.u < CAR.u - 0.02 ? [from, this.world({ u: CAR.u, v: car.v })] : [from]; out.push({ u: MID, v: car.v }); }
    else if (!this.inside(p)) { if (this.floor) return [from]; if (p.u < STATUE.u + 0.1 && Math.abs(p.v) < 0.3) out.push(...(p.u < STATUE.u - 0.1 ? [{ u: STATUE.u - 0.06, v: p.v < 0 ? -0.22 : 0.22 }] : []), { u: STATUE.u + 0.12, v: p.v < 0 ? -0.2 : 0.2 }); if (p.u < FRONT - 0.06 || Math.abs(p.v) > 0.04) out.push({ u: FRONT - 0.05, v: 0 }); out.push({ u: MID, v: 0 }); }
    else { const r = this.roomAt(p); if (r >= 0 && (r !== room || this.floor !== floor)) { const b = box(r); if ((p.v - b.v) * b.toward < 0.1) out.push({ u: b.u, v: p.v }); if (Math.abs(p.v - b.door) > 0.022) out.push({ u: b.u, v: b.door }); out.push({ u: MID, v: b.door }); } else if (r < 0 && p.u < HALL[0]) out.push({ u: MID, v: Math.max(-0.1, Math.min(0.1, p.v)) }); else if (r >= 0) return [from, this.world(this.spot(room))]; }
    if (this.floor === floor) { const b = box(room); out.push(...hall(b.door), this.spot(room)); }
    else { const l = this.lifts.find((x) => this.here(x)) ?? this.lifts.reduce((a, b) => (b.to === this.floor ? b : a)); out.push(...(this.here(l) ? hall(l.v) : [{ u: MID, v: l.v }])); if (this.here(l)) out.push({ u: CAR.u, v: l.v }); }
    while (out.length > 2 && Math.hypot(out[1].u - p.u, out[1].v - p.v) < 0.045) out.splice(1, 1); // already there
    return out.map((q) => this.world(q));
  }
}
