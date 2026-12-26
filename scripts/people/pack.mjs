// Second half of make.py: three versions of everybody, from close by to far away, in one small file.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const F = process.argv[2], { MeshoptSimplifier: M } = createRequire(`${F}/`)("meshoptimizer"); await M.ready;
// Triangles for: skin, legs, clothes, shoes, eyes, brows, hair.
const BUDGET = [[1700, 220, 1500, 260, 110, 60, 900], [420, 80, 520, 84, 24, 16, 300], [110, 32, 170, 28, 0, 0, 80]];
const info = JSON.parse(readFileSync(`${F}/names.json`, "utf8")), chunks = [], models = {}; let at = 0;
const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), from = at, pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); at += b.length + pad; return from; };
for (const name of info.names) {
  const raw = readFileSync(`${F}/raw-${name}.bin`), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), [n, m] = new Uint32Array(buf, 0, 2); let o = 8; const take = (k) => { const a = new Float32Array(buf, o, n * k); o += n * k * 4; return a; };
  const pos = take(3), uv = take(2), dress = take(1), bone = take(4), weight = take(4), lum = take(3), part = take(1), tri = new Uint32Array(buf, o, m * 3);
  // Smooth normals: vertices at the same place on the same thing share one.
  const nor = new Float32Array(n * 3), same = new Map(), id = Int32Array.from({ length: n }, (_, i) => { const k = `${Math.round(pos[i * 3] * 2e4)},${Math.round(pos[i * 3 + 1] * 2e4)},${Math.round(pos[i * 3 + 2] * 2e4)},${part[i]}`; if (!same.has(k)) same.set(k, i); return same.get(k); });
  for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]].map((v) => v * 3), u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const w of [a, b, c]) for (let k = 0; k < 3; k++) nor[id[w / 3] * 3 + k] += x[k]; }
  for (let i = 0; i < n; i++) { const a = id[i] * 3, l = Math.hypot(nor[a], nor[a + 1], nor[a + 2]) || 1; if (id[i] === i) for (let k = 0; k < 3; k++) nor[a + k] /= l; } for (let i = 0; i < n; i++) if (id[i] !== i) for (let k = 0; k < 3; k++) nor[i * 3 + k] = nor[id[i] * 3 + k];
  // Hair is lit as one round thing, not card by card.
  for (let i = 0; i < n; i++) if (part[i] === 6) { const d = [pos[i * 3] - 0.03, Math.max(-0.02, pos[i * 3 + 1] - 1.1), pos[i * 3 + 2]], l = Math.hypot(...d) || 1; let s = 0; for (let k = 0; k < 3; k++) s += nor[i * 3 + k] * d[k]; const f = s < 0 ? -1 : 1, e = d.map((q, k) => (q / l) * 0.75 + nor[i * 3 + k] * f * 0.25), r = Math.hypot(...e); for (let k = 0; k < 3; k++) nor[i * 3 + k] = e[k] / r; }
  const extra = new Float32Array(n * 8); for (let i = 0; i < n; i++) { extra.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2] * 8, uv[i * 2 + 1] * 8, dress[i], weight[i * 4] * (bone[i * 4] ? 1 : 0), lum[i * 3]], i * 8); }
  models[name] = BUDGET.map((budget, lod) => {
    const kept = []; for (let p = 0; p < 7; p++) { const t = []; for (let i = 0; i < tri.length; i += 3) if (part[tri[i]] === p) t.push(tri[i], tri[i + 1], tri[i + 2]); if (!t.length || !budget[p]) continue; const want = Math.min(t.length, budget[p] * 3), k = lod === 2 ? 0.15 : 1; let [r] = M.simplifyWithAttributes(new Uint32Array(t), pos, 3, extra, 8, [0.35, 0.35, 0.35, 0.5, 0.5, 1, 0.3, 0.1].map((w) => w * k), null, want, 1, []); if (r.length > want * 1.25) [r] = M.simplifySloppy(p === 6 || !r.length ? new Uint32Array(t) : r, pos, 3, null, want, 1); kept.push(...r); }
    const map = new Map(), index = Uint16Array.from(kept, (v) => { if (!map.has(v)) map.set(v, map.size); return map.get(v); }), k = map.size, P = new Int16Array(k * 4), N = new Int8Array(k * 4), U = new Uint16Array(k * 2), B = new Uint8Array(k * 4), W = new Uint8Array(k * 4), C = new Uint8Array(k * 4);
    for (const [v, i] of map) { for (let a = 0; a < 3; a++) { P[i * 4 + a] = Math.round((pos[v * 3 + a] / 1.5) * 32767); N[i * 4 + a] = Math.round(nor[v * 3 + a] * 127); C[i * 4 + 1 + a] = Math.round(Math.min(1, lum[v * 3 + a]) * 255); } C[i * 4] = dress[v]; U[i * 2] = Math.round(uv[v * 2] * 65535); U[i * 2 + 1] = Math.round(uv[v * 2 + 1] * 65535); let left = 255; for (let a = 3; a >= 0; a--) { B[i * 4 + a] = bone[v * 4 + a]; W[i * 4 + a] = a ? Math.round(weight[v * 4 + a] * 255) : left; left -= W[i * 4 + a]; } }
    console.log(name, lod, k, "vertices", index.length / 3, "triangles"); return { n: k, i: index.length, at: [P, N, U, B, W, C, index].map(put) };
  });
}
const { names, ...joints } = info; let head = Buffer.from(JSON.stringify({ joints, models })); void names; head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]); const size = Buffer.alloc(4); size.writeUInt32LE(head.length); writeFileSync("public/people.bin", Buffer.concat([size, head, ...chunks]));
