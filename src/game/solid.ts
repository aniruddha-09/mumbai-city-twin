import type { Point } from "./town";

/** Something that nobody walks through: half its length, half its width, and the way it points. */
export type Box = Point & { long: number; wide: number; angle: number; /** How high it stands, on a bridge. */ y?: number };
/** Half the length and half the width of an auto, a taxi, a car, a bus and a motorbike. */
export const SIZES: [number, number][] = [[0.033, 0.018], [0.051, 0.023], [0.051, 0.023], [0.12, 0.031], [0.028, 0.009]];
/** A whole local train, measured from its middle, and how far it runs from the middle of the two tracks. */
export const RAKE = { long: 1.08, wide: 0.054, off: 0.06 };

/** Moves a point out of a box by the shortest way. r is how thick the person is. */
export function outOf(p: Point, b: Box, r: number): boolean {
  const c = Math.cos(b.angle), s = Math.sin(b.angle), dx = p.x - b.x, dz = p.z - b.z, long = b.long + r, wide = b.wide + r; let u = dx * c + dz * s, v = -dx * s + dz * c;
  if (Math.abs(u) >= long || Math.abs(v) >= wide) return false;
  if (long - Math.abs(u) < wide - Math.abs(v)) u = u < 0 ? -long : long; else v = v < 0 ? -wide : wide;
  p.x = b.x + u * c - v * s; p.z = b.z + u * s + v * c; return true;
}
/** Moves a point out of something round. */
export function outOfRound(p: Point, o: Point, r: number): boolean {
  const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d >= r) return false;
  if (d < 1e-6) { p.x += r; return true; } p.x = o.x + (dx / d) * r; p.z = o.z + (dz / d) * r; return true;
}
