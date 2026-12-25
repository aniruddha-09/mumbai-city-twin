/** Carrom on a board from 0 to 1. The player sits at the bottom. Rules only, no drawing. */
export type Disc = { x: number; y: number; vx: number; vy: number; kind: "white" | "black" | "queen" | "striker"; in: boolean };
export const COIN = 0.024, STRIKER = 0.031, POCKET = 0.052, BASE = 0.835, EDGE = [0.2, 0.8] as const, EACH = 6;
const FRICTION = 0.62, FAST = 2.5, CORNERS = [[0.035, 0.035], [0.965, 0.035], [0.035, 0.965], [0.965, 0.965]];
const size = (d: Disc) => (d.kind === "striker" ? STRIKER : COIN), rest = (l: Disc[]) => l.every((d) => d.in || (!d.vx && !d.vy));

/** Moves everything on by one small step. Returns what fell into a pocket. */
function advance(l: Disc[], dt: number): Disc[] {
  const fell: Disc[] = [];
  for (const d of l) {
    if (d.in) continue; const v = Math.hypot(d.vx, d.vy); if (!v) continue; const k = Math.max(0, v - FRICTION * dt) / v; d.vx *= k; d.vy *= k; d.x += d.vx * dt; d.y += d.vy * dt; const r = size(d);
    if (CORNERS.some(([x, y]) => Math.hypot(d.x - x, d.y - y) < POCKET - 0.004)) { d.in = true; d.vx = d.vy = 0; fell.push(d); continue; }
    if (d.x < r) { d.x = r; d.vx = Math.abs(d.vx) * 0.78; } if (d.x > 1 - r) { d.x = 1 - r; d.vx = -Math.abs(d.vx) * 0.78; } if (d.y < r) { d.y = r; d.vy = Math.abs(d.vy) * 0.78; } if (d.y > 1 - r) { d.y = 1 - r; d.vy = -Math.abs(d.vy) * 0.78; }
  }
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j]; if (a.in || b.in) continue; const dx = b.x - a.x, dy = b.y - a.y, far = size(a) + size(b); if (Math.abs(dx) > far || Math.abs(dy) > far) continue; const d = Math.hypot(dx, dy); if (d >= far || !d) continue; const nx = dx / d, ny = dy / d, over = (far - d) / 2; a.x -= nx * over; a.y -= ny * over; b.x += nx * over; b.y += ny * over;
    const hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (hit <= 0) continue; const ma = a.kind === "striker" ? 2.2 : 1, mb = b.kind === "striker" ? 2.2 : 1, p = (1.92 * hit) / (ma + mb); a.vx -= p * mb * nx; a.vy -= p * mb * ny; b.vx += p * ma * nx; b.vy += p * ma * ny;
  }
  return fell;
}

