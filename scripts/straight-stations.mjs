// Straightens the railway tracks along every platform, so that no train cuts across one.
// Run once, before clear-tracks.mjs: node scripts/straight-stations.mjs
import fs from "node:fs";
const city = JSON.parse(fs.readFileSync("public/city.json", "utf8")), LONG = 1.55, NEAR = 0.5, BLEND = 4, round = (v) => Math.round(v * 1000) / 1000;
/** A path that can be asked for the point at a distance. */
class Way {
  constructor(p) { this.p = p; this.at = [0]; for (let i = 2; i < p.length; i += 2) this.at.push(this.at.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); this.length = this.at.at(-1); }
  point(d) { d = Math.max(0, Math.min(this.length, d)); let i = 0; while (i < this.at.length - 2 && this.at[i + 1] < d) i++; const t = (d - this.at[i]) / (this.at[i + 1] - this.at[i] || 1), p = this.p; return [p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * t, p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * t]; }
  nearest(x, z, from = 0, to = this.length) { let best = from, least = Infinity; for (let d = from; d <= to; d += 0.02) { const [a, b] = this.point(d), q = Math.hypot(a - x, b - z); if (q < least) { least = q; best = d; } } return { at: best, d: least }; }
}
const locals = city.lines.filter((l) => l.kind === "local"), ways = new Map(locals.map((l) => [l, new Way(l.path)]));
// Two lines part right under Sandhurst Road. The platforms go a little to the south, where they still run together.
for (const l of locals) for (const s of l.stops) if (s.hub === "Sandhurst Road") s.at -= 1.4;
// One straight line for every station. Lines that stop next to each other share it.
const boxes = []; for (const l of locals) for (const s of l.stops) {
  const w = ways.get(l), a = w.point(s.at - LONG), b = w.point(s.at + LONG), angle = Math.atan2(b[1] - a[1], b[0] - a[0]), mid = [0, 0]; let n = 0; for (let k = -LONG; k <= LONG; k += 0.1) { const p = w.point(s.at + k); mid[0] += p[0]; mid[1] += p[1]; n++; } mid[0] /= n; mid[1] /= n;
  const same = boxes.find((q) => Math.hypot(q.x - mid[0], q.z - mid[1]) < 1 && q.hub === s.hub && Math.abs(Math.sin(q.angle - angle)) < 0.8); if (same) { same.stops.push([l, s]); continue; }
  boxes.push({ hub: s.hub, x: mid[0], z: mid[1], angle, stops: [[l, s]] });
}
// Two stations that nearly touch, like Parel and Prabhadevi, lie on one line.
for (const a of boxes) for (const b of boxes) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 2 * LONG && Math.hypot(a.x - b.x, a.z - b.z) > 1.5) { const way = Math.atan2(b.z - a.z, b.x - a.x); a.angle = Math.cos(way - a.angle) > 0 ? way : way + Math.PI; }
// Twice, because stations that are close bend each other's track.
for (let round2 = 0; round2 < 2; round2++) for (const b of boxes) for (const l of locals) {
  const w = ways.get(l), near = w.nearest(b.x, b.z); if (near.d > NEAR && !b.stops.some(([x]) => x === l)) continue; const c = Math.cos(b.angle), k0 = Math.sin(b.angle), k = k0, along = ([x, z]) => (x - b.x) * c + (z - b.z) * k;
  if (round2) { let off = 0; for (let k = -1.25; k <= 1.25; k += 0.05) { const q = w.point(near.at + k); off = Math.max(off, Math.abs((q[1] - b.z) * c - (q[0] - b.x) * k0)); } if (off < 0.03) continue; console.log("again", b.hub, l.id); }
  const p0 = w.point(near.at - 1), p1 = w.point(near.at + 1), way = Math.sign(along(p1) - along(p0)) || 1, spread = Math.abs(along(p1) - along(p0)); if (spread < 1.5 && !b.stops.some(([x]) => x === l)) { console.log("crosses", b.hub, l.id); continue; }
  let d0 = near.at, d1 = near.at; while (d0 > 0 && way * along(w.point(d0)) > -LONG) d0 -= 0.02; while (d1 < w.length && way * along(w.point(d1)) < LONG) d1 += 0.02;
  const end = (s) => [b.x + c * LONG * s * way, b.z + k * LONG * s * way], out = []; const e0 = end(-1), e1 = end(1), o0 = w.point(d0), o1 = w.point(d1), ease = (t) => (1 - t) ** 2 * (1 + 2 * t);
  for (let i = 0; i < w.at.length; i++) if (w.at[i] < d0 - BLEND) out.push(l.path[i * 2], l.path[i * 2 + 1]);
  for (let q = BLEND; q > 0.3; q -= 0.5) if (d0 - q > 0) { const p = w.point(d0 - q), t = ease(q / BLEND); out.push(p[0] + (e0[0] - o0[0]) * t, p[1] + (e0[1] - o0[1]) * t); }
  out.push(...(d0 <= 0 ? [] : e0)); if (d0 <= 0) out.push(...e0); out.push(...e1);
  for (let q = 0.5; q <= BLEND; q += 0.5) if (d1 + q < w.length) { const p = w.point(d1 + q), t = ease(q / BLEND); out.push(p[0] + (e1[0] - o1[0]) * t, p[1] + (e1[1] - o1[1]) * t); }
  for (let i = 0; i < w.at.length; i++) if (w.at[i] > d1 + BLEND) out.push(l.path[i * 2], l.path[i * 2 + 1]);
  l.path = out.map(round); ways.set(l, new Way(l.path));
}
// Cut the sharp corners that are left.
for (const l of locals) { for (let round = 0; round < 4; round++) { const p = l.path, out = [p[0], p[1]]; for (let i = 2; i < p.length - 2; i += 2) { const ax = p[i] - p[i - 2], az = p[i + 1] - p[i - 1], bx = p[i + 2] - p[i], bz = p[i + 3] - p[i + 1], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), turn = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb || 1)))); if (turn < 0.3 || la + lb < 0.12) { out.push(p[i], p[i + 1]); continue; } const s = Math.min(0.3, la * 0.4), e = Math.min(0.3, lb * 0.4); out.push(p[i] - (ax / la) * s, p[i + 1] - (az / la) * s, p[i] + (bx / lb) * e, p[i + 1] + (bz / lb) * e); } out.push(p.at(-2), p.at(-1)); l.path = out; } l.path = l.path.map(round); ways.set(l, new Way(l.path)); }
for (const b of boxes) for (const [l, s] of b.stops) s.at = Math.round(ways.get(l).nearest(b.x, b.z).at * 100) / 100;
for (const l of locals) l.stops.sort((a, b) => a.at - b.at);
fs.writeFileSync("public/city.json", JSON.stringify(city)); console.log("straight along", boxes.length, "stations");
