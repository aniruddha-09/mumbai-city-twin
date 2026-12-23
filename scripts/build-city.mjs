// Builds public/city.json from open data. See README for the sources.
// Usage: node scripts/build-city.mjs <folder with BMC_Wards.geojson, MMR.geojson, slumClusters.geojson, raw_osm_data.json, hops.json>
import fs from "node:fs";
import path from "node:path";
import { LINES } from "./lines.mjs";
import { layNorth, NAMES, OUTSIDE } from "./north.mjs";

const dir = process.argv[2];
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));

// One unit is 100 metres. x runs east, z runs south, and the origin is near Saki Naka.
const LON = 72.89, LAT = 19.1, KX = Math.cos((LAT * Math.PI) / 180) * 1113.2, KZ = 1113.2;
const xz = ([lon, lat]) => [(lon - LON) * KX, (LAT - lat) * KZ];
const BOX = { x0: xz([72.745, 0])[0], x1: xz([73.03, 0])[0], z0: xz([0, 19.47])[1], z1: xz([0, 18.87])[1] };
const inBox = ([x, z]) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r2 = (n) => Math.round(n * 100) / 100;
const flat = (pts) => pts.flatMap(([x, z]) => [r2(x), r2(z)]);

let seed = 7;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function simplify(pts, tolerance) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const d = toSegment(pts[i], pts[a], pts[b]); if (d > far) { far = d; at = i; } }
    if (far > tolerance) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function toSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
function simplifyRing(ring, tolerance) {
  if (dist(ring[0], ring.at(-1)) > 0.001) ring = [...ring, ring[0]];
  const half = ring.length >> 1;
  return [...simplify(ring.slice(0, half + 1), tolerance), ...simplify(ring.slice(half), tolerance).slice(1, -1)];
}
function clip(ring) {
  const sides = [[0, BOX.x0, 1], [0, BOX.x1, -1], [1, BOX.z0, 1], [1, BOX.z1, -1]];
  for (const [axis, at, sign] of sides) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], ia = (a[axis] - at) * sign >= 0, ib = (b[axis] - at) * sign >= 0;
      if (ia) out.push(a);
      if (ia !== ib) { const t = (at - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    ring = out; if (!ring.length) break;
  }
  return ring;
}
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const inside = ([x, z], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);

// ---- Land and wards -----------------------------------------------------------------------------
// People: Census 2011. Jobs: a rough share of the city's jobs, set by hand to match its known business districts.
const WARDS = {
  A: ["Fort and Colaba", 185, 13], B: ["Dongri", 127, 3.5], C: ["Kalbadevi", 166, 4.5], D: ["Malabar Hill", 347, 4.5], E: ["Byculla", 393, 4],
  "F/S": ["Parel", 361, 4.5], "F/N": ["Matunga and Sion", 529, 3], "G/S": ["Worli", 378, 9], "G/N": ["Dadar and Dharavi", 599, 5.5],
  "H/E": ["Bandra East and BKC", 557, 9], "H/W": ["Bandra West", 308, 3.5], "K/E": ["Andheri East", 824, 11], "K/W": ["Andheri West", 749, 5],
  L: ["Kurla", 902, 4.5], "M/E": ["Govandi", 808, 2], "M/W": ["Chembur", 412, 2.5], N: ["Ghatkopar", 623, 3.5], "P/N": ["Malad", 941, 3.5],
  "P/S": ["Goregaon", 464, 4.5], "R/S": ["Kandivali", 691, 2], "R/C": ["Borivali", 562, 2], "R/N": ["Dahisar", 431, 1], S: ["Powai and Bhandup", 744, 4], T: ["Mulund", 341, 2],
};
const wards = load("BMC_Wards.geojson").features.map((f) => {
  const id = f.properties.name, [name, people, jobs] = WARDS[id];
  const rings = polys(f.geometry).map((p) => p[0].map(xz)).sort((a, b) => area(b) - area(a));
  return { id, name, people, jobs, rings };
});
const wardAt = (p) => wards.findIndex((w) => w.rings.some((r) => inside(p, r)));

