import * as THREE from "three";
import { MANDAP } from "../game/wedding";
import { build, type Part } from "./models";

const COLOURS = ["#ffd23a", "#ff3d6e", "#4fd0ff", "#7dff8a", "#ff8a2a", "#d58bff", "#fff4d6"].map((c) => new THREE.Color(c));
const SPARKS = 90, ROCKETS = 7;
/** Rockets that go up over the sea and burst, one after the other. */
export class Fireworks {
  readonly points: THREE.Points; private readonly spots: Float32Array; private readonly tints: Float32Array; private from = -1;
  constructor(private readonly sea: number) {
    const n = SPARKS * ROCKETS, g = new THREE.BufferGeometry(); this.spots = new Float32Array(n * 3); this.tints = new Float32Array(n * 3); g.setAttribute("position", new THREE.BufferAttribute(this.spots, 3)); g.setAttribute("color", new THREE.BufferAttribute(this.tints, 3));
    const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d")!, r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "rgba(255,255,255,.8)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 32, 32);
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.points.frustumCulled = false; this.points.visible = false;
  }
  update(t: number, on: boolean) {
    if (!on) { this.from = -1; this.points.visible = false; return; } if (this.from < 0) this.from = t; this.points.visible = true; const now = t - this.from;
    for (let r = 0; r < ROCKETS; r++) {
      const every = 2.6, k = now - r * 0.37, turn = Math.floor(k / every), s = k - turn * every, seed = turn * 7 + r, up = 0.65, v = Math.sin(seed * 5.3) * 0.75, top = 0.62 + (Math.sin(seed * 3.1) + 1) * 0.16, u = this.sea + 1.1 + Math.cos(seed * 2.7) * 0.4, tint = COLOURS[((seed % 7) + 7) % 7], second = COLOURS[(((seed * 3) % 7) + 7) % 7];
      for (let i = 0; i < SPARKS; i++) {
        const o = (r * SPARKS + i) * 3; let light = 0; if (k >= 0 && s < up) { const h = s / up, back = (i % 12) * 0.006; this.spots.set([v, Math.max(0, top * (1 - (1 - h) ** 2) - back), u], o); light = i < 12 ? 1 - i / 12 : 0; }
        else if (k >= 0) { const b = s - up, y = 1 - (2 * (i + 0.5)) / SPARKS, ring = Math.sqrt(1 - y * y), a = i * 2.39996, wide = (i % 3 ? 0.36 : 0.2) * (1 - Math.exp(-b * 3.2)); this.spots.set([v + Math.cos(a) * ring * wide, top + y * wide - b * b * 0.06, u + Math.sin(a) * ring * wide], o); light = Math.max(0, 1 - b / 1.7) * (b > 0.8 ? 0.55 + 0.45 * Math.sin(t * 40 + i * 9) : 1); }
        const c = i % 3 ? tint : second; this.tints.set([c.r * light, c.g * light, c.b * light], o);
      }
    }
    this.points.geometry.getAttribute("position").needsUpdate = true; this.points.geometry.getAttribute("color").needsUpdate = true;
  }
}

