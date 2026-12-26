import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Track } from "../game/slides";
import { build, type Part } from "./models";

const tint = (g: THREE.BufferGeometry, colour: (x: number, y: number, z: number, down: number) => THREE.Color) => { const p = g.getAttribute("position"), n = g.getAttribute("normal"), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = colour(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };

/** One dolphin, a little bent. x points forward. */
function dolphin() {
  const back = new THREE.Color("#4f7186"), side = new THREE.Color("#8fb0bf"), belly = new THREE.Color("#f3f7f6"), skin = (_x: number, _y: number, _z: number, up: number) => (up < -0.45 ? belly : up < 0.15 ? side : back);
  const outline: [number, number][] = [[-0.1, 0.001], [-0.09, 0.004], [-0.06, 0.0085], [-0.02, 0.0165], [0.015, 0.0195], [0.045, 0.0175], [0.062, 0.0135], [0.07, 0.0068], [0.082, 0.0048], [0.092, 0.0032], [0.095, 0.0002]];
  const body = new THREE.LatheGeometry(outline.map(([x, r]) => new THREE.Vector2(r, x)), 18).rotateZ(-Math.PI / 2), fin = (w: number, h: number, d: number) => new THREE.ConeGeometry(w, h, 8).scale(1, 1, d);
  const parts = [body, fin(0.013, 0.026, 0.22).rotateZ(0.55).translate(-0.012, 0.024, 0), ...[1, -1].map((s) => fin(0.009, 0.034, 0.25).rotateX(s * 2.1).rotateY(s * -0.6).translate(0.024, -0.011, s * 0.024)), ...[1, -1].map((s) => fin(0.012, 0.038, 0.24).rotateX(s * (Math.PI / 2)).scale(1, 0.24 / 0.24, 1).rotateY(s * 0.55).translate(-0.107, 0.001, s * 0.016).scale(1, 1, 1))].map((g) => { g.computeVertexNormals(); return tint(g, skin); });
  const eyes = [1, -1].map((s) => tint(new THREE.SphereGeometry(0.0016, 6, 5).translate(0.058, 0.004, s * 0.0132), () => new THREE.Color("#10181c"))), all = mergeGeometries([...parts, ...eyes])!, p = all.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getX(i) ** 2 * 2.6); all.computeVertexNormals(); return all;
}

/** Dolphins that jump out of the sea, alone and in pairs. */
export class Pod {
  readonly group = new THREE.Group(); private readonly all: { mesh: THREE.Mesh; foam: THREE.Mesh[]; v: number; u: number; way: number; off: number; every: number; high: number }[] = [];
  constructor(sea: number) {
    const shape = dolphin(), skin = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: "#9fb8c4" }), white = new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0.85 }), drop = new THREE.SphereGeometry(0.008, 6, 5);
    for (const [v, u, way, off, every, high, size] of [[-0.25, 1.15, 1, 0, 5.2, 0.17, 1.5], [-0.42, 1.27, 1, 0.22, 5.2, 0.16, 1.4], [0.75, 0.85, -1, 2.4, 6.1, 0.15, 1.35], [0.4, 1.7, 1, 3.4, 5.6, 0.2, 1.6], [-0.9, 1.6, 1, 4.6, 6.6, 0.18, 1.5], [1.2, 1.5, -1, 1.3, 7.1, 0.17, 1.45]]) {
      const mesh = new THREE.Mesh(shape, skin); mesh.scale.setScalar(size); mesh.castShadow = true; const foam = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(drop, white); this.group.add(m); return m; }); this.group.add(mesh); this.all.push({ mesh, foam, v, u: sea + u, way, off, every, high });
    }
  }
  /** With joy they all jump, again and again. */
  update(t: number, joy = false) {
    for (const d of this.all) {
      const k = ((t + (joy ? d.off * 0.25 : d.off)) % (joy ? 2.2 : d.every)) / 1.5, up = 4 * d.high * k * (1 - k), go = (k - 0.5) * 0.62; d.mesh.visible = k < 1.12; if (d.mesh.visible) { d.mesh.position.set(d.v + d.way * go, up - 0.012, d.u + Math.sin(d.off * 3) * go * 0.4); d.mesh.rotation.set(0, d.way > 0 ? 0 : Math.PI, 0); d.mesh.rotateZ(Math.atan2(4 * d.high * (1 - 2 * k), 0.62)); }
      d.foam.forEach((m, i) => { const leave = i < 6, s = leave ? k * 2.4 : (k - 0.96) * 2.4, on = s > 0 && s < 1; m.visible = on; if (!on) return; const a = i * 1.7, r = 0.02 + s * 0.07; m.position.set(d.v + d.way * (leave ? -0.31 : 0.31) + Math.cos(a) * r, 0.014 + Math.sin(s * Math.PI) * (0.045 + (i % 3) * 0.02), d.u + Math.sin(a) * r); m.scale.setScalar(1.3 - s); });
    }
  }
}

