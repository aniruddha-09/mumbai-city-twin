import * as THREE from "three";
import { MARATHI } from "../data/station-names";
import type { Journey, Stand } from "../game/journey";
import { outOfRound, SIZES, type Box } from "../game/solid";
import { BRIDGE, PLATFORM, type Stop, type Town } from "../game/town";
import { build, MODELS, type Part } from "./models";

const SHIRTS = ["#e4572e", "#2e6fbb", "#f2b134", "#3a9d6e", "#ffffff", "#8e4a8b", "#e98aa0", "#34495e", "#5ab6c9", "#c7d36f"].map((c) => new THREE.Color(c));
const WHITE = new THREE.Color("#ffffff"), PAINT = ["#ffffff", "#f4f4f2", "#c9ced2", "#8c9499", "#34383d", "#a3262b", "#2c4f7c"].map((c) => new THREE.Color(c));
const AWNINGS = ["#d3222a", "#1b6fa8", "#e8a317", "#1f8a5b", "#8e3b8b", "#e2662d"].map((c) => new THREE.Color(c));
const SIGNS: [string, string, string][] = [["Vada Pav", "#ffd23c", "#a3131c"], ["मेडिकल Medical", "#ffffff", "#12805c"], ["Cutting Chai", "#6b3f1d", "#ffe9b8"], ["Kirana Store", "#1b4fa0", "#ffffff"], ["Mobile Repair", "#111418", "#ffc917"], ["Xerox", "#ffffff", "#1b4fa0"], ["Hair Salon", "#7a1f4a", "#ffffff"], ["पान शॉप", "#1f8a5b", "#ffffff"], ["Fresh Juice", "#f28c28", "#ffffff"], ["Tailor", "#ede4cf", "#5a2a16"], ["Sweets & Farsan", "#d3222a", "#ffe9b8"], ["Irani Cafe", "#24483e", "#f6e7c1"], ["Book Depot", "#2c4f7c", "#ffffff"], ["Dosa Corner", "#fff3d6", "#b0301c"], ["Footwear", "#34383d", "#ffffff"], ["Bakery", "#f7c9b6", "#5a2a16"]];
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
export const PERSON = 0.05; // 5 m tall: people and vehicles are three times life size, like on a model
export const TRAIN = 0.3, CAR = 0.1;
/** How far around the player the street is laid out. */
const REACH = 7;

/** Text painted on a board. */
export function board(lines: { text: string; size: number; font?: string }[], paper: string, ink: string, w = 512, h = 160, edge = ink) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = paper; g.fillRect(0, 0, w, h); g.strokeStyle = edge; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; const tall = lines.reduce((n, l) => n + l.size, 0) * 1.08; let y = (h - tall) / 2;
  for (const l of lines) { let size = l.size; do { g.font = `700 ${size}px Mukta, "Noto Sans Devanagari", sans-serif`; size -= 4; } while (g.measureText(l.text).width > w - 40 && size > 12); y += l.size * 0.54; g.fillText(l.text, w / 2, y + l.size * 0.06); y += l.size * 0.54; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A flat board that can be read from both sides. */
export function twoSided(map: THREE.Texture, w: number, h: number) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map }), plane = new THREE.PlaneGeometry(w, h); const a = new THREE.Mesh(plane, m), b = new THREE.Mesh(plane, m); a.position.z = 0.0012; b.position.z = -0.0012; b.rotation.y = Math.PI; g.add(a, b); return g; }

class Many {
  readonly mesh: THREE.InstancedMesh; private n = 0; private readonly o = new THREE.Object3D();
  constructor(g: THREE.BufferGeometry, max: number, m: THREE.Material = lit(), shadow = true) { this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = true; this.mesh.setColorAt(0, new THREE.Color("#fff")); this.mesh.count = 0; }
  clear() { this.n = 0; }
  add(x: number, y: number, z: number, turn: number, sx = 1, sy = sx, sz = sx, colour?: THREE.Color, lean = 0) { if (this.n >= this.mesh.instanceMatrix.count) return -1; const { o } = this; o.position.set(x, y, z); o.rotation.set(0, -turn, lean); o.scale.set(sx, sy, sz); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix); if (colour) this.mesh.setColorAt(this.n, colour); return this.n++; }
  done() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}
/** A vehicle driving around the block. from is the end of the road it came from. */
type Rider = Box & { road: number; from: number; at: number; pace: number; kind: 0 | 1 | 2 | 3; x: number; z: number; angle: number; speed: number };
type Walker = { ax: number; az: number; dx: number; dz: number; long: number; at: number; way: number; pace: number; shirt: number; angle: number };