const land = [];
for (const p of polys(load("MMR.geojson").features[0].geometry)) {
  const ring = clip(p[0].map(xz)); if (ring.length < 4 || area(ring) < 4) continue;
  land.push([ring, ...p.slice(1).map((h) => clip(h.map(xz))).filter((h) => h.length > 3 && area(h) > 2)]);
}

// ---- Rail paths ---------------------------------------------------------------------------------
const railNodes = new Map(), railPos = [];
const railNode = (id, p) => { if (!railNodes.has(id)) { railNodes.set(id, railPos.length); railPos.push({ p, to: [] }); } return railNodes.get(id); };
const elements = load("raw_osm_data.json").elements;
const osm = new Map(elements.filter((e) => e.type === "node").map((e) => [e.id, xz([e.lon, e.lat])]));
for (const way of elements) {
  if (way.type !== "way") continue;
  let last = -1;
  for (const id of way.nodes) {
    if (!osm.has(id)) { last = -1; continue; }
    const n = railNode(id, osm.get(id));
    if (last >= 0) { const d = dist(railPos[last].p, railPos[n].p); railPos[last].to.push([n, d]); railPos[n].to.push([last, d]); }
    last = n;
  }
}
function railPath(a, b) {
  const near = (p) => railPos.map((n, i) => [dist(n.p, p), i]).filter(([d]) => d < 3.5).sort((x, y) => x[0] - y[0]).slice(0, 40);
  const starts = near(a), ends = new Map(near(b).map(([d, i]) => [i, d]));
  if (!starts.length || !ends.size) return [a, b];
  const cost = new Map(), from = new Map(), heap = [];
  for (const [d, i] of starts) { cost.set(i, d * 2); heap.push([d * 2, i]); }
  const limit = dist(a, b) * 1.5 + 4; let best = null;
  while (heap.length) {
    heap.sort((x, y) => y[0] - x[0]); const [c, i] = heap.pop();
    if (c > limit || (best && c > best[0])) break;
    if (c > cost.get(i)) continue;
    if (ends.has(i) && (!best || c + ends.get(i) * 2 < best[0])) best = [c + ends.get(i) * 2, i];
    for (const [j, d] of railPos[i].to) if (c + d < (cost.get(j) ?? 1e9)) { cost.set(j, c + d); from.set(j, i); heap.push([c + d, j]); }
  }
  if (!best) return [a, b];
  const out = []; for (let i = best[1]; i !== undefined; i = from.get(i)) out.push(railPos[i].p);
  return out.reverse();
}
const lines = LINES.map((line) => {
  let points = [], at = [0]; const stops = line.stops.map(([hub, lon, lat]) => ({ hub, p: xz([lon, lat]) }));
  const straight = [];
  stops.slice(1).forEach((s, i) => {
    let leg = line.kind === "local" ? railPath(stops[i].p, s.p) : [stops[i].p, s.p];
    if (line.kind === "local" && leg.length === 2) straight.push(`${stops[i].hub}–${s.hub}`);
    if (points.length && dist(points.at(-1), leg[0]) < 0.01) leg = leg.slice(1);
    points.push(...leg); at.push(points.length - 1);
  });
  // Round metro corners, smooth the small sideways jumps where OSM paths change tracks.
  const marks = at.map((i) => points[i]);
  points = line.kind === "local" ? chaikin(simplify(points, 0.12), 1) : chaikin(points, 3);
  const length = [0]; for (let i = 1; i < points.length; i++) length.push(length[i - 1] + dist(points[i - 1], points[i]));
  let search = 0;
  const stopAt = marks.map((m, k) => {
    let best = [1e9, 0];
    for (let i = search; i < points.length - 1; i++) {
      if (k > 0 && length[i] > length[search] + dist(marks[k - 1], m) * 2 + 6) break;
      const a = points[i], b = points[i + 1], l = dist(a, b) || 1, t = Math.max(0, Math.min(1, ((m[0] - a[0]) * (b[0] - a[0]) + (m[1] - a[1]) * (b[1] - a[1])) / (l * l)));
      const d = Math.hypot(a[0] + (b[0] - a[0]) * t - m[0], a[1] + (b[1] - a[1]) * t - m[1]);
      if (d < best[0]) best = [d, length[i] + l * t, i];
    }
    search = best[2] ?? search; return r2(best[1]);
  });
  if (straight.length) console.log(line.name, "straight legs:", straight.join(", "));
  console.log(line.name, (length.at(-1) / 10).toFixed(1), "km,", points.length, "points");
  return { id: line.id, name: line.name, colour: line.colour, kind: line.kind, underground: !!line.underground, kmh: line.kmh, headway: line.headway, path: flat(points), stops: stops.map((s, i) => ({ hub: s.hub, at: stopAt[i] })) };
});
function chaikin(pts, times) {
  for (let k = 0; k < times; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (i) out.push([a[0] * 0.8 + b[0] * 0.2, a[1] * 0.8 + b[1] * 0.2]); if (i < pts.length - 2) out.push([a[0] * 0.2 + b[0] * 0.8, a[1] * 0.2 + b[1] * 0.8]); }
    out.push(pts.at(-1)); pts = out;
  }
  return pts;
}
const hubs = new Map();
for (const l of LINES) for (const [hub, lon, lat] of l.stops) { const h = hubs.get(hub) ?? { name: hub, ps: [] }; h.ps.push(xz([lon, lat])); hubs.set(hub, h); }
const stations = [...hubs.values()].map((h) => ({ name: h.name, x: r2(h.ps.reduce((s, p) => s + p[0], 0) / h.ps.length), z: r2(h.ps.reduce((s, p) => s + p[1], 0) / h.ps.length) }));