/** The wedding tent: four pillars with marigolds, a roof of red cloth, and the fire in the middle. */
export class Mandap {
  readonly group = new THREE.Group(); private readonly flames: THREE.Mesh[] = []; private readonly petals: THREE.InstancedMesh;
  constructor() {
    const h = MANDAP.half, out: Part[] = [{ size: [h * 2 + 0.06, 0.006, h * 2 + 0.06], at: [0, 0.003, 0], colour: "#b3122e" }, { size: [h * 2, 0.002, h * 2], at: [0, 0.007, 0], colour: "#e8b23a" }, { size: [h * 2 - 0.02, 0.002, h * 2 - 0.02], at: [0, 0.008, 0], colour: "#c41f3c" }], gold = "#e8b23a", marigold = ["#ff8a1a", "#ffc21a"];
    for (const x of [-h, h]) for (const z of [-h, h]) { out.push({ size: [0.016, 0.22, 0.016], at: [x, 0.11, z], colour: "#fff1d0", shape: "tube" }, { size: [0.03, 0.012, 0.03], at: [x, 0.012, z], colour: gold, shape: "tube" }, { size: [0.026, 0.02, 0.026], at: [x, 0.228, z], colour: gold, shape: "orb" }); for (let i = 0; i < 16; i++) out.push({ size: [0.012, 0.012, 0.012], at: [x + Math.cos(i * 0.9) * 0.012, 0.02 + i * 0.0125, z + Math.sin(i * 0.9) * 0.012], colour: marigold[i % 2], shape: "orb" }); }
    out.push({ size: [h * 2 + 0.05, 0.01, h * 2 + 0.05], at: [0, 0.222, 0], colour: "#c41f3c" }, { size: [h * 1.5, 0.05, h * 1.5], at: [0, 0.25, 0], colour: "#d62a4a", taper: [0.2, 0.2] }, { size: [0.024, 0.03, 0.024], at: [0, 0.285, 0], colour: gold, shape: "orb" });
    // Garlands from pillar to pillar.
    for (const s of [-1, 1]) for (let i = 0; i <= 26; i++) { const k = i / 26, y = 0.214 - Math.abs(Math.sin(k * Math.PI * 3)) * 0.03, a = -h + k * h * 2; out.push({ size: [0.011, 0.011, 0.011], at: [a, y, s * h], colour: marigold[i % 2], shape: "orb" }, { size: [0.011, 0.011, 0.011], at: [s * h, y, a], colour: marigold[(i + 1) % 2], shape: "orb" }); }
    out.push({ size: [0.05, 0.016, 0.05], at: [0, 0.016, 0], colour: "#8a4a2a" }, { size: [0.04, 0.003, 0.04], at: [0, 0.025, 0], colour: "#2a1a12" }, ...[0, 1, 2, 3].map((i): Part => ({ size: [0.036, 0.006, 0.007], at: [0, 0.028 + (i % 2) * 0.004, 0], colour: "#5a3a20", turn: i * 0.8 })), ...[[-0.105, 0.105], [0.105, 0.105]].flatMap(([x, z]): Part[] => [{ size: [0.022, 0.022, 0.022], at: [x, 0.02, z], colour: "#d08a3a", shape: "orb" }, { size: [0.012, 0.012, 0.012], at: [x, 0.036, z], colour: "#7a5232", shape: "orb" }]));
    // A carpet from the dance to the tent.
    const body = new THREE.Mesh(build(out), new THREE.MeshLambertMaterial({ vertexColors: true })); body.castShadow = body.receiveShadow = true; this.group.add(body);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.009 - i * 0.001, 0.04, 7).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ color: ["#ff7a1a", "#ffb02a", "#ffe27a", "#ff5a1a", "#ffd04a"][i], transparent: true, opacity: 0.9 })); m.position.set(Math.cos(i * 1.4) * 0.008 * (i ? 1 : 0), 0.026, Math.sin(i * 1.4) * 0.008 * (i ? 1 : 0)); this.flames.push(m); this.group.add(m); }
    const light = new THREE.PointLight("#ffab5a", 0.25, 1.4, 1.5); light.position.set(0, 0.1, 0); this.group.add(light); this.petals = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.0008, 0.004), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 140); this.petals.frustumCulled = false; for (let i = 0; i < 140; i++) this.petals.setColorAt(i, new THREE.Color(["#ff3d6e", "#ffb02a", "#ff7a9a", "#fff0c8"][i % 4])); this.group.add(this.petals); this.group.position.set(MANDAP.v, 0.004, MANDAP.u);
  }
  update(t: number) {
    this.flames.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 9 + i) * 0.15, 0.8 + Math.sin(t * 13 + i * 2) * 0.25, 1); m.rotation.z = Math.sin(t * 7 + i * 1.7) * 0.15; }); const o = new THREE.Object3D();
    for (let i = 0; i < 140; i++) { const k = (t * 0.09 + i * 0.137) % 1; o.position.set(((i * 0.6180339) % 1 - 0.5) * 0.28 + Math.sin(t + i) * 0.008, 0.205 - k * 0.195, ((i * 0.7548776) % 1 - 0.5) * 0.28 + Math.cos(t * 0.8 + i) * 0.008); o.rotation.set(t * 2 + i, i, t + i * 2); o.updateMatrix(); this.petals.setMatrixAt(i, o.matrix); } this.petals.instanceMatrix.needsUpdate = true;
  }
}

/** What is worn at the wedding, over the usual figure. The numbers are those of a person that is 1.2 high. */
export const LEHENGA: Part[] = [
  { size: [0.44, 0.52, 0.5], at: [0, 0.29, 0], colour: "#b80f2c", shape: "tube", taper: [0.45, 0.6] }, { size: [0.455, 0.035, 0.515], at: [0, 0.05, 0], colour: "#e8b23a", shape: "tube" }, { size: [0.42, 0.018, 0.48], at: [0, 0.12, 0], colour: "#e8b23a", shape: "tube" }, { size: [0.215, 0.4, 0.375], at: [0, 0.74, 0], colour: "#c4152f", shape: "soft", taper: [0.98, 1.06] }, { size: [0.222, 0.03, 0.36], at: [0, 0.56, 0], colour: "#e8b23a" },
  { size: [0.24, 0.24, 0.27], at: [-0.045, 1.13, 0], colour: "#d4213f", shape: "orb" }, { size: [0.05, 0.62, 0.3], at: [-0.135, 0.82, 0], colour: "#d4213f", shape: "soft" }, { size: [0.03, 0.035, 0.025], at: [0.105, 1.17, 0], colour: "#ffd86a", shape: "orb" }, { size: [0.03, 0.05, 0.15], at: [0.1, 0.91, 0], colour: "#ffd86a", shape: "soft" },
];
export const SHERWANI: Part[] = [
  { size: [0.22, 0.46, 0.39], at: [0, 0.73, 0], colour: "#f6ecd2", shape: "soft", taper: [0.98, 1.05] }, { size: [0.25, 0.26, 0.4], at: [0, 0.42, 0], colour: "#f6ecd2", shape: "soft", taper: [0.86, 0.92] }, { size: [0.01, 0.56, 0.03], at: [0.115, 0.66, 0], colour: "#d9a233" }, { size: [0.245, 0.5, 0.075], at: [0, 0.72, 0.12], colour: "#b3122e", shape: "soft" },
  { size: [0.25, 0.1, 0.245], at: [-0.01, 1.185, 0], colour: "#c4152f", shape: "soft" }, { size: [0.21, 0.07, 0.2], at: [-0.01, 1.235, 0], colour: "#d62a4a", shape: "soft" }, { size: [0.03, 0.05, 0.04], at: [0.115, 1.19, 0], colour: "#ffd86a", shape: "orb" }, { size: [0.018, 0.09, 0.026], at: [0.1, 1.265, 0], colour: "#fff6dc", shape: "soft" }, { size: [0.05, 0.4, 0.05], at: [-0.13, 1.03, 0.06], colour: "#c4152f", shape: "soft" },
];
