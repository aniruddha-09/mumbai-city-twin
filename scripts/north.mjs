// Bhayandar to Virar. The tracks, stations and coast there are real, but the bus timetable has no stops, so the streets are laid out by hand:
// a grid that follows the railway around every station, roads that join the towns on both sides of the tracks, and the highway further east.
export const TOWNS = [
  { hub: "Bhayandar", west: 4, east: 4, up: 3, down: 3 }, { hub: "Naigaon", west: 2, east: 3, up: 2, down: 2 }, { hub: "Vasai Road", west: 6, east: 5, up: 5, down: 4 },
  { hub: "Nalla Sopara", west: 5, east: 5, up: 4, down: 5 }, { hub: "Virar", west: 5, east: 5, up: 3, down: 5 },
];
/** Towns that are joined by a road beside the tracks. Naigaon and Bhayandar have the Vasai creek between them. */
export const JOINED = [["Naigaon", "Vasai Road"], ["Vasai Road", "Nalla Sopara"], ["Nalla Sopara", "Virar"]];
export const HIGHWAY = [[72.884, 19.277], [72.9, 19.29], [72.912, 19.305], [72.917, 19.325], [72.912, 19.35], [72.905, 19.375], [72.9, 19.4], [72.896, 19.425], [72.893, 19.45], [72.888, 19.468]];
/** Residents and jobs of the area around each station, as for the wards. Everyone from further north is counted at Virar. */
export const OUTSIDE = [["Mira Road", 420, 0.6], ["Bhayandar", 300, 0.4], ["Vasai Road", 330, 0.4], ["Nalla Sopara", 330, 0.2], ["Virar", 320, 0.3], ["Thane", 2200, 4], ["Vashi", 1000, 4]];
export const NAMES = [
  ["Virar West", 72.806, 19.4555], ["Virar East", 72.8185, 19.4545], ["Bolinj", 72.7985, 19.462], ["Global City Virar", 72.796, 19.4475], ["Agashi Road", 72.8, 19.4595], ["Manvelpada", 72.824, 19.445], ["Phoolpada", 72.822, 19.46],
  ["Nalla Sopara West", 72.812, 19.418], ["Nalla Sopara East", 72.827, 19.417], ["Achole", 72.829, 19.41], ["Vasai West", 72.826, 19.383], ["Vasai East", 72.84, 19.386], ["Evershine City", 72.844, 19.394], ["Ambadi Road", 72.825, 19.379], ["Manickpur", 72.8265, 19.374],
  ["Naigaon West", 72.841, 19.352], ["Naigaon East", 72.853, 19.351], ["Bhayandar West", 72.845, 19.309], ["Bhayandar East", 72.859, 19.31],
];