// ---- Roads from the bus timetable ----------------------------------------------------------------
const { stops, hops } = load("hops.json");
const nodes = [], nodeOf = new Map(), cell = new Map();
const key = (p, s) => `${Math.floor(p[0] / s)},${Math.floor(p[1] / s)}`;
for (const [id, [, lon, lat]] of stops) {
  const p = xz([lon, lat]); if (!inBox(p)) continue;
  let near = -1, best = 1.3;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const n of cell.get(key([p[0] + dx * 1.3, p[1] + dz * 1.3], 1.3)) ?? []) { const d = dist(nodes[n].p, p); if (d < best) { best = d; near = n; } }
  if (near < 0) { near = nodes.length; nodes.push({ p, n: 0, sum: [0, 0] }); const k = key(p, 1.3); cell.set(k, [...(cell.get(k) ?? []), near]); }
  const n = nodes[near]; n.n++; n.sum[0] += p[0]; n.sum[1] += p[1]; nodeOf.set(id, near);
}
for (const n of nodes) n.p = [n.sum[0] / n.n, n.sum[1] / n.n];
const pairs = new Map();
for (const [a, b, hours] of hops) {
  const i = nodeOf.get(a), j = nodeOf.get(b); if (i === undefined || j === undefined || i === j) continue;
  const k = i < j ? `${i},${j}` : `${j},${i}`, e = pairs.get(k) ?? { a: Math.min(i, j), b: Math.max(i, j), buses: 0 };
  e.buses += hours.reduce((s, h) => s + h, 0); pairs.set(k, e);
}
const adj = nodes.map(() => new Map());
const path2 = (a, b, max) => {
  const cost = new Map([[a, 0]]), from = new Map(), heap = [[0, a]];
  while (heap.length) {
    let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;
    const [c, i] = heap.splice(m, 1)[0]; if (c > max) return null; if (i === b) { const out = [b]; while (out[0] !== a) out.unshift(from.get(out[0])); return out; }
    if (c > cost.get(i)) continue;
    for (const [j, e] of adj[i]) { const d = c + e.d; if (d < (cost.get(j) ?? 1e9)) { cost.set(j, d); from.set(j, i); heap.push([d, j]); } }
  }
  return null;
};
let dropped = 0;
// Shortest hops first. A longer hop that existing roads already cover adds its buses to them instead.
for (const e of [...pairs.values()].map((e) => ({ ...e, d: dist(nodes[e.a].p, nodes[e.b].p) })).sort((x, y) => x.d - y.d)) {
  const way = path2(e.a, e.b, e.d * 1.28 + 0.4);
  if (way) { for (let i = 1; i < way.length; i++) adj[way[i - 1]].get(way[i]).buses += e.buses; continue; }
  if (e.d > 32 || (e.d > 12 && e.buses < 12)) { dropped++; continue; }
  // Pull the hop through any stop that sits almost on it, so parallel lines do not pile up.
  const edge = { a: e.a, b: e.b, d: e.d, buses: e.buses }; adj[e.a].set(e.b, edge); adj[e.b].set(e.a, edge);
}
// Big roads that have few or no bus stops: [name, km/h, lanes each way, points].
const BIG = [
  ["Bandra-Worli Sea Link", 65, 4, [[72.8385, 19.0445], [72.8285, 19.0405], [72.8195, 19.034], [72.8165, 19.0265], [72.8165, 19.0165]]],
  ["Coastal Road", 65, 4, [[72.8165, 19.0165], [72.8135, 19.0055], [72.8105, 18.996], [72.808, 18.982], [72.8045, 18.9715], [72.808, 18.956], [72.8215, 18.945]]],
  ["Eastern Freeway", 60, 3, [[72.8415, 18.943], [72.8465, 18.957], [72.8495, 18.975], [72.8535, 18.992], [72.8655, 19.004], [72.879, 19.02], [72.893, 19.035], [72.9015, 19.0455], [72.9125, 19.056]]],
  ["Western Express Highway", 55, 5, [[72.8475, 19.056], [72.8525, 19.071], [72.8545, 19.0865], [72.8555, 19.101], [72.8556, 19.118], [72.8557, 19.13], [72.8562, 19.142], [72.8567, 19.154], [72.8573, 19.169], [72.8585, 19.18], [72.8587, 19.19], [72.8602, 19.2], [72.8625, 19.212], [72.8632, 19.224], [72.8638, 19.233], [72.8665, 19.244], [72.8672, 19.2525], [72.873, 19.263], [72.884, 19.277]]],
  ["Eastern Express Highway", 55, 5, [[72.869, 19.043], [72.88, 19.0545], [72.893, 19.061], [72.905, 19.07], [72.914, 19.083], [72.922, 19.0965], [72.9335, 19.1105], [72.9415, 19.127], [72.949, 19.143], [72.9575, 19.156], [72.9655, 19.1725], [72.9715, 19.1855], [72.9785, 19.199]]],
];
const connect = (i, j, extra) => { const d = dist(nodes[i].p, nodes[j].p), e = adj[i].get(j) ?? { a: i, b: j, d, buses: 40 }; Object.assign(e, extra); adj[i].set(j, e); adj[j].set(i, e); };
for (const [name, kmh, lanes, pts] of BIG) {
  let last = -1; const all = pts.map(xz);
  all.forEach((p, k) => {
    const i = nodes.push({ p, n: 1 }) - 1; adj.push(new Map());
    if (last >= 0) connect(last, i, { name, kmh, lanes });
    const bridge = (name.includes("Sea Link") || name === "Coastal Road") && k > 0 && k < all.length - 1 && !(name === "Coastal Road" && k === 3);
    const ramps = nodes.map((n, j) => [dist(n.p, p), j]).filter(([d, j]) => j < i && d > 0 && adj[j].size > 0).sort((x, y) => x[0] - y[0]).slice(0, bridge ? 0 : 2);
    for (const [d, j] of ramps) if (d < 9) connect(i, j, { kmh: 25, lanes: 2 });
    const same = nodes.findIndex((n, j) => j < i && dist(n.p, p) < 0.05); if (same >= 0) connect(i, same, { name, kmh, lanes });
    last = i;
  });
}
const onLand = (p) => land.some(([outer, ...holes]) => inside(p, outer) && !holes.some((h) => inside(p, h)));
{ const w = lines.find((l) => l.id === "western"); layNorth({ line: w.path, at: (hub) => w.stops.find((s) => s.hub === hub).at, nodes, adj, connect, dist, xz, onLand }); }
// Keep only the part of the network that hangs together.
const comp = new Int32Array(nodes.length).fill(-1); let biggest = [0, 0];
nodes.forEach((_, s) => { if (comp[s] >= 0) return; const q = [s]; comp[s] = s; let n = 0; while (q.length) { const i = q.pop(); n++; for (const j of adj[i].keys()) if (comp[j] < 0) { comp[j] = s; q.push(j); } } if (n > biggest[0]) biggest = [n, s]; });
const renum = new Map(); nodes.forEach((_, i) => { if (comp[i] === biggest[1]) renum.set(i, renum.size); });
const roadNodes = [...renum.keys()].map((i) => nodes[i]), edges = new Set(); for (const i of renum.keys()) for (const e of adj[i].values()) edges.add(e);
const sorted = [...edges].map((e) => e.buses).sort((a, b) => a - b), q = (f) => sorted[Math.floor(sorted.length * f)];
const names = []; 
const roads = [...edges].map((e) => {
  const busy = e.buses > q(0.85) ? 2 : e.buses > q(0.5) ? 1 : 0;
  let name = -1; if (e.name) { name = names.indexOf(e.name); if (name < 0) name = names.push(e.name) - 1; }
  return [renum.get(e.a), renum.get(e.b), e.kmh ?? [24, 27, 32][busy], e.lanes ?? [1, 2, 3][busy], Math.round(e.buses / 18), name];
});
console.log("roads:", roadNodes.length, "nodes,", roads.length, "edges, dropped", dropped, "| long:", roads.filter((r) => dist(roadNodes[r[0]].p, roadNodes[r[1]].p) > 15).length);