const shop = () => build([
  { size: [0.13, 0.085, 0.07], at: [0, 0.0425, 0.035], colour: "#e9e0cd" }, { size: [0.105, 0.055, 0.004], at: [0, 0.029, -0.001], colour: "#3a3026" }, { size: [0.1, 0.022, 0.022], at: [0, 0.011, -0.01], colour: "#b98a55" },
  ...[-0.035, -0.012, 0.012, 0.035].map((x, i): Part => ({ size: [0.017, 0.011, 0.016], at: [x, 0.027, -0.01], colour: ["#e2662d", "#f2c02e", "#5c8a4b", "#d3222a"][i] })),
]);
const awning = () => { const g = new THREE.BoxGeometry(0.135, 0.005, 0.05); g.rotateX(-0.42); g.translate(0, 0.062, -0.022); return g; };
const lamp = () => build([{ size: [0.005, 0.19, 0.005], at: [0, 0.095, 0], colour: "#5d6468" }, { size: [0.004, 0.004, 0.06], at: [0, 0.19, -0.028], colour: "#5d6468" }, { size: [0.01, 0.004, 0.022], at: [0, 0.187, -0.055], colour: "#fff3c4" }]);
const tree = () => build([{ size: [0.013, 0.09, 0.013], at: [0, 0.045, 0], colour: "#6d4d34" }, { size: [0.12, 0.085, 0.12], at: [0, 0.13, 0], colour: "#5f8f45", shape: "ball" }, { size: [0.08, 0.06, 0.08], at: [0.03, 0.165, 0.02], colour: "#75a354", shape: "ball" }]);

function stationModel() {
  const parts: Part[] = [], { off, half, long, height } = PLATFORM, B = BRIDGE;
  for (const k of [1, -1]) {
    const z = off * k; parts.push({ size: [long * 2, height, half * 2], at: [0, height / 2, z], colour: "#c9c3b4" }, { size: [long * 2, 0.0012, 0.008], at: [0, height + 0.0006, z - k * (half - 0.012)], colour: "#f2c02e" }, { size: [1.7, 0.006, half * 2 + 0.03], at: [0, 0.205, z], colour: "#7fa3ae" }, { size: [1.7, 0.012, 0.004], at: [0, 0.199, z - k * (half + 0.013)], colour: "#2f5b69" });
    for (let x = -0.75; x <= 0.76; x += 0.3) parts.push({ size: [0.01, 0.18, 0.01], at: [x, 0.115, z + k * 0.074], colour: "#d8d2c2" }, { size: [0.01, 0.03, 0.01], at: [x, height + 0.015, z + k * 0.074], colour: "#a3262b" });
    for (const x of [-0.6, 0, 0.6]) parts.push({ size: [0.1, 0.005, 0.022], at: [x, height + 0.014, z + k * 0.055], colour: "#8a5a34" }, { size: [0.1, 0.02, 0.003], at: [x, height + 0.026, z + k * 0.066], colour: "#8a5a34" }, { size: [0.08, 0.012, 0.015], at: [x, height + 0.006, z + k * 0.055], colour: "#5b6167" });
    // Stairs of the footbridge.
    for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; parts.push({ size: [B.half * 2, 0.012, (B.foot - B.top) / 12 + 0.004], at: [B.along, B.height * t - 0.006, k * (B.foot - (B.foot - B.top) * t)], colour: i % 2 ? "#a9a498" : "#bdb8ab" }); }
    for (const x of [-1, 1]) parts.push({ size: [0.006, B.height + 0.045, 0.006], at: [B.along + x * B.half, (B.height + 0.045) / 2, k * B.top], colour: "#2f5b69" });
  }
  parts.push({ size: [B.half * 2, 0.012, B.top * 2], at: [B.along, B.height - 0.006, 0], colour: "#bdb8ab" });
  for (const x of [-1, 1]) parts.push({ size: [0.004, 0.004, B.top * 2], at: [B.along + x * B.half, B.height + 0.04, 0], colour: "#2f5b69" }, { size: [0.003, 0.022, B.top * 2], at: [B.along + x * B.half, B.height + 0.012, 0], colour: "#7fa3ae" });
  return build(parts);
}