export class Carrom {
  readonly discs: Disc[] = []; readonly striker: Disc = { x: 0.5, y: BASE, vx: 0, vy: 0, kind: "striker", in: false }; mine = true; moving = false; queen: "" | "me" | "foe" = ""; won: boolean | null = null; note = "Your turn. You are white."; /** Coins fell or were hit, for the sounds. */ clicks = 0; private fell: Disc[] = []; private think = 0;
  constructor(private readonly random: () => number = Math.random) {
    const put = (kind: Disc["kind"], r: number, a: number) => this.discs.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, vx: 0, vy: 0, kind, in: false }); put("queen", 0, 0);
    for (let i = 0; i < 12; i++) { const ring = i < 6; put(i % 2 ? "black" : "white", ring ? COIN * 2.02 : COIN * 3.6, (i * Math.PI) / 3 + (ring ? 0 : Math.PI / 6)); }
  }
  left(kind: "white" | "black") { return this.discs.filter((d) => d.kind === kind && !d.in).length; }
  get y() { return this.mine ? BASE : 1 - BASE; }
  /** Puts the striker somewhere on its line, next to the coins that are there. */
  place(x: number) { if (this.moving) return; this.striker.x = this.free(Math.max(EDGE[0], Math.min(EDGE[1], x)), this.y, this.discs); this.striker.y = this.y; this.striker.in = false; }
  private free(x: number, y: number, l: Disc[]) { for (let k = 0; k < 24; k++) for (const s of [1, -1]) { const q = x + s * k * 0.02; if (q >= EDGE[0] && q <= EDGE[1] && l.every((d) => d.in || Math.hypot(d.x - q, d.y - y) > COIN + STRIKER + 0.001)) return q; } return x; }
  shoot(angle: number, power: number) { if (this.moving || this.won !== null) return false; const p = Math.max(0.12, Math.min(1, power)) * FAST; this.striker.vx = Math.cos(angle) * p; this.striker.vy = Math.sin(angle) * p; this.moving = true; this.fell = []; this.clicks++; return true; }
  update(dt: number) {
    if (this.won !== null) return; if (!this.moving) { if (!this.mine && (this.think -= dt) < 0) this.foe(); return; } const all = [...this.discs, this.striker];
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.004) { const f = advance(all, 0.004); if (f.length) { this.clicks++; this.fell.push(...f); } } if (rest(all)) this.settle();
  }
  private settle() {
    this.moving = false; const own = this.mine ? "white" : "black", good = this.fell.filter((d) => d.kind === own).length, foul = this.fell.includes(this.striker), queen = this.fell.some((d) => d.kind === "queen"), who = this.mine ? "You" : "They"; if (queen && !foul) this.queen = this.mine ? "me" : "foe";
    if (foul) { const back = [...this.discs].reverse().find((d) => d.in && (d.kind === own || (queen && d.kind === "queen"))); if (back) this.centre(back); }
    if (!this.left("white") || !this.left("black")) { this.won = !this.left("white"); this.note = this.won ? "The board is yours!" : "They cleared their coins first."; return; }
    const again = (good > 0 || queen) && !foul; this.note = foul ? `Foul. ${who} put one coin back.` : queen ? `${who} got the queen!` : again ? `${who} go again.` : ""; if (!again) this.mine = !this.mine; if (!this.note) this.note = this.mine ? "Your turn. You are white." : "Their turn."; this.think = 0.9; this.place(0.5);
  }
  private centre(d: Disc) { for (let k = 0; k < 60; k++) { const x = 0.5 + Math.cos(k * 2.4) * k * 0.006, y = 0.5 + Math.sin(k * 2.4) * k * 0.006; if (this.discs.every((o) => o === d || o.in || Math.hypot(o.x - x, o.y - y) > COIN * 2)) { Object.assign(d, { x, y, vx: 0, vy: 0, in: false }); return; } } }
  /** Tries a number of shots in its head and takes the best one, with a hand that is not quite steady. */
  private foe() {
    let best = -9, shot = { x: 0.5, a: Math.PI / 2, p: 0.7 }; const y = 1 - BASE, own = this.discs.filter((d) => !d.in && (d.kind === "black" || d.kind === "queen"));
    for (let i = 0; i < 26; i++) {
      const c = own[Math.floor(this.random() * own.length)], [px, py] = CORNERS[Math.floor(this.random() * 4)], l = Math.hypot(px - c.x, py - c.y) || 1, gx = c.x - ((px - c.x) / l) * (COIN + STRIKER), gy = c.y - ((py - c.y) / l) * (COIN + STRIKER), x = this.free(EDGE[0] + this.random() * (EDGE[1] - EDGE[0]), y, this.discs), a = Math.atan2(gy - y, gx - x), p = 0.35 + this.random() * 0.55;
      const copy: Disc[] = [...this.discs.map((d) => ({ ...d })), { x, y, vx: Math.cos(a) * p * FAST, vy: Math.sin(a) * p * FAST, kind: "striker", in: false }]; let worth = -Math.abs(p - 0.6) * 0.1; for (let t = 0; t < 420 && !rest(copy); t++) for (const f of advance(copy, 0.008)) worth += f.kind === "black" ? 1 : f.kind === "queen" ? 1.2 : f.kind === "white" ? -0.7 : -1.6; if (worth > best) { best = worth; shot = { x, a, p }; }
    }
    this.place(shot.x); this.shoot(shot.a + (this.random() - 0.5) * 0.05, shot.p);
  }
}