// ---- Parks and lakes, traced by hand ---------------------------------------------------------------
const poly = (...pts) => pts.map(xz);
const GREEN = {
  "Sanjay Gandhi National Park": poly([72.868, 19.24], [72.874, 19.254], [72.888, 19.262], [72.9, 19.285], [72.93, 19.29], [72.945, 19.262], [72.945, 19.235], [72.935, 19.205], [72.934, 19.185], [72.922, 19.165], [72.913, 19.15], [72.9, 19.155], [72.888, 19.175], [72.878, 19.19], [72.872, 19.21]),
  "Aarey Colony": poly([72.866, 19.172], [72.888, 19.173], [72.9, 19.153], [72.895, 19.135], [72.88, 19.14], [72.868, 19.152]),
  "Mahalaxmi Racecourse": poly([72.8175, 18.989], [72.824, 18.9895], [72.8235, 18.9835], [72.8185, 18.983]),
  "Shivaji Park": poly([72.8365, 19.0285], [72.8395, 19.0285], [72.8398, 19.0255], [72.8368, 19.0252]),
  "Trombay hills": poly([72.905, 19.03], [72.925, 19.035], [72.935, 19.018], [72.93, 19.003], [72.91, 19.005]),
  "Oval Maidan": poly([72.8285, 18.9345], [72.8302, 18.9345], [72.8298, 18.927], [72.8282, 18.927]),
  "Azad Maidan": poly([72.8295, 18.9415], [72.8325, 18.9412], [72.832, 18.9365], [72.8295, 18.937]),
};
const LAKES = {
  "Powai Lake": poly([72.897, 19.129], [72.902, 19.1335], [72.91, 19.131], [72.914, 19.126], [72.909, 19.1215], [72.901, 19.1225]),
  "Vihar Lake": poly([72.9, 19.152], [72.905, 19.158], [72.912, 19.157], [72.917, 19.15], [72.912, 19.141], [72.905, 19.143]),
  "Tulsi Lake": poly([72.914, 19.193], [72.919, 19.195], [72.922, 19.19], [72.918, 19.186]),
};
const AIRPORT = poly([72.8535, 19.0985], [72.863, 19.0985], [72.884, 19.0915], [72.884, 19.0835], [72.87, 19.0845], [72.854, 19.089]);
const RUNWAYS = [[[72.8525, 19.0887], [72.8835, 19.0885]], [[72.8545, 19.097], [72.8715, 19.081]]].map((r) => r.map(xz));
const open = [...Object.values(GREEN), ...Object.values(LAKES), AIRPORT];