/** The line of a heart, w wide, standing on the ground. */
const heartAt = (a: number, w: number): [number, number] => { const s = w / 32; return [16 * Math.sin(a) ** 3 * s, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 17) * s]; };
/** A big red heart, and roses all around it. */
export function heart(w: number) {
  const out = new THREE.Group(), line = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => { const [x, y] = heartAt((i / 48) * Math.PI * 2, w); return new THREE.Vector3(x, y + 0.012, 0); }), true), frame = new THREE.Mesh(new THREE.TubeGeometry(line, 160, 0.02, 10, true), new THREE.MeshPhongMaterial({ color: "#d3122e", emissive: "#7a0014", emissiveIntensity: 0.55, shininess: 70, specular: "#ff8a9a" })); frame.castShadow = true; out.add(frame);
  const petals: Part[] = [{ size: [0.014, 0.014, 0.014], at: [0, 0.007, 0], colour: "#ffffff", shape: "orb" }, ...[0, 1, 2, 3, 4].map((i): Part => ({ size: [0.013, 0.013, 0.013], at: [Math.cos(i * 1.257) * 0.007, 0.003, Math.sin(i * 1.257) * 0.007], colour: "#e4d6d8", shape: "orb" }))], leaves = build([0, 1, 2].map((i): Part => ({ size: [0.018, 0.003, 0.008], at: [Math.cos(i * 2.1) * 0.013, 0, Math.sin(i * 2.1) * 0.013], colour: "#3f8f3a", turn: -i * 2.1 })), true);
  const plants = (n: number) => { const plain = new THREE.MeshLambertMaterial({ vertexColors: true }), roses = new THREE.InstancedMesh(build(petals, true), plain, n), green = new THREE.InstancedMesh(leaves, plain, n), group = new THREE.Group(); roses.castShadow = true; group.add(roses, green); return { group, put: (i: number, o: THREE.Object3D) => { o.updateMatrix(); roses.setMatrixAt(i, o.matrix); green.setMatrixAt(i, o.matrix); roses.setColorAt(i, reds[i % 5]); } }; };
  const n = 210, o = new THREE.Object3D(), reds = ["#e01235", "#c40a2b", "#f03a5a", "#ff6f91", "#b00020"].map((c) => new THREE.Color(c)); const roses = plants(n), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const p = line.getPointAt((i % 105) / 105 + (i >= 105 ? 0.0045 : 0)), t = line.getTangentAt((i % 105) / 105), ring = (i * 2.4) % 6.283; dir.set(-t.y * Math.cos(ring), t.x * Math.cos(ring), Math.sin(ring)); o.position.copy(p).addScaledVector(dir, 0.021); o.quaternion.setFromUnitVectors(up, dir); o.scale.setScalar(0.95 + (i % 4) * 0.16); roses.put(i, o); } out.add(roses.group); return { group: out, plants };
}

/** An open slide along a way, with water running down in it. */
export function chute(way: Track, colour: string, r = 0.05) {
  const n = Math.round(way.length / 0.03), m = 10, pos: number[] = [], uv: number[] = [], index: number[] = [], film: number[] = [], flow: number[] = [], strip: number[] = [], out = new THREE.Group();
  for (let i = 0; i <= n; i++) { const d = (way.length * i) / n, p = way.at(d), l = Math.hypot(p.dv, p.du) || 1, nv = -p.du / l, nu = p.dv / l; for (let k = 0; k <= m; k++) { const a = -1.75 + (3.5 * k) / m, off = Math.sin(a) * r, up = r - Math.cos(a) * r; pos.push(p.v + nv * off, p.y + up - 0.004, p.u + nu * off); uv.push(k / m, d); if (i < n && k < m) { const q = i * (m + 1) + k; index.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } for (const s of [-1, 1]) { film.push(p.v + nv * r * 0.72 * s, p.y + 0.0125, p.u + nu * r * 0.72 * s); flow.push((s + 1) / 2, d * 3); } if (i < n) strip.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); const pipe = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: colour, side: THREE.DoubleSide, shininess: 80, specular: "#666666", emissive: colour, emissiveIntensity: 0.12 })); pipe.castShadow = pipe.receiveShadow = true;
  const c = document.createElement("canvas"); c.width = 64; c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "rgba(120,215,245,.6)"; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + (i % 3) * 0.2})`; x.fillRect((i * 23) % 62, (i * 47) % 128, 2 + (i % 2), 14 + (i % 4) * 7); } const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const w = new THREE.BufferGeometry(); w.setAttribute("position", new THREE.Float32BufferAttribute(film, 3)); w.setAttribute("uv", new THREE.Float32BufferAttribute(flow, 2)); w.setIndex(strip); w.computeVertexNormals(); const water = new THREE.Mesh(w, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false })); water.renderOrder = 1; out.add(pipe, water); return { group: out, map };
}
/** Posts under a slide. */
export function posts(way: Track, colour: string): Part[] { const out: Part[] = []; for (let d = 0.12; d < way.length - 0.2; d += 0.34) { const p = way.at(d); if (p.y > 0.06) out.push({ size: [0.016, p.y - 0.012, 0.016], at: [p.v, (p.y - 0.012) / 2, p.u], colour, shape: "tube" }); } return out; }
