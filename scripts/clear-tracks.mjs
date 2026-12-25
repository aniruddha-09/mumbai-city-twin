// Moves road junctions that lie on the railway off it, and removes the buildings that are then in the way.
// Run once after build-city.mjs: node scripts/clear-tracks.mjs
import fs from "node:fs";
const city = JSON.parse(fs.readFileSync("public/city.json", "utf8")), n = city.roadNodes, ROOM = 0.46;
const rails = city.lines.filter((l) => l.kind === "local").flatMap((l) => l.path.flatMap((_, i, p) => (i % 2 || i + 3 >= p.length ? [] : [[p[i], p[i + 1], p[i + 2], p[i + 3]]])));
const near = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return { x: ax + dx * t, z: az + dz * t, dx, dz, d: Math.hypot(x - ax - dx * t, z - az - dz * t) }; };
const nearest = (x, z) => { let best = { d: Infinity }; for (const s of rails) { if (Math.abs(s[0] - x) > 25 || Math.abs(s[1] - z) > 25) continue; const q = near(x, z, s); if (q.d < best.d) best = q; } return best; };
const next = Array.from({ length: n.length / 2 }, () => []); for (const [a, b] of city.roads) { next[a].push(b); next[b].push(a); }
const wide = next.map((_, i) => Math.max(0, ...city.roads.filter((r) => r[0] === i || r[1] === i).map((r) => 0.05 + r[3] * 0.05))), moved = new Set();
for (let round = 0; round < 6; round++) for (let i = 0; i < next.length; i++) {
  const x = n[i * 2], z = n[i * 2 + 1], q = nearest(x, z), need = ROOM + wide[i]; if (q.d >= need - 0.01) continue;
  const l = Math.hypot(q.dx, q.dz), ux = q.dz / l, uz = -q.dx / l, side = (px, pz) => (px - q.x) * ux + (pz - q.z) * uz;
  // To the side it is on, or the side where most of its roads go.
  const own = side(x, z), votes = next[i].reduce((s, k) => s + Math.sign(side(n[k * 2], n[k * 2 + 1])), 0), way = Math.abs(own) > 0.12 ? Math.sign(own) : Math.sign(votes) || 1;
  n[i * 2] = Math.round((q.x + ux * way * need) * 100) / 100; n[i * 2 + 1] = Math.round((q.z + uz * way * need) * 100) / 100; moved.add(i);
}
const raw = fs.readFileSync("public/buildings.bin"), first = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
// Seven numbers for every building: x, z, width, depth, height, angle, kind. z is shifted, see build-city.mjs.
const paths = city.roads.filter(([a, b]) => moved.has(a) || moved.has(b)).map(([a, b, , l]) => [n[a * 2], n[a * 2 + 1], n[b * 2], n[b * 2 + 1], 0.05 + l * 0.05]), keep = [];
for (let i = 0; i < first.length; i += 7) {
  const x = first[i] / 100, z = (first[i + 1] - 10000) / 100, r = Math.min(first[i + 2], first[i + 3]) / 200;
  if (!paths.some((p) => Math.min(p[0], p[2]) - 1 < x && Math.max(p[0], p[2]) + 1 > x && Math.min(p[1], p[3]) - 1 < z && Math.max(p[1], p[3]) + 1 > z && near(x, z, p).d < p[4] + 0.1 + r)) keep.push(...first.slice(i, i + 7));
}
fs.writeFileSync("public/buildings.bin", Buffer.from(new Int16Array(keep).buffer)); fs.writeFileSync("public/city.json", JSON.stringify(city));
console.log("moved", moved.size, "junctions, removed", (first.length - keep.length) / 7, "buildings");