// ---- Buildings, placed in rows along the real roads --------------------------------------------------
// [lon, lat, radius, tallest] in units of 100 m. These follow the real skyline: Nariman Point, Lower Parel, Worli, BKC and so on.
const TOWERS = [[72.8235, 18.927, 5, 1.2], [72.808, 18.956, 9, 1.5], [72.828, 18.998, 9, 2.6], [72.817, 19.008, 8, 2.4], [72.8265, 18.973, 9, 2.1], [72.843, 18.99, 8, 1.6], [72.865, 19.063, 10, 1.0], [72.827, 19.055, 9, 0.7], [72.832, 19.135, 14, 1.2], [72.87, 19.117, 10, 0.8],
  [72.908, 19.118, 9, 1.4], [72.856, 19.165, 12, 1.4], [72.862, 19.205, 13, 1.7], [72.862, 19.23, 12, 1.5], [72.94, 19.172, 11, 1.6], [72.925, 19.13, 9, 1.3], [72.97, 19.215, 18, 1.4], [72.87, 19.02, 10, 1.7], [72.915, 19.085, 10, 1.1], [72.835, 19.19, 12, 1.2]].map(([a, b, r, h]) => [...xz([a, b]), r, h]);
const slums = load("slumClusters.geojson").features.flatMap((f) => (f.geometry ? polys(f.geometry) : [])).map((p) => p[0].map(xz)).filter((r) => area(r) > 0.15)
  .map((r) => ({ r, x0: Math.min(...r.map((p) => p[0])), x1: Math.max(...r.map((p) => p[0])), z0: Math.min(...r.map((p) => p[1])), z1: Math.max(...r.map((p) => p[1])) }));
