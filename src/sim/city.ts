export type Line = { id: string; name: string; colour: string; kind: "local" | "metro"; underground: boolean; kmh: number; headway: [number, number]; path: number[]; stops: { hub: string; at: number }[] };
export type Ward = { id: string; name: string; people: number; jobs: number; rings: number[][] };
/** Node a, node b, free speed in km/h, lanes each way, buses per hour, index into roadNames or -1. */
export type Road = [number, number, number, number, number, number];
/** Reads buildings (7 numbers each) or trees (3 each). z is stored with a shift, see scripts/build-city.mjs. */
export function unpack(data: ArrayBuffer, each: number) { const out = Int32Array.from(new Int16Array(data)); for (let i = 1; i < out.length; i += each) out[i] -= 10000; return out; }
/** Road node, ward index or -1, residents in thousands, share of jobs, name for zones outside the city. */
export type Zone = [number, number, number, number, string?];
/** All positions are in units of 100 metres. x runs east and z runs south. */
export type City = {
  box: { x0: number; x1: number; z0: number; z1: number };
  land: number[][][]; wards: Ward[]; lines: Line[]; stations: { name: string; x: number; z: number }[];
  roadNodes: number[]; roadWard: number[]; roads: Road[]; roadNames: string[]; zones: Zone[];
  green: { name: string; ring: number[] }[]; lakes: { name: string; ring: number[] }[]; airport: number[]; runways: number[][];
};

/** km/h to units of 100 m per second. */
export const speed = (kmh: number) => kmh / 360;

/** Position along a flat [x, z, x, z…] path, measured from its start. */
export class Track {
  readonly length: number;
  private readonly at: Float64Array;
  constructor(readonly path: number[]) {
    this.at = new Float64Array(path.length / 2);
    for (let i = 1; i < this.at.length; i++) this.at[i] = this.at[i - 1] + Math.hypot(path[i * 2] - path[i * 2 - 2], path[i * 2 + 1] - path[i * 2 - 1]);
    this.length = this.at[this.at.length - 1];
  }
  /** Writes [x, z, angle] into out. */
  point(distance: number, out: number[] | Float32Array, offset = 0) {
    const d = Math.max(0, Math.min(this.length, distance));
    let lo = 0, hi = this.at.length - 2;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.at[mid] <= d) lo = mid; else hi = mid - 1; }
    const p = this.path, span = this.at[lo + 1] - this.at[lo] || 1, t = (d - this.at[lo]) / span;
    const dx = p[lo * 2 + 2] - p[lo * 2], dz = p[lo * 2 + 3] - p[lo * 2 + 1];
    out[offset] = p[lo * 2] + dx * t; out[offset + 1] = p[lo * 2 + 1] + dz * t; out[offset + 2] = Math.atan2(dz, dx);
  }
}

/** Small seeded random number generator, so that every visitor gets the same day. */
export function randomFrom(seed: number) {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