/** The street around the player, laid out afresh as they move. Shops and passers-by are set dressing; traffic, trains and queues come from the simulation. */
export class Street {
  readonly group = new THREE.Group();
  private readonly paths = new Many(build([{ size: [1, 0.007, 0.078], at: [0, 0.0035, 0], colour: "#d6d0c3" }]), 2600, lit(), false);
  private readonly shops = new Many(shop(), 700); private readonly awnings = new Many(awning(), 700, new THREE.MeshLambertMaterial()); private readonly signs: THREE.InstancedMesh; private readonly cells: THREE.InstancedBufferAttribute;
  private readonly lamps = new Many(lamp(), 500); private readonly trees = new Many(tree(), 500); private readonly people: Many; private readonly waiting = new Many(MODELS.person(), 260);
  private readonly bed = new Many(build([{ size: [1.02, 0.017, 0.3], at: [0, 0.0085, 0], colour: "#94897b" }]), 500, lit(), false); private readonly sleepers = new Many(build([{ size: [0.016, 0.003, 0.085], at: [0, 0.0185, 0], colour: "#5e5247" }]), 1600, lit(), false); private readonly rails = new Many(build([{ size: [1.02, 0.004, 0.0035], at: [0, 0.0215, 0], colour: "#5b6167" }]), 1600, lit(), false);
  private readonly dots: Many; private readonly lanes = new Many(build([{ size: [1, 0.003, 0.17], at: [0, 0.0015, 0], colour: "#cfc7b6" }]), 60, lit(), false);
  private readonly stations = new Map<string, THREE.Group>(); private readonly standModels = new Map<Stand, THREE.Group>(); private readonly walkers: Walker[] = []; private readonly model = stationModel();
  private readonly riders: Rider[] = []; private readonly fleet = [new Many(MODELS.auto(), 60), new Many(MODELS.taxi(), 60), new Many(MODELS.car(), 60), new Many(MODELS.bus(), 20)]; private turnNo = 0;
  private readonly drops: THREE.LineSegments;
  private cx = 1e9; private cz = 1e9; private near: Stop[] = []; private readonly beacon: THREE.Mesh; private readonly gates = new THREE.Group();