const inSlum = (p) => slums.some((s) => p[0] > s.x0 && p[0] < s.x1 && p[1] > s.z0 && p[1] < s.z1 && inside(p, s.r));

const segs = new Map(), SEG = 4;
const addSeg = (a, b, gap) => { const n = Math.ceil(dist(a, b) / SEG) + 1; const seen = new Set(); for (let i = 0; i <= n; i++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = key([a[0] + ((b[0] - a[0]) * i) / n + dx * SEG, a[1] + ((b[1] - a[1]) * i) / n + dz * SEG], SEG); if (!seen.has(k)) { seen.add(k); segs.set(k, [...(segs.get(k) ?? []), [a, b, gap]]); } } };
for (const [a, b, , l] of roads) addSeg(roadNodes[a].p, roadNodes[b].p, 0.12 + l * 0.05);
for (const l of lines) if (!l.underground) for (let i = 2; i < l.path.length; i += 2) addSeg([l.path[i - 2], l.path[i - 1]], [l.path[i], l.path[i + 1]], l.kind === "local" ? 0.42 : 0.2);
for (const s of stations) addSeg([s.x, s.z], [s.x + 0.01, s.z], 0.9);
const blocks = [], taken = new Map();
const free = (p, r) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const b of taken.get(key([p[0] + dx, p[1] + dz], 1)) ?? []) if (Math.hypot(b[0] - p[0], b[1] - p[1]) < (b[2] + r) * 0.86) return false; return true; };
for (const [a, b] of roads.slice().sort((x, y) => y[4] - x[4])) {
  const A = roadNodes[a].p, B = roadNodes[b].p, l = dist(A, B); if (l < 0.4 || l > 15) continue;
  const ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, rot = Math.atan2(uz, ux);
  for (const side of [-1, 1]) for (let row = 0; row < 5; row++) {
    for (let t = 0.2 + random() * 0.3; t < l; ) {
      const off = side * (0.42 + row * 0.62 + random() * 0.1), p = [A[0] + ux * t - uz * off, A[1] + uz * t + ux * off];
      const w = 0.3 + random() * 0.32, d = 0.26 + random() * 0.24; t += w + 0.1 + random() * 0.14;
      if (random() < 0.06 + row * 0.09 || !inBox(p)) continue;
      const r = Math.max(w, d) / 2;
      if (!free(p, r) || (segs.get(key(p, SEG)) ?? []).some(([q, s, gap]) => toSegment(p, q, s) < gap + d / 2) || open.some((o) => inside(p, o)) || !onLand(p)) continue;
      const slum = inSlum(p), k = key(p, 1);
      let h = 0.1 + random() ** 2 * 0.22;
      if (!slum) for (const [x, z, reach, top] of TOWERS) { const f = 1 - Math.hypot(p[0] - x, p[1] - z) / reach; if (f > 0) h = Math.max(h, top * (0.15 + 0.85 * random() ** 3.2) * (0.35 + 0.65 * f)); }
      if (slum) for (let i = 0; i < 4; i++) blocks.push([p[0] + (i % 2 ? 1 : -1) * w * 0.24, p[1] + (i > 1 ? 1 : -1) * d * 0.24, w * 0.44, d * 0.42, 0.035 + random() * 0.035, rot + (random() - 0.5) * 0.3, 1]);
      else blocks.push([p[0], p[1], h > 0.7 ? Math.min(w, 0.36) : w, h > 0.7 ? Math.min(d, 0.32) : d, h, rot, 0]);
      taken.set(k, [...(taken.get(k) ?? []), [p[0], p[1], r]]);
    }
  }
}
// The map is longer than 16 bits can hold, so z is shifted. unpack() in src/sim/city.ts puts it back.
const SHIFT = 10000;
const bin = new Int16Array(blocks.length * 7);
blocks.forEach((b, i) => bin.set([b[0] * 100, b[1] * 100 + SHIFT, b[2] * 100, b[3] * 100, b[4] * 1000, b[5] * 1000, b[6]], i * 7));
fs.writeFileSync("public/buildings.bin", Buffer.from(bin.buffer));
console.log("buildings:", blocks.length, "of which small homes", blocks.filter((b) => b[6]).length, (bin.byteLength / 1024).toFixed(0), "KB");

