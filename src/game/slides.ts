/** A way through the air or the water: v along the road, u away from it, and the height. */
export type Bend = [v: number, u: number, y: number];
export type On = { v: number; u: number; y: number; /** Where it goes, as a step of one. */ dv: number; du: number; dy: number; /** How much it bends to the right. */ turn: number };
const STEP = 0.01;

/** A smooth way through some points, that can be asked for any place on it. */
export class Track {
  readonly length: number; private readonly points: Bend[] = [];
  constructor(bends: Bend[], readonly round = false) {
    const n = bends.length, p = (i: number) => bends[round ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], raw: Bend[] = [];
    for (let i = 0; i < (round ? n : n - 1); i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; raw.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as Bend); }
    raw.push(p(round ? 0 : n - 1)); let left = 0; this.points.push(raw[0]);
    for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let at = STEP - left; for (; at <= l; at += STEP) { const k = at / l; this.points.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); } left = l - (at - STEP); }
    this.length = this.points.length * STEP;
  }
  private point(d: number): Bend { const n = this.points.length, f = this.round ? ((d / STEP) % n + n) % n : Math.max(0, Math.min(n - 1.001, d / STEP)), i = Math.floor(f), k = f - i, a = this.points[i], b = this.points[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  at(d: number): On {
    const way = (x: number) => { const a = this.point(x - 0.02), b = this.point(x + 0.02), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }, [v, u, y] = this.point(d), t = way(d), a = way(d - 0.03), b = way(d + 0.03); return { v, u, y, dv: t[0], du: t[1], dy: t[2], turn: (a[0] * b[1] - a[1] * b[0]) / 0.06 };
  }
}

/** The tower that all slides start from. */
export const TOWER = { v: 0, u: 3.2, half: 0.17, top: 1.02 };
export type Slide = { id: string; name: string; note: string; colour: string; way: Track };
const snake: Bend[] = [[-0.12, 3.15, 0.62], [-0.3, 3.08, 0.6]]; for (let i = 0; i <= 10; i++) snake.push([-0.55 + Math.sin(i * 1.05) * 0.21, 2.98 - i * 0.1, 0.57 - i * 0.047]); snake.push([-0.5, 1.88, 0.03], [-0.5, 1.72, 0.012]);
const spiral: Bend[] = [[0.12, 3.15, 1], [0.24, 3.0, 0.985]]; for (let i = 0; i <= 16; i++) { const a = Math.PI + (i * Math.PI) / 4; spiral.push([0.62 + Math.cos(a) * 0.27, 2.6 + Math.sin(a) * 0.27, 0.94 - i * 0.05]); } spiral.push([0.37, 2.34, 0.09], [0.44, 2.08, 0.045], [0.5, 1.88, 0.02], [0.5, 1.72, 0.012]);
/** The three big slides of Ani's Waterpark. */
export const SLIDES: Slide[] = [
  { id: "naagin", name: "Naagin", note: "Left, right, left, right, all the way down", colour: "#1faa59", way: new Track(snake) },
  { id: "seedha", name: "Seedha Upar Se", note: "Straight down. Do not look", colour: "#ff3d3d", way: new Track([[0, 3.12, 0.8], [0, 3.0, 0.79], [0, 2.86, 0.7], [0, 2.6, 0.4], [0, 2.38, 0.2], [0, 2.2, 0.12], [0, 2.08, 0.115], [0, 1.95, 0.06], [0, 1.84, 0.02], [0, 1.7, 0.012]]) },
  { id: "bhavra", name: "Bhavra", note: "Two times round, from the very top", colour: "#ffb400", way: new Track(spiral) },
];
/** The river that goes round and round. */
export const RIVER = { v: 1.8, u: 2.2, a: 0.62, b: 0.74, half: 0.115 };
export const river = new Track(Array.from({ length: 20 }, (_, i): Bend => { const w = -Math.PI / 2 + (i * Math.PI) / 10; return [RIVER.v + Math.cos(w) * RIVER.a, RIVER.u + Math.sin(w) * RIVER.b, 0.006]; }), true);