  constructor(private readonly town: Town, private readonly game: Journey, small: boolean) {
    this.people = new Many(MODELS.person(), small ? 90 : 170);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "middle";
    SIGNS.forEach(([text, paper, ink], i) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 128; g.fillStyle = paper; g.fillRect(x, y, 256, 128); g.fillStyle = ink; let s = 60; do { g.font = `700 ${s}px Mukta, "Noto Sans Devanagari", sans-serif`; s -= 3; } while (g.measureText(text).width > 226 && s > 18); g.fillText(text, x + 128, y + 68); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const plane = new THREE.PlaneGeometry(0.125, 0.032); plane.rotateY(Math.PI); plane.translate(0, 0.095, -0.003); this.cells = new THREE.InstancedBufferAttribute(new Float32Array(700 * 2), 2); plane.setAttribute("aCell", this.cells);
    const m = new THREE.MeshBasicMaterial({ map }); m.onBeforeCompile = (s) => { s.vertexShader = `attribute vec2 aCell;\n${s.vertexShader}`.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = (vMapUv + aCell) * 0.25;"); };
    this.signs = new THREE.InstancedMesh(plane, m, 700); this.signs.frustumCulled = false; this.signs.count = 0;
    this.dots = new Many(new THREE.CircleGeometry(0.013, 12).rotateX(-Math.PI / 2), 60, new THREE.MeshBasicMaterial({ color: "#ffb800", polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), false);
    const rain = new Float32Array(600 * 6); for (let i = 0; i < 600; i++) { const x = (hash(i, 1) - 0.5) * 1.8, y = hash(i, 2) * 0.7, z = (hash(i, 3) - 0.5) * 1.8; rain.set([x, y, z, x + 0.002, y + 0.03, z], i * 6); }
    const wet = new THREE.LineBasicMaterial({ color: "#dcebf2", transparent: true, opacity: 0.5, depthWrite: false }); this.drops = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rain, 3)), wet); this.drops.frustumCulled = false; this.drops.visible = game.day === "rain"; this.group.add(this.drops);
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 20, 1, true).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ color: "#ffb800", transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    for (const x of [this.paths, this.lanes, this.shops, this.awnings, this.lamps, this.trees, this.people, this.waiting, this.bed, this.sleepers, this.rails, this.dots, ...this.fleet]) this.group.add(x.mesh);
    this.group.add(this.signs, this.beacon, this.gates); game.gates.forEach((p, i) => this.gate(p, p.name, i ? "#7a1f4a" : "#17708f"));
  }

  /** A named gate at home and at work. */
  private gate(p: { x: number; z: number }, name: string, colour: string) {
    const k = this.town.kerb(p.x, p.z), at = this.town.nearestRoad(k.x, k.z), out = Math.atan2(k.z - at.z, k.x - at.x), g = new THREE.Group(), post = build([{ size: [0.016, 0.13, 0.016], at: [-0.13, 0.065, 0], colour }, { size: [0.016, 0.13, 0.016], at: [0.13, 0.065, 0], colour }, { size: [0.29, 0.012, 0.022], at: [0, 0.172, 0], colour }]);
    const sign = twoSided(board([{ text: name, size: 74 }], "#fffefa", "#17181a", 640, 110, colour), 0.27, 0.046); sign.position.y = 0.142; g.add(new THREE.Mesh(post, lit()), sign); const open = [...this.town.grounds.values()].find((o) => Math.hypot(o.gate.x - p.x, o.gate.z - p.z) < 0.02); // on open ground the board stands at the back
    if (open && (open.r > 1 || open.own)) { g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); return; } // the college has its own gate
    if (open) { g.position.set(open.x + Math.cos(open.out) * (open.r - 0.12), 0, open.z + Math.sin(open.out) * (open.r - 0.12)); g.rotation.y = -open.out - Math.PI / 2; this.gates.add(g); return; }
    g.position.set(k.x + Math.cos(out) * 0.17, 0, k.z + Math.sin(out) * 0.17); g.rotation.y = -out - Math.PI / 2; this.gates.add(g);
  }

  private station(s: Stop) {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = -s.angle; const body = new THREE.Mesh(this.model, lit()); body.castShadow = body.receiveShadow = true; g.add(body);
    const name = board([{ text: MARATHI[s.hub] ?? s.hub, size: 66 }, { text: s.hub, size: 58 }], "#ffc917", "#17181a"), lines = [...new Set(this.town.stops.filter((x) => Math.hypot(x.x - s.x, x.z - s.z) < 0.15).map((x) => x.line))];
    for (const k of [1, -1]) {
      for (const x of [-1.02, 0.35, 1.02]) { const b = twoSided(name, 0.2, 0.062); b.position.set(x, 0.1, -PLATFORM.off * k - k * 0.07); g.add(b); const legs = new THREE.Mesh(build([{ size: [0.006, 0.08, 0.004], at: [-0.08, 0.04, 0], colour: "#17181a" }, { size: [0.006, 0.08, 0.004], at: [0.08, 0.04, 0], colour: "#17181a" }]), lit()); legs.position.set(x, 0, -PLATFORM.off * k - k * 0.07); g.add(legs); }
      const ends = [...new Set(lines.map((l) => this.game.destination(l, k > 0 ? 0 : 1)))], hang = board([{ text: `Platform ${k > 0 ? 1 : 2}`, size: 46 }, { text: `to ${ends.join(", ")}`, size: 54 }], "#10222b", "#ffd23c", 640, 140, "#10222b");
      for (const x of [-0.45, 0.62]) { const b = twoSided(hang, 0.115, 0.026); b.position.set(x, 0.186, -PLATFORM.off * k); b.rotation.y = Math.PI / 2; g.add(b); }
    }
    return g;
  }

  private standModel(s: Stand) {
    const g = new THREE.Group(), road = this.town.nearestRoad(s.x, s.z), into = Math.atan2(road.z - s.z, road.x - s.x); g.position.set(s.x, 0, s.z); g.rotation.y = -into + Math.PI / 2; // -z looks away from the road
    const add = (geo: THREE.BufferGeometry, x: number, z: number, size = 1, turn = 0) => { const m = new THREE.Mesh(geo, lit()); m.castShadow = true; m.position.set(x, 0, z); m.scale.setScalar(size); m.rotation.y = turn; g.add(m); };
    const post = (text: string, sub: string, paper: string, ink: string, x: number, z: number) => { add(build([{ size: [0.006, 0.12, 0.006], at: [0, 0.06, 0], colour: "#34383d" }]), x, z); const b = twoSided(board([{ text, size: 84 }, ...(sub ? [{ text: sub, size: 40 }] : [])], paper, ink, 360, 150), 0.085, 0.036); b.position.set(x, 0.125, z); g.add(b); };
    if (s.kind === "auto") { const taxi = s.z > 66, model = taxi ? MODELS.taxi() : MODELS.auto(); for (const x of [-0.12, 0.02, 0.16]) add(model, x, 0.085, taxi ? CAR : CAR * 0.8); post(taxi ? "TAXI" : "AUTO", "stand", "#17181a", "#ffc917", -0.02, -0.05); }
    else if (s.kind === "bus") { add(build([{ size: [0.2, 0.006, 0.07], at: [0, 0.11, 0], colour: "#d3222a" }, { size: [0.18, 0.07, 0.004], at: [0, 0.055, -0.032], colour: "#c9dbe0" }, { size: [0.006, 0.11, 0.006], at: [-0.09, 0.055, 0.03], colour: "#5b6167" }, { size: [0.006, 0.11, 0.006], at: [0.09, 0.055, 0.03], colour: "#5b6167" }, { size: [0.13, 0.005, 0.02], at: [0, 0.018, -0.018], colour: "#8a5a34" }]), 0, -0.045); post("BEST", "bus stop", "#d3222a", "#ffffff", 0.13, -0.03); }
    else { add(build([{ size: [0.09, 0.03, 0.045], at: [0, 0.03, 0], colour: "#d3222a" }, { size: [0.095, 0.004, 0.05], at: [0, 0.047, 0], colour: "#e9e4da" }, { size: [0.004, 0.08, 0.004], at: [0, 0.085, 0], colour: "#5b6167" }, { size: [0.15, 0.03, 0.15], at: [0, 0.13, 0], colour: "#f2b134", taper: [0.15, 0.15] }, { size: [0.03, 0.014, 0.022], at: [-0.02, 0.055, 0], colour: "#c98a3a", shape: "ball" }, { size: [0.03, 0.014, 0.022], at: [0.02, 0.055, 0.006], colour: "#c98a3a", shape: "ball" }]), 0, -0.05); add(MODELS.person(), 0, -0.09, PERSON * 0.95, Math.PI / 2); post("Vada Pav", "₹20", "#ffd23c", "#a3131c", 0.085, -0.05); }
    return g;
  }

  /** Lays out everything within reach. */
  private layout(x: number, z: number) {
    this.cx = x; this.cz = z; const { town } = this, n = town.city.roadNodes; for (const m of [this.paths, this.lanes, this.shops, this.awnings, this.lamps, this.trees, this.bed, this.sleepers, this.rails]) m.clear(); this.walkers.length = 0; const things = this.game.things = [] as Journey["things"];
    const boxes: Box[] = this.game.solids = [];
    const free = (px: number, pz: number) => !town.onRoad(px, pz) && !town.onLane(px, pz, 0.05), stands = this.game.stands.filter((s) => Math.hypot(s.x - x, s.z - z) < REACH + 2), sides: Omit<Walker, "at" | "way" | "pace" | "shirt">[] = [], o = new THREE.Object3D(); let signs = 0;
    for (const r of town.roadsNear(x, z, REACH)) {
      const [a, b] = town.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, long = Math.hypot(dx, dz); if (long < 0.3) continue; const ux = dx / long, uz = dz / long, turn = Math.atan2(uz, ux), w = town.half(r);
      for (const s of [1, -1]) {
        const at = (d: number, off: number): [number, number] => [ax + ux * d - uz * (w + off) * s, az + uz * d + ux * (w + off) * s]; const pieces = Math.max(1, Math.ceil(long / 0.3)), piece = long / pieces;
        for (let i = 0; i < pieces; i++) { const [px, pz] = at((i + 0.5) * piece, 0.045); if (Math.hypot(px - x, pz - z) < REACH + 0.5 && !town.crossing(px, pz, r, 0.03)) this.paths.add(px, 0, pz, turn, piece + 0.004, 1, 1); }
        const [wx, wz] = at(0.12, 0.045); sides.push({ ax: wx, az: wz, dx: ux, dz: uz, long: long - 0.24, angle: turn });
        for (let d = 0.22, i = 0; d < long - 0.2; d += 0.15, i++) {
          const [px, pz] = at(d, 0.105); if (Math.hypot(px - x, pz - z) > REACH) continue; const h = hash(r * 2 + (s > 0 ? 1 : 0), i);
          if (stands.some((t) => Math.hypot(t.x - px, t.z - pz) < 0.24) || Math.hypot(this.game.work.x - px, this.game.work.z - pz) < 0.3 || Math.hypot(this.game.home.x - px, this.game.home.z - pz) < 0.3) continue;
          if (h < 0.42) { if (!free(px, pz)) continue; const face = turn + (s > 0 ? 0 : Math.PI); this.shops.add(px, 0, pz, face); this.awnings.add(px, 0, pz, face, 1, 1, 1, AWNINGS[Math.floor(h * 997) % AWNINGS.length]); o.position.set(px, 0, pz); o.rotation.set(0, -face, 0); o.updateMatrix(); if (signs < 700) { this.signs.setMatrixAt(signs, o.matrix); const c = Math.floor(h * 7919) % 16; this.cells.setXY(signs++, c % 4, 3 - Math.floor(c / 4)); } things.push({ x: px - uz * 0.03 * s, z: pz + ux * 0.03 * s, r: 0.062 }); }
          else if (h > 0.86) { if (free(px, pz)) { this.trees.add(px, 0, pz, h * 40, 0.8 + h * 0.4); things.push({ x: px, z: pz, r: 0.022 }); } }
          if (i % 5 === 2) { const [lx, lz] = at(d, 0.01), gate = town.grounds.get("goregaon")?.gate; if (!gate || Math.hypot(gate.x - lx, gate.z - lz) > 0.42) this.lamps.add(lx, 0, lz, turn + (s > 0 ? 0 : Math.PI)); }
        }
      }
    }
    for (const t of stands) {
      const road = town.nearestRoad(t.x, t.z), into = Math.atan2(road.z - t.z, road.x - t.x), put = (x: number, z: number, long: number, wide: number) => boxes.push({ x: t.x + Math.sin(into) * x + Math.cos(into) * z, z: t.z - Math.cos(into) * x + Math.sin(into) * z, long, wide, angle: into + Math.PI / 2 }); // the same places as in standModel
      if (t.kind === "auto") for (const x of [-0.12, 0.02, 0.16]) put(x, 0.085, ...SIZES[t.z > 66 ? 1 : 0]); else if (t.kind === "bus") put(0, -0.06, 0.1, 0.012); else { put(0, -0.05, 0.047, 0.024); put(0, -0.09, 0.012, 0.012); }
    }
    for (const l of town.lanes) { const mx = (l.x0 + l.x1) / 2, mz = (l.z0 + l.z1) / 2, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0); if (Math.hypot(mx - x, mz - z) < REACH + long / 2) this.lanes.add(mx, 0, mz, Math.atan2(l.z1 - l.z0, l.x1 - l.x0), long); }
    this.signs.count = signs; this.signs.instanceMatrix.needsUpdate = true; this.cells.needsUpdate = true;
    // Rails and sleepers. Lines that share a track are laid once.
    const p = [0, 0, 0], laid: [number, number][] = [];
    town.tracks.forEach((t) => { if (!t) return; for (let d = 0.15; d < t.length; d += 0.3) { t.point(d, p); if (Math.abs(p[0] - x) > REACH + 3 || Math.abs(p[1] - z) > REACH + 3 || laid.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 0.14)) continue; laid.push([p[0], p[1]]); const c = Math.cos(p[2]), k = Math.sin(p[2]); this.bed.add(p[0], 0, p[1], p[2], 0.3, 1, 1); for (const side of [0.06, -0.06]) { const sx = p[0] + k * side, sz = p[1] - c * side; for (const g of [0.021, -0.021]) this.rails.add(sx + k * g, 0, sz - c * g, p[2], 0.3, 1, 1); for (const e of [-0.1, 0, 0.1]) this.sleepers.add(sx + c * e, 0, sz + k * e, p[2]); } } });
    for (const m of [this.paths, this.lanes, this.shops, this.awnings, this.lamps, this.trees, this.bed, this.sleepers, this.rails]) m.done();
    if (sides.length) for (let i = 0; i < this.people.mesh.instanceMatrix.count; i++) { const close = sides.filter((q) => { const t = Math.max(0, Math.min(q.long, (x - q.ax) * q.dx + (z - q.az) * q.dz)); return Math.hypot(q.ax + q.dx * t - x, q.az + q.dz * t - z) < 4; }), q = (close.length ? close : sides)[Math.floor(hash(i, x) * (close.length || sides.length))], mid = (x - q.ax) * q.dx + (z - q.az) * q.dz; this.walkers.push({ ...q, at: Math.max(0, Math.min(q.long, mid + (hash(i, z) - 0.5) * 7)), way: i % 2 ? 1 : -1, pace: 0.07 + hash(i, 3) * 0.07, shirt: i % SHIRTS.length }); }
    // Stations and stands come and go with the distance.
    const spots = new Map<string, Stop>(); for (const s of town.stops) if (Math.hypot(s.x - x, s.z - z) < 14 && ![...spots.values()].some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.15)) spots.set(`${s.line}/${s.index}`, s); this.near = [...spots.values()];
    for (const [k, g] of this.stations) if (!spots.has(k)) { this.drop(g); this.stations.delete(k); }
    for (const [k, s] of spots) if (!this.stations.has(k)) { const g = this.station(s); this.stations.set(k, g); this.group.add(g); }
    for (const [s, g] of this.standModels) if (!stands.includes(s)) { this.drop(g); this.standModels.delete(s); }
    for (const s of stands) if (!this.standModels.has(s)) { const g = this.standModel(s); this.standModels.set(s, g); this.group.add(g); }
  }
  /** Traffic. It keeps left, slows down where the simulation has a jam, and brakes for people. */
  private traffic(dt: number, flow: Float32Array | null, blocks: { x: number; z: number }[]) {
    const { town, game } = this, n = town.city.roadNodes, want = this.people.mesh.instanceMatrix.count > 100 ? 46 : 28; for (const f of this.fleet) f.clear(); const cabs: { x: number; z: number }[] = [];
    if (this.riders.length < want) { const roads = town.roadsNear(game.x, game.z, 5).filter((r) => { const [a] = town.city.roads[r]; return Math.hypot(n[a * 2] - game.x, n[a * 2 + 1] - game.z) < 9; }); if (roads.length) { const k = this.turnNo++, road = roads[Math.floor(hash(k, 1) * roads.length)], [a, b] = town.city.roads[road], long = Math.hypot(n[a * 2] - n[b * 2], n[a * 2 + 1] - n[b * 2 + 1]), h = hash(k, 2); this.riders.push({ road, from: hash(k, 3) < 0.5 ? a : b, at: hash(k, 4) * long, pace: 0.5 + hash(k, 5) * 0.4, kind: h < 0.42 ? 0 : h < 0.86 ? 2 : 3, x: 0, z: 0, angle: NaN, speed: 0, long: SIZES[h < 0.42 ? 0 : h < 0.86 ? 2 : 3][0], wide: SIZES[h < 0.42 ? 0 : h < 0.86 ? 2 : 3][1] }); } }
    for (let i = this.riders.length - 1; i >= 0; i--) {
      const v = this.riders[i], [a, b] = town.city.roads[v.road], to = v.from === a ? b : a, ax = n[v.from * 2], az = n[v.from * 2 + 1], dx = n[to * 2] - ax, dz = n[to * 2 + 1] - az, long = Math.hypot(dx, dz) || 1, ux = dx / long, uz = dz / long, lane = 0.035 + (i % town.city.roads[v.road][3]) * 0.05;
      const x = ax + ux * v.at + uz * lane, z = az + uz * v.at - ux * lane, ahead = (p: { x: number; z: number }, far: number, wide: number) => { const ex = p.x - x, ez = p.z - z, f = ex * ux + ez * uz; return f > 0 && f < far && Math.abs(ex * uz - ez * ux) < wide; };
      const stop = (game.mode !== "train" && ahead(game, 0.2, 0.045)) || blocks.some((p) => ahead(p, 0.75, 0.3)) || this.riders.some((o) => o !== v && Math.abs(o.x - x) < 0.3 && Math.abs(o.z - z) < 0.3 && ahead(o, v.kind === 3 ? 0.24 : 0.16, 0.03) && Math.cos(o.angle - Math.atan2(uz, ux)) > 0.3);
      const goal = stop ? 0 : v.pace * Math.max(0.2, Math.min(1, flow ? Math.abs(flow[v.road]) : 1)); v.speed += (goal - v.speed) * Math.min(1, dt * (stop ? 9 : 2)); v.at += v.speed * dt;
      const face = Math.atan2(uz, ux); v.angle = Number.isNaN(v.angle) ? face : v.angle + Math.atan2(Math.sin(face - v.angle), Math.cos(face - v.angle)) * Math.min(1, dt * 7); const slide = Math.min(1, dt * 9); if (v.x === 0) { v.x = x; v.z = z; } else { v.x += (x - v.x) * slide; v.z += (z - v.z) * slide; }
      if (v.at >= long) { const ways = town.out[to].filter(([, r]) => r !== v.road), next = ways.length ? ways[Math.floor(hash(this.turnNo++, 6) * ways.length)][1] : v.road; v.road = next; v.from = to; v.at = 0; }
      if (Math.hypot(v.x - game.x, v.z - game.z) > 9 || (game.closed && Math.hypot(v.x - game.closed.x, v.z - game.closed.z) < game.closed.r)) { this.riders.splice(i, 1); continue; }
      const kind = v.kind === 0 && v.z > 66 ? 1 : v.kind; if (kind < 2) cabs.push(v); this.fleet[kind].add(v.x, 0.002, v.z, v.angle, CAR * [0.8, 1, 1, 1.25][kind], undefined, undefined, kind === 2 ? PAINT[i % PAINT.length] : WHITE);
    }
    for (const f of this.fleet) f.done(); game.cabs = cabs; game.vehicles = this.riders;
  }
  private drop(g: THREE.Object3D) { this.group.remove(g); g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.geometry !== this.model) m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); }); }

  update(dt: number, t: number, queues: number[], flow: Float32Array | null, blocks: { x: number; z: number }[]) {
    const { game } = this, fast = game.mode === "train"; if (Math.hypot(game.x - this.cx, game.z - this.cz) > (fast ? 4 : 2.2)) this.layout(game.x, game.z);
    if (this.drops.visible) { const p = this.drops.geometry.getAttribute("position") as THREE.BufferAttribute, a = p.array as Float32Array; for (let i = 0; i < 600; i++) { let y = a[i * 6 + 1] - dt * 1.5; if (y < 0) y += 0.7; a[i * 6 + 1] = y; a[i * 6 + 4] = y + 0.03; } p.needsUpdate = true; this.drops.position.set(game.x, 0, game.z); }
    const shut = game.closed; this.traffic(dt, flow, shut ? [...blocks, shut] : blocks); this.people.clear();
    for (const [i, w] of this.walkers.entries()) {
      w.at += w.way * w.pace * dt; if (w.at < 0 || w.at > w.long) { w.way *= -1; w.at = Math.max(0, Math.min(w.long, w.at)); }
      const side = (hash(i, 9) - 0.5) * 0.05, x = w.ax + w.dx * w.at - w.dz * side, z = w.az + w.dz * w.at + w.dx * side, step = t * w.pace * 90 + i, p = { x, z }; if (game.mode === "walk") outOfRound(p, game, 0.04); /* steps aside */ if (shut && Math.hypot(x - shut.x, z - shut.z) < shut.r) continue;
      this.people.add(p.x, 0.007 + Math.abs(Math.sin(step)) * 0.0016, p.z, w.way > 0 ? w.angle : w.angle + Math.PI, PERSON * (0.9 + hash(i, 5) * 0.18), undefined, undefined, SHIRTS[w.shirt], Math.sin(step) * 0.05);
    }
    this.people.done(); this.waiting.clear();
    for (const s of this.near) {
      const all = this.town.city.stations.findIndex((x) => x.name === s.hub), here = Math.min(90, 14 + (queues[all] ?? 0));
      for (let i = 0; i < here; i++) { const side = i % 2, a = (hash(i, all) - 0.5) * 2.2, off = PLATFORM.off - 0.045 + hash(i, all + 7) * 0.08, p = this.town.spot(s, a, off * (side ? -1 : 1)); outOfRound(p, game, 0.038); this.waiting.add(p.x, PLATFORM.height, p.z, s.angle + (side ? -1 : 1) * Math.PI / 2 + (hash(i, 4) - 0.5), PERSON * (0.92 + hash(i, 6) * 0.14), undefined, undefined, SHIRTS[(i * 3) % SHIRTS.length]); }
    }
    this.waiting.done();
    // Yellow dots lead the way.
    this.dots.clear(); if (game.mode === "walk" || game.mode === "scooty") { const p = game.path; let left = 0.1, i = 0, x = game.x, z = game.z; while (i < p.length - 2) { const ex = p[i + 2], ez = p[i + 3], l = Math.hypot(ex - x, ez - z); if (l < left) { left -= l; x = ex; z = ez; i += 2; continue; } x += ((ex - x) / l) * left; z += ((ez - z) / l) * left; left = 0.1; if (Math.hypot(x - game.x, z - game.z) > 4.5 || this.dots.add(x, 0.009 + (game.indoors ? game.height : 0), z, 0) < 0) break; } } this.dots.done();
    const goal = game.target(); this.beacon.position.set(goal.x, game.indoors ? game.height : 0, goal.z); this.beacon.visible = !fast && game.mode !== "over" && game.mode !== "act" && !game.quietGoal && !(game.scooters.length && game.far() < 0.45 && game.mode === "walk"); (this.beacon.material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(t * 3) * 0.1; const s = Math.max(1, Math.min(6, game.far() * 0.5)); this.beacon.scale.set(s, 1, s);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