// ---- Trees: thick in the parks, thin wherever nothing is built -----------------------------------------
const trees = [], woods = Object.entries(GREEN).filter(([n]) => !/Racecourse|Maidan/.test(n)).map(([, r]) => r);
for (let tries = 0; tries < 540000 && trees.length < 72000; tries++) {
  const p = [BOX.x0 + random() * (BOX.x1 - BOX.x0), BOX.z0 + random() * (BOX.z1 - BOX.z0)], wood = woods.some((r) => inside(p, r));
  if (!wood && random() < 0.8) continue;
  if (Object.values(LAKES).some((r) => inside(p, r)) || (!wood && open.some((o) => inside(p, o))) || !free(p, 0.1) || (segs.get(key(p, SEG)) ?? []).some(([q, s, gap]) => toSegment(p, q, s) < gap + 0.12) || !onLand(p)) continue;
  trees.push(p[0] * 100, p[1] * 100 + SHIFT, (wood ? 0.75 : 0.35) * 100 * (0.6 + random() * 0.8));
}
fs.writeFileSync("public/trees.bin", Buffer.from(new Int16Array(trees).buffer));
console.log("trees:", trees.length / 3);

// ---- Zones: where trips start and end -----------------------------------------------------------------
// Areas outside the city proper are one zone each, at their station. The ones at the edge also stand for everyone from further away.
const zones = [];
wards.forEach((w, k) => {
  const own = roadNodes.map((n, i) => i).filter((i) => wardAt(roadNodes[i].p) === k && !open.some((o) => inside(roadNodes[i].p, o)));
  const count = Math.max(3, Math.min(9, Math.round(area(w.rings[0]) / 280))), chosen = [own[Math.floor(own.length / 2)]];
  while (chosen.length < count) { let far = [-1, -1]; for (const i of own) { const d = Math.min(...chosen.map((c) => dist(roadNodes[c].p, roadNodes[i].p))); if (d > far[0]) far = [d, i]; } chosen.push(far[1]); }
  for (let pass = 0; pass < 6; pass++) {
    const sum = chosen.map(() => [0, 0, 0]);
    for (const i of own) { let m = 0; chosen.forEach((c, j) => { if (dist(roadNodes[c].p, roadNodes[i].p) < dist(roadNodes[chosen[m]].p, roadNodes[i].p)) m = j; }); sum[m][0] += roadNodes[i].p[0]; sum[m][1] += roadNodes[i].p[1]; sum[m][2]++; }
    sum.forEach((s, j) => { if (s[2]) { const c = [s[0] / s[2], s[1] / s[2]]; chosen[j] = own.reduce((b, i) => (dist(roadNodes[i].p, c) < dist(roadNodes[b].p, c) ? i : b), own[0]); } });
  }
  for (const i of new Set(chosen)) zones.push([i, k, r2(w.people / chosen.length), r2(w.jobs / chosen.length)]);
});
// ---- Local names, from bus stops -------------------------------------------------------------------------
const busy = new Map(); for (const [a, , hours] of hops) busy.set(a, (busy.get(a) ?? 0) + hours.reduce((s, h) => s + h, 0));
const places = new Map(), suburban = stations.filter((s) => lines.some((l) => l.kind === "local" && l.stops.some((t) => t.hub === s.name)));
const outsideNames = OUTSIDE.map(([n]) => stations.find((s) => s.name === n));
for (const [label, lon, lat] of NAMES) places.set(label.toLowerCase(), [{ name: label, p: xz([lon, lat]), buses: 40 }]);
for (const [id, [label, lon, lat]] of stops) {
  const p = xz([lon, lat]); if (!inBox(p)) continue;
  for (const part of label.replace(/\(.*?\)/g, "").split(/\s+Or\s+|\s*\/\s*/i)) {
    const name = part.replace(/\s+/g, " ").trim().replace(/\bBest (?=(Colony|Nagar|Depot|Staff|Quarters|Bus|Workshop))/g, "BEST ").replace(/\b(Mhada|Bkc|Mtnl|Ongc|Iit|Lic|Bmc)\b/g, (m) => m.toUpperCase()).replace(/^DR /, "Dr ");
    if (name.length < 3 || /^\d+$/.test(name)) continue;
    const same = (places.get(name.toLowerCase()) ?? places.set(name.toLowerCase(), []).get(name.toLowerCase())), near = same.find((q) => dist(q.p, p) < 9);
    if (near) { near.buses += busy.get(id) ?? 0; continue; }
    same.push({ name, p, buses: busy.get(id) ?? 0 });
  }
}
const local = [...places.values()].flat().map((q) => {
  const w = wardAt(q.p), by = suburban.slice().sort((a, b) => dist([a.x, a.z], q.p) - dist([b.x, b.z], q.p)).slice(0, 2).map((s) => stations.indexOf(s));
  const out = outsideNames.reduce((b, s, i) => (dist([s.x, s.z], q.p) < dist([outsideNames[b].x, outsideNames[b].z], q.p) ? i : b), 0);
  return [q.name, Math.round(q.p[0] * 10) / 10, Math.round(q.p[1] * 10) / 10, w >= 0 ? w : wards.length + out, ...by, w >= 0 ? q.buses : Math.round(q.buses * 0.15)];
}).sort((a, b) => b[6] - a[6]);
fs.writeFileSync("public/places.json", JSON.stringify(local));
console.log("places:", local.length, (fs.statSync("public/places.json").size / 1024).toFixed(0), "KB");