/** Adds the streets. line is the real track, and at gives the distance along it of each station. */
export function layNorth({ line, at, nodes, adj, connect, dist, xz, onLand }) {
  let seed = 41; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, STEP = 2.7, ROWS = [1.15, 3.5, 6.1, 8.8, 11.6, 14.4];
  const point = (d) => { for (let i = 2; i < line.length; i += 2) { const dx = line[i] - line[i - 2], dz = line[i + 1] - line[i - 1], l = Math.hypot(dx, dz) || 1e-9; if (d <= l || i >= line.length - 2) { const t = d / l; return [line[i - 2] + dx * t, line[i - 1] + dz * t, dx / l, dz / l]; } d -= l; } };
  // The direction is taken over a longer stretch, so that small bends in the track do not twist the streets.
  const beside = (d, off) => { const [x, z] = point(d), a = point(d - 4), b = point(d + 4), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return [x - uz * off, z + ux * off]; };
  const add = (p) => { adj.push(new Map()); return nodes.push({ p, n: 1 }) - 1; }, own = [], street = (a, b, lanes) => connect(a, b, { kmh: lanes > 1 ? 30 : 24, lanes, buses: lanes > 1 ? 60 : 12 });
  const grids = new Map();
  for (const t of TOWNS) {
    const mid = at(t.hub), grid = new Map(), id = (i, j) => `${i},${j}`; grids.set(t.hub, grid);
    for (let i = -t.down; i <= t.up; i++) for (let j = -t.west; j <= t.east; j++) {
      if (!j) continue; const main = Math.abs(j) === 1 || i === 0, shake = main ? 0.1 : 0.7, p = beside(mid + i * STEP + 1.2 + (random() - 0.5) * shake, Math.sign(j) * (ROWS[Math.abs(j) - 1] + (random() - 0.5) * shake)); if (onLand(p)) { const k = add(p); grid.set(id(i, j), k); own.push(k); }
    }
    for (const [k, a] of grid) {
      const [i, j] = k.split(",").map(Number), along = grid.get(id(i + 1, j)), out = grid.get(id(i, j + 1)), row = Math.abs(j);
      if (along !== undefined && (row === 1 || row === 3 || random() > 0.22)) street(a, along, row === 1 || row === 3 ? 2 : 1);
      if (out !== undefined && (i === 0 || random() > 0.2)) street(a, out, i === 0 ? 2 : 1);
      if (j === -1 && i === -1 && grid.has(id(i, 1))) street(a, grid.get(id(i, 1)), 2); // the road under the tracks
    }
  }
  const chain = (a, b, points, lanes) => { let last = a; for (const p of points) { const k = add(p); own.push(k); street(last, k, lanes); last = k; } street(last, b, lanes); };
  for (const [from, to] of JOINED) for (const j of [-3, 3, -2, 2]) {
    const A = TOWNS.find((t) => t.hub === from), B = TOWNS.find((t) => t.hub === to), a = grids.get(from).get(`${A.up},${j}`), b = grids.get(to).get(`${-B.down},${j}`); if (a === undefined || b === undefined || (Math.abs(j) === 2 && from !== "Naigaon")) continue;
    const d0 = at(from) + A.up * STEP + 1.2, d1 = at(to) - B.down * STEP + 1.2, n = Math.round((d1 - d0) / 3), points = []; for (let i = 1; i < n; i++) points.push(beside(d0 + ((d1 - d0) * i) / n, Math.sign(j) * ROWS[Math.abs(j) - 1])); if (points.every(onLand)) chain(a, b, points, 2);
  }
  // The highway, with a road from every town and one from Bhayandar to the streets of Mira Road.
  const high = []; HIGHWAY.map(xz).forEach((p, i, all) => { const from = all[i - 1]; const n = from ? Math.max(1, Math.round(dist(from, p) / 8)) : 1; for (let k = from ? 1 : 0; k <= (from ? n : 0); k++) { const q = from ? [from[0] + ((p[0] - from[0]) * k) / n, from[1] + ((p[1] - from[1]) * k) / n] : p, node = add(q); if (high.length) connect(high.at(-1), node, { name: "Western Express Highway", kmh: 60, lanes: 4, buses: 40 }); high.push(node); } });
  const nearest = (p, list) => list.reduce((b, i) => (dist(nodes[i].p, p) < dist(nodes[b].p, p) ? i : b)), join = (a, b, lanes) => { const p = nodes[a].p, q = nodes[b].p, n = Math.max(1, Math.round(dist(p, q) / 3)); chain(a, b, Array.from({ length: n - 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * (i + 1)) / n, p[1] + ((q[1] - p[1]) * (i + 1)) / n]), lanes); };
  for (const t of TOWNS) { const g = grids.get(t.hub); let j = t.east; while (j > 1 && !g.has(`0,${j}`)) j--; const a = g.get(`0,${j}`); join(a, nearest(nodes[a].p, high), 2); }
  const old = nodes.map((_, i) => i).filter((i) => i < own[0] && adj[i].size && !own.includes(i)); join(high[0], nearest(nodes[high[0]].p, old), 3);
  const south = grids.get("Bhayandar"); for (const j of [-1, 1, -3, 3]) { const a = south.get(`-3,${j}`); if (a !== undefined) { const b = nearest(nodes[a].p, old); if (dist(nodes[a].p, nodes[b].p) < 25) join(a, b, 2); } }
}
