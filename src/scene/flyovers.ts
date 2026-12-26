import * as THREE from "three";
import type { Town } from "../game/town";
import { grainy } from "./grain";
import { build, type Part } from "./models";

const ASPHALT = "#7c7d81", STONE = "#b9b3a6", WALL = "#a8a295", RAIL = "#d8d3c6", LINE = "#f2f0e8";

/** The bridges that take roads over the railway, with their slopes, footpaths, railings and pillars. */
export function flyovers(town: Town): THREE.Group {
  // In pieces, so that only the bridges in view are drawn.
  const pieces = new Map<string, [number[], number[]]>(), n = town.city.roadNodes, { bridges } = town, c = new THREE.Color(); let spots: number[] = [], colours: number[] = [];
  const begin = (x: number, z: number) => { const k = `${Math.floor(x / 10)},${Math.floor(z / 10)}`; let p = pieces.get(k); if (!p) pieces.set(k, (p = [[], []])); [spots, colours] = p; };
  const plate = (a: number[], b: number[], d: number[], e: number[], colour: string) => { c.set(colour); for (const p of [a, b, d, a, d, e]) { spots.push(...p); colours.push(c.r, c.g, c.b); } };
  // Every plate has a front on both sides, so that one of them always faces the sun or turns away from it.
  const both = (a: number[], b: number[], d: number[], e: number[], colour: string) => { plate(a, b, d, e, colour); plate(e, d, b, a, colour); }, quad = both;
  for (const r of bridges.raised) {
    const [a, b, , lanes] = town.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, long = Math.hypot(dx, dz), ux = dx / long, uz = dz / long, w = town.half(r), out = w + 0.09, steps = Math.max(2, Math.ceil(long / 0.1));
    begin(ax, az); const at = (d: number, s: number, y: number) => [ax + ux * d - uz * s, y, az + uz * d + ux * s];
    for (let i = 0; i < steps; i++) {
      const d0 = (long * i) / steps, d1 = (long * (i + 1)) / steps, y0 = bridges.rise(r, d0), y1 = bridges.rise(r, d1); if (y0 < 0.001 && y1 < 0.001) continue; const q = (s0: number, s1: number, up: number, colour: string) => quad(at(d0, s0, y0 + up), at(d0, s1, y0 + up), at(d1, s1, y1 + up), at(d1, s0, y1 + up), colour);
      q(-w, w, 0.0028, ASPHALT); if (i % 3 !== 2 && lanes > 1) q(-0.003, 0.003, 0.0036, LINE);
      const mid = (y0 + y1) / 2, solid = mid < 0.17, x = at((d0 + d1) / 2, 0, 0);
      for (const s of [1, -1]) {
        const p = at((d0 + d1) / 2, s * (w + 0.045), 0); if (town.crossing(p[0], p[2], r, 0.02)) { q(s > 0 ? w : -out, s > 0 ? out : -w, 0.0024, ASPHALT); continue; }
        const side = (s0: number, lo: number, hi: number, colour: string, to0 = y0, to1 = y1) => both(at(d0, s * s0, to0 + lo), at(d1, s * s0, to1 + lo), at(d1, s * s0, y1 + hi), at(d0, s * s0, y0 + hi), colour);
        q(s > 0 ? w : -out, s > 0 ? out : -w, 0.0085, STONE); side(w, 0, 0.0085, i % 2 ? "#26282b" : "#e8e4da"); // the painted kerb
        side(out, 0.0085, 0.032, i % 6 ? RAIL : WALL); side(out + 0.008, 0, 0.032, RAIL); q(s > 0 ? out : -out - 0.008, s > 0 ? out + 0.008 : -out, 0.032, "#efeadd");
        if (solid && !town.under(p[0], p[2], 0.11)) side(out + 0.008, 0, 0, WALL, 0, 0); else side(out + 0.008, -0.026, 0, "#8f897c");
      }
      // Below: the slab, and earth where the slope is low.
      if (!solid || town.under(x[0], x[2], 0.2)) both(at(d0, -out - 0.008, y0 - 0.026), at(d0, out + 0.008, y0 - 0.026), at(d1, out + 0.008, y1 - 0.026), at(d1, -out - 0.008, y1 - 0.026), "#7d776b");
      quad(at(d0, -out, 0.0052), at(d0, out, 0.0052), at(d1, out, 0.0052), at(d1, -out, 0.0052), "#a59a86");
      // Under the high part a low wall keeps vehicles out. The tracks stay free.
      if (!solid) for (const s of [1, -1]) { const m = at((d0 + d1) / 2, s * out, 0), e = at((d0 + d1) / 2, s * (w + 0.045), 0); if (town.byRails(m[0], m[2], 0.24) || town.under(m[0], m[2], 0.11) || town.crossing(e[0], e[2], r, 0.02)) continue; const wall = (s0: number, colour: string) => both(at(d0, s * s0, 0), at(d1, s * s0, 0), at(d1, s * s0, 0.034), at(d0, s * s0, 0.034), colour); wall(out, i % 2 ? "#26282b" : "#f2c31b"); wall(out + 0.008, i % 2 ? "#26282b" : "#f2c31b"); quad(at(d0, s * out, 0.034), at(d1, s * out, 0.034), at(d1, s * (out + 0.008), 0.034), at(d0, s * (out + 0.008), 0.034), "#efeadd"); }
      if (!solid && i % 5 === 2 && !town.byRails(x[0], x[2], 0.24)) for (const s of w > 0.12 ? [0.6, -0.6] : [0]) { const h = mid - 0.026, k = 0.02; for (const [p, o] of [[[-k, -k], [k, -k]], [[k, -k], [k, k]], [[k, k], [-k, k]], [[-k, k], [-k, -k]]] as [number[], number[]][]) both(at((d0 + d1) / 2 + p[0], s * w + p[1], 0), at((d0 + d1) / 2 + o[0], s * w + o[1], 0), at((d0 + d1) / 2 + o[0], s * w + o[1], h), at((d0 + d1) / 2 + p[0], s * w + p[1], h), "#9a9486"); }
    }
  }
  // Round corners where raised roads meet.
  town.out.forEach((roads, i) => { const y = bridges.node(i); if (y < 0.001 || !roads.length) return; const w = Math.max(...roads.map(([, r]) => town.half(r))), x = n[i * 2], z = n[i * 2 + 1]; begin(x, z); for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, b = ((k + 1) / 14) * Math.PI * 2; c.set(ASPHALT); for (const p of [[x, y + 0.0027, z], [x + Math.cos(b) * w, y + 0.0027, z + Math.sin(b) * w], [x + Math.cos(a) * w, y + 0.0027, z + Math.sin(a) * w]]) { spots.push(...p); colours.push(c.r, c.g, c.b); } } });
  const all = new THREE.Group(), m = grainy(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide }));
  for (const [p, q] of pieces.values()) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; all.add(mesh); }
  return all;
}

/** A signal: a pole, an arm over the road, three lamps. The lamps are lit one by one. */
export const signalPole = () => build([{ size: [0.007, 0.2, 0.007], at: [0, 0.1, 0], colour: "#e8b51c", shape: "tube" }, { size: [0.005, 0.005, 0.09], at: [0, 0.196, -0.045], colour: "#5d6468" }, ...[[0, 0.13], [-0.085, 0.178]].flatMap(([z, y]): Part[] => [{ size: [0.012, 0.045, 0.016], at: [0.004, y, z], colour: "#17191c", shape: "soft" }, ...["#5a1512", "#5a4412", "#123f22"].map((k, i): Part => ({ size: [0.003, 0.01, 0.01], at: [0.0105, y + 0.014 - i * 0.014, z], colour: k, shape: "orb" }))])]);
export const lampAt = (light: number): [number, number][] => [[0, 0.13], [-0.085, 0.178]].map(([z, y]) => [y + 0.014 - (2 - light === 2 ? 0 : 2 - light === 1 ? 1 : 2) * 0.014, z]);