const nearestNode = (name) => { const s = stations.find((t) => t.name === name); return roadNodes.reduce((b, n, i) => (dist(n.p, [s.x, s.z]) < dist(roadNodes[b].p, [s.x, s.z]) ? i : b), 0); };
for (const [name, people, jobs] of OUTSIDE) zones.push([nearestNode(name), -1, people, jobs, name]);
console.log("zones:", zones.length);

const city = {
  box: BOX, land: land.map((rs) => rs.map((r) => flat(simplifyRing(r, 0.12)))),
  wards: wards.map((w) => ({ id: w.id, name: w.name, people: w.people, jobs: w.jobs, rings: w.rings.filter((r) => area(r) > 3).map((r) => flat(simplifyRing(r, 0.25))) })),
  lines, stations, roadNodes: flat(roadNodes.map((n) => n.p)), roadWard: roadNodes.map((n) => wardAt(n.p)), roads, roadNames: names, zones,
  green: Object.entries(GREEN).map(([name, r]) => ({ name, ring: flat(r) })), lakes: Object.entries(LAKES).map(([name, r]) => ({ name, ring: flat(r) })), airport: flat(AIRPORT), runways: RUNWAYS.map(flat),
};
fs.writeFileSync("public/city.json", JSON.stringify(city));
console.log("city.json", (fs.statSync("public/city.json").size / 1024).toFixed(0), "KB, stations", stations.length);
