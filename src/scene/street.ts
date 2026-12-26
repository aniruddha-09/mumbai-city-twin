import * as THREE from "three";
import { dressed, seated, standing } from "./people";
import { MARATHI } from "../data/station-names";
import type { Journey, Stand } from "../game/journey";
import { outOfRound, SIZES, type Box } from "../game/solid";
import { Traffic } from "../game/traffic";
import { Walkers } from "../game/walkers";
import { BRIDGE, PLATFORM, toLine, type Stop, type Town } from "../game/town";
import { Track } from "../sim/city";
import { grainy } from "./grain";
import { flyovers, lampAt, signalPole } from "./flyovers";
import { POSTERS } from "../data/memes";
import { drawMeme, drawPicture, ownPictures } from "./meme-art";
import { build, type Part } from "./models";
import { Fleet, Folk, NIGHT, paint, REAL } from "./real";
import { idle, reachOf, SEEN, settle, shadowOf } from "./seen";

const SHIRTS = ["#e4572e", "#2e6fbb", "#f2b134", "#3a9d6e", "#ffffff", "#8e4a8b", "#e98aa0", "#34495e", "#5ab6c9", "#c7d36f"].map((c) => new THREE.Color(c));
const WHITE = new THREE.Color("#ffffff"), PAINT = ["#ffffff", "#f4f4f2", "#c9ced2", "#8c9499", "#34383d", "#a3262b", "#2c4f7c"].map((c) => new THREE.Color(c));
const AWNINGS = ["#d3222a", "#1b6fa8", "#e8a317", "#1f8a5b", "#8e3b8b", "#e2662d"].map((c) => new THREE.Color(c));
const SIGNS: [string, string, string][] = [["Vada Pav", "#ffd23c", "#a3131c"], ["मेडिकल Medical", "#ffffff", "#12805c"], ["Cutting Chai", "#6b3f1d", "#ffe9b8"], ["Kirana Store", "#1b4fa0", "#ffffff"], ["Mobile Repair", "#111418", "#ffc917"], ["Xerox", "#ffffff", "#1b4fa0"], ["Hair Salon", "#7a1f4a", "#ffffff"], ["पान शॉप", "#1f8a5b", "#ffffff"], ["Fresh Juice", "#f28c28", "#ffffff"], ["Tailor", "#ede4cf", "#5a2a16"], ["Sweets & Farsan", "#d3222a", "#ffe9b8"], ["Irani Cafe", "#24483e", "#f6e7c1"], ["Book Depot", "#2c4f7c", "#ffffff"], ["Dosa Corner", "#fff3d6", "#b0301c"], ["Footwear", "#34383d", "#ffffff"], ["Bakery", "#f7c9b6", "#5a2a16"]];
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
export const PERSON = 0.05; // 5 m tall: people and vehicles are three times life size, like on a model
export const TRAIN = 0.3, CAR = 0.1;
const YELLOW = new THREE.Color("#ffc21c"), LIGHT = ["#ff2a1c", "#ffb31c", "#25e06a"].map((c) => new THREE.Color(c));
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

/** The light of a street lamp on the ground: what lies there becomes brighter and warmer at night. */
const pool = () => new THREE.ShaderMaterial({ uniforms: { uNight: NIGHT }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
  vertexShader: "varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uNight; varying vec2 vAt; void main() { float d = max(0.0, 1.0 - dot(vAt, vAt)); gl_FragColor = vec4(vec3(7.5, 5.2, 2.7) * d * d * uNight, 1.0); }" });
class Many {
  readonly mesh: THREE.InstancedMesh; private n = 0; private shown = 0; private readonly o = new THREE.Object3D(); private readonly reach: number; /** Models with some detail are only drawn where they can be seen. */ private readonly picky: boolean;
  /** What is being laid out. The mesh takes it over in done(). */ private readonly next: Float32Array; private readonly paint: Float32Array; private readonly kept: Float32Array; private readonly keptPaint: Float32Array;
  constructor(g: THREE.BufferGeometry, max: number, m: THREE.Material = lit(), shadow = true) {
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = true; this.mesh.setColorAt(0, new THREE.Color("#fff")); this.mesh.count = 0; this.reach = reachOf(g); this.picky = (g.index ? g.index.count : g.getAttribute("position").count) / 3 >= 90;
    this.next = new Float32Array(max * 16); this.paint = new Float32Array(max * 3).fill(1); this.kept = this.next.slice(); this.keptPaint = this.paint.slice();
  }
  clear() { this.n = 0; }
  add(x: number, y: number, z: number, turn: number, sx = 1, sy = sx, sz = sx, colour?: THREE.Color, lean = 0) { if (this.n >= this.mesh.instanceMatrix.count) return -1; const { o } = this; o.position.set(x, y, z); o.rotation.set(0, -turn, lean); o.scale.set(sx, sy, sz); o.updateMatrix(); o.matrix.toArray(this.next, this.n * 16); if (colour) colour.toArray(this.paint, this.n * 3); return this.n++; }
  done() { this.shown = this.n; this.kept.set(this.next.subarray(0, this.n * 16)); this.keptPaint.set(this.paint.subarray(0, this.n * 3)); if (!this.picky) { this.fill(); this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true; } }
  private fill() { (this.mesh.instanceMatrix.array as Float32Array).set(this.kept.subarray(0, this.shown * 16)); (this.mesh.instanceColor!.array as Float32Array).set(this.keptPaint.subarray(0, this.shown * 3)); }
  /** Before every picture. */
  see() { if (!this.picky) return; this.fill(); settle(this.mesh, this.shown, this.reach); }
}
const HOLD = ["#e2662d", "#f2c02e", "#5c8a4b", "#d3222a", "#e9e4da", "#7a4b9a"];
/** A shop in the ground floor: a counter, shelves with goods, a shutter rolled up, somebody selling. */
const shop = (far = false) => build([
  { size: [0.14, 0.007, 0.08], at: [0, 0.1275, 0.034], colour: "#8f897c" }, { size: [0.004, 0.125, 0.072], at: [-0.068, 0.0625, 0.036], colour: "#d9cfb9" }, { size: [0.004, 0.125, 0.072], at: [0.068, 0.0625, 0.036], colour: "#d9cfb9" }, { size: [0.14, 0.125, 0.004], at: [0, 0.0625, 0.071], colour: "#cfc4ac" }, { size: [0.052, 0.075, 0.002], at: [-0.03, 0.0375, 0.0742], colour: "#6f7f86" }, ...Array.from({ length: 7 }, (_, i): Part => ({ size: [0.052, 0.0012, 0.001], at: [-0.03, 0.01 + i * 0.01, 0.0756], colour: "#55636a" })), { size: [0.05, 0.028, 0.001], at: [0.036, 0.075, 0.0736], colour: "#1b6fa8" }, { size: [0.036, 0.006, 0.001], at: [0.036, 0.079, 0.0744], colour: "#f4f1e6" }, { size: [0.024, 0.004, 0.001], at: [0.036, 0.069, 0.0744], colour: "#ffd23c" }, { size: [0.132, 0.002, 0.07], at: [0, 0.005, 0.036], colour: "#8b7b62" },
  { size: [0.132, 0.012, 0.008], at: [0, 0.093, 0.004], colour: "#8d9499", shape: "tube", lean: 0 }, { size: [0.006, 0.125, 0.006], at: [-0.067, 0.0625, -0.001], colour: "#6b6f73" }, { size: [0.006, 0.125, 0.006], at: [0.067, 0.0625, -0.001], colour: "#6b6f73" },
  // Marks on the outer walls: a painted base, a poster, a meter box and a pipe.
  { size: [0.146, 0.025, 0.074], at: [0, 0.0125, 0.0375], colour: "#a3543c" }, { size: [0.001, 0.035, 0.026], at: [0.0712, 0.07, 0.03], colour: "#f2c02e" }, { size: [0.001, 0.035, 0.026], at: [-0.0712, 0.07, 0.03], colour: "#2e6fbb" }, { size: [0.006, 0.018, 0.014], at: [0.072, 0.055, 0.06], colour: "#8d9499" }, { size: [0.004, 0.12, 0.004], at: [-0.072, 0.06, 0.062], colour: "#d8d2c2" },
  { size: [0.1, 0.027, 0.018], at: [-0.012, 0.0175, 0.006], colour: "#8a5a34", shape: "soft" }, { size: [0.104, 0.002, 0.021], at: [-0.012, 0.032, 0.006], colour: "#e9e4da", glow: 1 }, { size: [0.07, 0.003, 0.003], at: [0, 0.118, 0.03], colour: "#fff3d0", glow: 1 },
  ...(far ? [{ size: [0.128, 0.055, 0.012], at: [0, 0.065, 0.062], colour: "#a08a52", glow: 1 }] as Part[] : [0.045, 0.067, 0.088].flatMap((y, r): Part[] => [{ size: [0.128, 0.0015, 0.014], at: [0, y - 0.009, 0.062], colour: "#7b5a3a" }, ...Array.from({ length: 11 }, (_, i): Part => ({ size: [0.0085, 0.011 + ((i * 7 + r) % 4) * 0.0014, 0.009], at: [-0.058 + i * 0.0116, y - 0.002, 0.062], colour: HOLD[(i * 5 + r * 2) % 6], glow: 1 }))])),
  ...[-0.045, -0.02, 0.005].map((x, i): Part => ({ size: [0.017, 0.012, 0.014], at: [x, 0.038, 0.005], colour: HOLD[i + 1], shape: "orb" })), { size: [0.02, 0.02, 0.016], at: [0.05, 0.015, -0.012], colour: "#b98a55" }, { size: [0.018, 0.012, 0.015], at: [0.05, 0.028, -0.012], colour: "#5c8a4b", shape: "orb" },
], far);
const awning = () => { const g = new THREE.BoxGeometry(0.138, 0.003, 0.05, 12, 1, 1).toNonIndexed(), n = g.getAttribute("position").count, c = new Float32Array(n * 3), p = g.getAttribute("position"); for (let i = 0; i < n; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, k = Math.floor((x + 0.069) / 0.0115) % 2 ? 1 : 0; for (let v = 0; v < 3; v++) c.set(k ? [0.92, 0.9, 0.84] : [1, 1, 1], (i + v) * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.rotateX(-0.3); g.translate(0, 0.087, -0.022); return g; };
const lamp = () => build([{ size: [0.006, 0.23, 0.006], at: [0, 0.115, 0], colour: "#7b8388", shape: "tube", taper: [0.6, 0.6] }, { size: [0.011, 0.02, 0.011], at: [0, 0.01, 0], colour: "#2f3438", shape: "tube" }, { size: [0.004, 0.004, 0.066], at: [0, 0.232, -0.03], colour: "#7b8388" }, { size: [0.01, 0.005, 0.024], at: [0, 0.229, -0.062], colour: "#fff3c4", glow: 1, shape: "soft" }]);
const tree = (far = false) => build([{ size: [0.016, 0.11, 0.016], at: [0, 0.055, 0], colour: "#6d5138", shape: "tube", taper: [0.6, 0.6] }, { size: [0.006, 0.05, 0.006], at: [0.012, 0.115, 0.004], colour: "#6d5138", shape: "tube", lean: -0.6 }, { size: [0.006, 0.05, 0.006], at: [-0.012, 0.115, -0.006], colour: "#6d5138", shape: "tube", lean: 0.6 }, { size: [0.05, 0.006, 0.05], at: [0, 0.003, 0], colour: "#8a7a62", shape: "tube" },
  ...([[0, 0.17, 0, 0.12, "#4f7d38"], [0.045, 0.15, 0.02, 0.085, "#5d8f42"], [-0.042, 0.155, 0.025, 0.09, "#567f3a"], [0.01, 0.15, -0.048, 0.085, "#47722f"], [-0.02, 0.2, -0.015, 0.075, "#6ea04c"], [0.03, 0.195, 0.025, 0.065, "#6a9a4a"], [-0.01, 0.14, 0.05, 0.07, "#4a7532"]] as const).map(([x, y, z, r, c]): Part => ({ size: [r, r * 0.78, r], at: [x, y, z], colour: c, shape: far ? "ball" : "orb" }))], far);
/** One piece of footpath, 30 m: paving and the kerb in black and white. */
const pavement = () => build([{ size: [1, 0.007, 0.078], at: [0, 0.0035, 0], colour: "#c9c2b3" }, ...[-0.039, 0.039].flatMap((z) => Array.from({ length: 4 }, (_, i): Part => ({ size: [0.25, 0.0078, 0.006], at: [-0.375 + i * 0.25, 0.0039, z], colour: i % 2 ? "#34363a" : "#ece8de" })))]);
/** Two masts with a beam over both tracks. */
const mast = () => build([...[0.165, -0.165].map((z): Part => ({ size: [0.007, 0.215, 0.007], at: [0, 0.1075, z], colour: "#7d868b" })), { size: [0.006, 0.006, 0.33], at: [0, 0.214, 0], colour: "#7d868b" }, { size: [0.003, 0.003, 0.33], at: [0, 0.203, 0], colour: "#7d868b" }, ...[0.06, -0.06].map((z): Part => ({ size: [0.004, 0.014, 0.004], at: [0, 0.2, z], colour: "#8a4a2f", shape: "tube" }))]);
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

/** The street around the player, laid out afresh as they move. Trains, queues and the speed of the traffic come from the simulation. */
export class Street {
  readonly group = new THREE.Group();
  private readonly paths = new Many(pavement(), 2600, grainy(lit(), "paving"), false); private readonly marks = new Many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 5200, new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }), false);
  private readonly shops = new Many(shop(), 160, paint()); private readonly farShops = new Many(shop(true), 700, paint(), false); private readonly farTrees = new Many(tree(true), 500, grainy(lit(), "leaf"), false); private readonly pads = new Many(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), 90, new THREE.MeshLambertMaterial({ color: "#b5ad9c", depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false); private readonly awnings = new Many(awning(), 700, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); private readonly signs: THREE.InstancedMesh; private readonly cells: THREE.InstancedBufferAttribute;
  private readonly lamps = new Many(lamp(), 500, paint()); private readonly pools = new Many(new THREE.CircleGeometry(0.36, 24).rotateX(-Math.PI / 2), 500, pool(), false); private readonly trees = new Many(tree(), 160, grainy(lit(), "leaf")); private readonly people: Folk; private readonly waiting: Folk; private readonly keepers = new Many(standing("uncle", 1), 700, dressed(true), false);
  private readonly bed = new Many(build([{ size: [1.02, 0.017, 0.3], at: [0, 0.0085, 0], colour: "#86796a", taper: [1, 0.9] }]), 500, grainy(lit()), false); private readonly sleepers = new Many(build([{ size: [0.016, 0.003, 0.085], at: [0, 0.0185, 0], colour: "#a39d90" }]), 2600, lit(), false); private readonly rails = new Many(build([{ size: [1.02, 0.0035, 0.0018], at: [0, 0.0235, 0], colour: "#b9bec2" }, { size: [1.02, 0.003, 0.004], at: [0, 0.0205, 0], colour: "#6b5a4c" }]), 1600, lit(), false);
  private readonly masts = new Many(mast(), 120); private readonly wires = new Many(build([{ size: [1, 0.0011, 0.0011], at: [0, 0.1915, 0], colour: "#2f3336" }, { size: [1, 0.0009, 0.0009], at: [0, 0.206, 0], colour: "#2f3336" }]), 800, lit(), false); private readonly pillars = new Many(build([{ size: [0.045, 0.385, 0.045], at: [0, 0.1925, 0], colour: "#b3aea2", shape: "tube" }, ...[0, 1, 2, 3].map((i): Part => ({ size: [0.05, 0.009, 0.05], at: [0, 0.0045 + i * 0.009, 0], colour: i % 2 ? "#1c1d20" : "#f2c31b", shape: "tube" })), { size: [0.06, 0.022, 0.2], at: [0, 0.385, 0], colour: "#a7a296", shape: "soft" }]), 160); private readonly deck = new Many(build([{ size: [1.02, 0.022, 0.19], at: [0, 0.405, 0], colour: "#c4bfb2" }, { size: [1.02, 0.03, 0.006], at: [0, 0.42, 0.095], colour: "#d5d0c4" }, { size: [1.02, 0.03, 0.006], at: [0, 0.42, -0.095], colour: "#d5d0c4" }]), 400);
  private readonly poles = new Many(signalPole(), 90); private readonly lights = new Many(new THREE.SphereGeometry(0.0062, 8, 6), 180, new THREE.MeshBasicMaterial(), false); private signals: { node: number; road: number; x: number; z: number; y: number; turn: number }[] = []; private readonly over: THREE.Group;
  private readonly dots: Many; private readonly lanes = new Many(build([{ size: [1, 0.003, 0.17], at: [0, 0.0015, 0], colour: "#c2b9a6" }]), 60, grainy(lit()), false);
  private readonly stations = new Map<string, THREE.Group>(); private readonly standModels = new Map<Stand, THREE.Group>(); private readonly model = stationModel();
  private readonly traffic: Traffic; private readonly walkers: Walkers; private readonly fleet = new Fleet(["auto", "taxi", "car", "bus", "bike", "saloon"], 60); private first = true; private honk = 4;
  private readonly drops: THREE.LineSegments;
  private cx = 1e9; private cz = 1e9; private near: Stop[] = []; private readonly beacon: THREE.Mesh; private readonly gates = new THREE.Group();

  private readonly most: number;
  constructor(private readonly town: Town, private readonly game: Journey, small: boolean) {
    this.most = small ? 56 : 110;
    this.people = new Folk(small ? 70 : 130, small ? 0.7 : 1.1); this.waiting = new Folk(small ? 120 : 220, small ? 0.5 : 0.8); this.traffic = new Traffic(town, small ? 36 : 62); this.walkers = new Walkers(town, small ? 70 : 130); this.over = flyovers(town);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "middle";
    SIGNS.forEach(([text, paper, ink], i) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 128; g.fillStyle = paper; g.fillRect(x, y, 256, 128); g.fillStyle = ink; let s = 60; do { g.font = `700 ${s}px Mukta, "Noto Sans Devanagari", sans-serif`; s -= 3; } while (g.measureText(text).width > 226 && s > 18); g.fillText(text, x + 128, y + 68); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const plane = new THREE.PlaneGeometry(0.134, 0.032); plane.rotateY(Math.PI); plane.translate(0, 0.116, -0.006); this.cells = new THREE.InstancedBufferAttribute(new Float32Array(700 * 2), 2); plane.setAttribute("aCell", this.cells);
    const m = new THREE.MeshBasicMaterial({ map }); m.onBeforeCompile = (s) => { s.vertexShader = `attribute vec2 aCell;\n${s.vertexShader}`.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = (vMapUv + aCell) * 0.25;"); };
    this.signs = new THREE.InstancedMesh(plane, m, 700); this.signs.frustumCulled = false; this.signs.count = 0;
    this.dots = new Many(new THREE.CircleGeometry(0.013, 12).rotateX(-Math.PI / 2), 60, new THREE.MeshBasicMaterial({ color: "#ffb800", polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), false);
    const rain = new Float32Array(600 * 6); for (let i = 0; i < 600; i++) { const x = (hash(i, 1) - 0.5) * 1.8, y = hash(i, 2) * 0.7, z = (hash(i, 3) - 0.5) * 1.8; rain.set([x, y, z, x + 0.002, y + 0.03, z], i * 6); }
    const wet = new THREE.LineBasicMaterial({ color: "#dcebf2", transparent: true, opacity: 0.5, depthWrite: false }); this.drops = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rain, 3)), wet); this.drops.frustumCulled = false; this.drops.visible = game.day === "rain"; this.group.add(this.drops);
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 20, 1, true).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ color: "#ffb800", transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    this.pads.mesh.renderOrder = 4; for (const x of [...this.laid(), this.dots, this.lights]) this.group.add(x.mesh); this.group.add(shadowOf(this.shops.mesh, shop(true)), shadowOf(this.trees.mesh, tree(true))); this.group.add(this.people.group, this.waiting.group, this.fleet.group, this.over);
    this.group.add(this.signs, this.beacon, this.gates); game.gates.forEach((p, i) => this.gate(p, p.name, i ? "#7a1f4a" : "#17708f"));
  }

  /** Everything that is laid out once for a place. */
  private laid() { return [this.farShops, this.farTrees, this.pads, this.paths, this.marks, this.lanes, this.shops, this.awnings, this.lamps, this.pools, this.trees, this.keepers, this.bed, this.sleepers, this.rails, this.masts, this.wires, this.pillars, this.deck, this.poles]; }

  /** A frame over the road with a meme for each direction. */
  private readonly boards: { mesh: THREE.Group; x: number; z: number }[] = []; private readonly pictures = new Map<number, THREE.CanvasTexture>();
  private picture(i: number) { let m = this.pictures.get(i); if (!m) { const c = document.createElement("canvas"); c.width = 768; c.height = 320; const own = i % 2 ? null : ownPictures.list[(i / 2) % (ownPictures.list.length || 1)]; if (own) drawPicture(c, own); else drawMeme(c, POSTERS[i]); m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; this.pictures.set(i, m); } return m; }
  private poster(x: number, z: number, turn: number, half: number, i: number) {
    const g = new THREE.Group(), wide = Math.min(half * 2 + 0.02, 0.4), high = wide * 0.4167, y = 0.19 + high / 2, side = half + 0.018; g.position.set(x, 0, z); g.rotation.y = -turn;
    const frame = new THREE.Mesh(build([...[-side, side].flatMap((k) => [{ size: [0.012, 0.19 + high, 0.012] as [number, number, number], at: [0, (0.19 + high) / 2, k] as [number, number, number], colour: "#4a5157" }, { size: [0.026, 0.014, 0.026] as [number, number, number], at: [0, 0.007, k] as [number, number, number], colour: "#b9b2a6" }]), ...[0.186, 0.194 + high].map((h) => ({ size: [0.01, 0.007, side * 2 + 0.012] as [number, number, number], at: [0, h, 0] as [number, number, number], colour: "#4a5157" })), { size: [0.012, high + 0.012, wide + 0.012], at: [0, y, 0], colour: "#17120f" }]), lit()); frame.castShadow = true; g.add(frame);
    for (const k of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map: this.picture((i + (k > 0 ? 0 : 5)) % POSTERS.length) })); m.position.set(k * 0.0068, y, 0); m.rotation.y = (k * Math.PI) / 2; g.add(m); } return g;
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
    const add = (geo: THREE.BufferGeometry, x: number, z: number, size = 1, turn = 0) => { const m = new THREE.Mesh(geo, geo.getAttribute("aPart") ? paint() : lit()); m.castShadow = true; m.position.set(x, 0, z); m.scale.setScalar(size); m.rotation.y = turn; g.add(m); };
    const post = (text: string, sub: string, paper: string, ink: string, x: number, z: number) => { add(build([{ size: [0.006, 0.12, 0.006], at: [0, 0.06, 0], colour: "#34383d" }]), x, z); const b = twoSided(board([{ text, size: 84 }, ...(sub ? [{ text: sub, size: 40 }] : [])], paper, ink, 360, 150), 0.085, 0.036); b.position.set(x, 0.125, z); g.add(b); };
    if (s.kind === "auto") { const taxi = s.z > 66, model = taxi ? REAL.taxi() : REAL.auto(); for (const x of [-0.12, 0.02, 0.16]) add(model, x, 0.085, taxi ? CAR : CAR * 0.8); post(taxi ? "TAXI" : "AUTO", "stand", "#17181a", "#ffc917", -0.02, -0.05); }
    else if (s.kind === "bus") { add(build([{ size: [0.2, 0.006, 0.07], at: [0, 0.11, 0], colour: "#d3222a" }, { size: [0.18, 0.07, 0.004], at: [0, 0.055, -0.032], colour: "#c9dbe0" }, { size: [0.006, 0.11, 0.006], at: [-0.09, 0.055, 0.03], colour: "#5b6167" }, { size: [0.006, 0.11, 0.006], at: [0.09, 0.055, 0.03], colour: "#5b6167" }, { size: [0.13, 0.005, 0.02], at: [0, 0.018, -0.018], colour: "#8a5a34" }]), 0, -0.045); post("BEST", "bus stop", "#d3222a", "#ffffff", 0.13, -0.03); }
    else { add(build([{ size: [0.09, 0.03, 0.045], at: [0, 0.03, 0], colour: "#d3222a" }, { size: [0.095, 0.004, 0.05], at: [0, 0.047, 0], colour: "#e9e4da" }, { size: [0.004, 0.08, 0.004], at: [0, 0.085, 0], colour: "#5b6167" }, { size: [0.15, 0.03, 0.15], at: [0, 0.13, 0], colour: "#f2b134", taper: [0.15, 0.15] }, { size: [0.03, 0.014, 0.022], at: [-0.02, 0.055, 0], colour: "#c98a3a", shape: "ball" }, { size: [0.03, 0.014, 0.022], at: [0.02, 0.055, 0.006], colour: "#c98a3a", shape: "ball" }]), 0, -0.05); { const m = seated("uncle", "#f4ecd8", "#5b5348", { legs: [0, 0], knees: [0, 0], arms: [0.6, 0.8], elbows: [0.8, 0.6] }, 1); m.position.set(0, 0, -0.09); m.scale.setScalar(PERSON * 0.95); m.rotation.y = Math.PI / 2; g.add(m); } post("Vada Pav", "₹20", "#ffd23c", "#a3131c", 0.085, -0.05); }
    return g;
  }

  /** Lays out everything within reach. */
  private *layout(x: number, z: number): Generator<void> {
    this.cx = x; this.cz = z; const { town } = this, n = town.city.roadNodes; for (const m of this.laid()) m.clear(); const signals: Street["signals"] = [], things: Journey["things"] = [];
    const boxes: Box[] = [];
    const free = (px: number, pz: number) => !town.onRoad(px, pz) && !town.onLane(px, pz, 0.05), stands = this.game.stands.filter((s) => Math.hypot(s.x - x, s.z - z) < REACH + 2), o = new THREE.Object3D(); let signs = 0;
    for (const r of town.roadsNear(x, z, REACH)) {
      yield;
      const [a, b] = town.city.roads[r], ax = n[a * 2], az = n[a * 2 + 1], dx = n[b * 2] - ax, dz = n[b * 2 + 1] - az, long = Math.hypot(dx, dz); if (long < 0.3) continue; const ux = dx / long, uz = dz / long, turn = Math.atan2(uz, ux), w = town.half(r), up = (d: number) => town.bridges.rise(r, d), count = town.city.roads[r][3];
      // Lines on the road: dashes, edges, and at junctions a stop line, a zebra crossing and signals.
      const line = (d: number, off: number, l: number, wide: number, colour = WHITE) => { const px = ax + ux * d - uz * off, pz = az + uz * d + ux * off; if (Math.hypot(px - x, pz - z) < REACH + 1 && !town.crossing(px, pz, r, -0.02)) this.marks.add(px, up(d) + 0.0034, pz, turn, l, 1, wide, colour); }, room = [a, b].map((k) => (town.out[k].length > 2 ? this.traffic.corner(k).room.get(r)! : 0.02));
      if (count > 1) for (let d = room[0] + 0.05; d < long - room[1] - 0.04; d += 0.12) if (up(d) < 0.002) { line(d, 0, 0.12, count > 2 ? 0.0055 : 0.004, count > 2 ? YELLOW : WHITE); for (let k = 1; k < count; k++) for (const s of [1, -1]) if (Math.round(d / 0.12) % 2) line(d, (s * k * w) / count, 0.06, 0.0032); }
      [a, b].forEach((k, e) => {
        if (town.out[k].length < 3 || room[e] > long * 0.41) return; const d = (off: number) => (e ? long - off : off), left = e ? -1 : 1, corner = this.traffic.corner(k); if (up(d(room[e])) > 0.002) return;
        line(d(room[e] + 0.012), (left * w) / 2, 0.007, w * 0.94); for (let o = -w + 0.018; o < w - 0.008; o += 0.024) line(d(room[e] - 0.035), o, 0.046, 0.011);
        if (!corner.signal) return; const f = d(room[e] + 0.02), px = ax + ux * f - uz * left * (w + 0.014), pz = az + uz * f + ux * left * (w + 0.014), face = turn + (e ? Math.PI : 0); if (Math.hypot(px - x, pz - z) > REACH) return; this.poles.add(px, 0, pz, face); signals.push({ node: k, road: r, x: px, z: pz, y: 0, turn: face }); things.push({ x: px, z: pz, r: 0.014 });
      });
      for (const s of [1, -1]) {
        const at = (d: number, off: number): [number, number] => [ax + ux * d - uz * (w + off) * s, az + uz * d + ux * (w + off) * s]; const pieces = Math.max(1, Math.ceil(long / 0.3)), piece = long / pieces;
        for (let i = 0; i < pieces; i++) { const [px, pz] = at((i + 0.5) * piece, 0.045); if (up((i + 0.5) * piece) < 0.002 && Math.hypot(px - x, pz - z) < REACH + 0.5 && !town.crossing(px, pz, r, 0.03)) this.paths.add(px, 0, pz, turn, piece + 0.004, 1, 1); }
        for (let d = 0.22, i = 0; d < long - 0.2; d += 0.15, i++) {
          const [px, pz] = at(d, 0.105); if (Math.hypot(px - x, pz - z) > REACH) continue; const h = hash(r * 2 + (s > 0 ? 1 : 0), i);
          if (stands.some((t) => Math.hypot(t.x - px, t.z - pz) < 0.24) || Math.hypot(this.game.work.x - px, this.game.work.z - pz) < 0.3 || Math.hypot(this.game.home.x - px, this.game.home.z - pz) < 0.3) continue;
          const high = up(d) > 0.002; if (i % 5 === 2) { const [lx, lz] = at(d, 0.01), gate = town.grounds.get("goregaon")?.gate; if ((!gate || Math.hypot(gate.x - lx, gate.z - lz) > 0.42) && !town.crossing(lx, lz, r, 0.03)) { this.lamps.add(lx, up(d), lz, turn + (s > 0 ? 0 : Math.PI)); this.pools.add(lx, up(d) + 0.0075, lz, 0); } }
          if (high) continue;
          if (h < 0.42) { if (!free(px, pz)) continue; const face = turn + (s > 0 ? 0 : Math.PI); const near = Math.hypot(px - x, pz - z) < 4; (near ? this.shops : this.farShops).add(px, 0, pz, face); if (near) this.keepers.add(px - Math.sin(face) * 0.03, 0.005, pz + Math.cos(face) * 0.03, face - Math.PI / 2, PERSON * 0.95); this.awnings.add(px, 0, pz, face, 1, 1, 1, AWNINGS[Math.floor(h * 997) % AWNINGS.length]); o.position.set(px, 0, pz); o.rotation.set(0, -face, 0); o.updateMatrix(); if (signs < 700) { this.signs.setMatrixAt(signs, o.matrix); const c = Math.floor(h * 7919) % 16; this.cells.setXY(signs++, c % 4, 3 - Math.floor(c / 4)); } things.push({ x: px - uz * 0.03 * s, z: pz + ux * 0.03 * s, r: 0.062 }); }
          else if (h > 0.86) { if (free(px, pz)) { (Math.hypot(px - x, pz - z) < 3.6 ? this.trees : this.farTrees).add(px, 0, pz, h * 40, 0.8 + h * 0.4); things.push({ x: px, z: pz, r: 0.022 }); } }
        }
      }
    }
    yield; town.out.forEach((roads, i) => { if (roads.length > 1 && Math.abs(n[i * 2] - x) < REACH && Math.abs(n[i * 2 + 1] - z) < REACH) this.pads.add(n[i * 2], 0.0004, n[i * 2 + 1], 0, Math.max(...roads.map(([, r]) => town.half(r))) + 0.1); });
    // Memes over the roads, not where something else hangs or crosses.
    const old = this.boards.splice(0), metro = town.city.lines.filter((l) => l.kind === "metro" && !l.underground), hall = town.society;
    for (const r of town.roadsNear(x, z, REACH - 0.6)) {
      const [a, b] = town.city.roads[r], long = Math.hypot(n[b * 2] - n[a * 2], n[b * 2 + 1] - n[a * 2 + 1]); if (long < 1.5 || town.high.has(r) || (long < 2.6 && r % 2)) continue; const k = r % 3 ? 0.36 : 0.62, px = n[a * 2] + (n[b * 2] - n[a * 2]) * k, pz = n[a * 2 + 1] + (n[b * 2 + 1] - n[a * 2 + 1]) * k;
      if (Math.hypot(px - x, pz - z) > REACH - 0.3 || this.boards.some((q) => Math.hypot(q.x - px, q.z - pz) < 1.5) || (hall && Math.hypot(hall.at(2.27, 0).x - px, hall.at(2.27, 0).z - pz) < 0.6) || town.byRails(px, pz, 0.6) || town.crossing(px, pz, r, 0.08) || metro.some((l) => { for (let i = 0; i < l.path.length - 2; i += 2) if (toLine(px, pz, l.path[i], l.path[i + 1], l.path[i + 2], l.path[i + 3]).d < 0.5) return true; return false; })) continue;
      const turn = Math.atan2(n[b * 2 + 1] - n[a * 2 + 1], n[b * 2] - n[a * 2]), w = town.half(r), used = new Set(this.boards.filter((o) => Math.hypot(o.x - px, o.z - pz) < 9).map((o) => o.mesh.userData.poster as number)); let i = (r * 7) % POSTERS.length; for (let k = 0; k < POSTERS.length && used.has(i); k++) i = (i + 5) % POSTERS.length; const was = old.findIndex((q) => q.x === px && q.z === pz); let m: THREE.Group; if (was >= 0) m = old.splice(was, 1)[0].mesh; else { yield; m = this.poster(px, pz, turn, w, i); m.userData.poster = i; this.group.add(m); } this.boards.push({ mesh: m, x: px, z: pz }); for (const s of [1, -1]) things.push({ x: px - Math.sin(turn) * (w + 0.018) * s, z: pz + Math.cos(turn) * (w + 0.018) * s, r: 0.01 });
    }
    for (const b of old) this.drop(b.mesh);
    for (const t of stands) {
      const road = town.nearestRoad(t.x, t.z), into = Math.atan2(road.z - t.z, road.x - t.x), put = (x: number, z: number, long: number, wide: number) => boxes.push({ x: t.x + Math.sin(into) * x + Math.cos(into) * z, z: t.z - Math.cos(into) * x + Math.sin(into) * z, long, wide, angle: into + Math.PI / 2 }); // the same places as in standModel
      if (t.kind === "auto") for (const x of [-0.12, 0.02, 0.16]) put(x, 0.085, ...SIZES[t.z > 66 ? 1 : 0]); else if (t.kind === "bus") put(0, -0.06, 0.1, 0.012); else { put(0, -0.05, 0.047, 0.024); put(0, -0.09, 0.012, 0.012); }
    }
    for (const l of town.lanes) { const mx = (l.x0 + l.x1) / 2, mz = (l.z0 + l.z1) / 2, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0); if (Math.hypot(mx - x, mz - z) < REACH + long / 2) this.lanes.add(mx, 0, mz, Math.atan2(l.z1 - l.z0, l.x1 - l.x0), long); }
    this.signs.count = signs; this.signs.instanceMatrix.needsUpdate = true; this.cells.needsUpdate = true;
    // Rails and sleepers. Lines that share a track are laid once.
    const p = [0, 0, 0], laid: [number, number][] = [], masts: [number, number][] = [];
    for (const t of town.tracks) { if (!t) continue; yield; for (let d = 0.15; d < t.length; d += 0.3) { t.point(d, p); if (Math.abs(p[0] - x) > REACH + 3 || Math.abs(p[1] - z) > REACH + 3 || laid.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 0.14)) continue; laid.push([p[0], p[1]]); const c = Math.cos(p[2]), k = Math.sin(p[2]); this.bed.add(p[0], 0, p[1], p[2], 0.3, 1, 1); for (const side of [0.06, -0.06]) { const sx = p[0] + k * side, sz = p[1] - c * side; for (const g of [0.021, -0.021]) this.rails.add(sx + k * g, 0, sz - c * g, p[2], 0.3, 1, 1); this.wires.add(sx, 0, sz, p[2], 0.302, 1, 1); for (const e of [-0.12, -0.06, 0, 0.06, 0.12]) this.sleepers.add(sx + c * e, 0, sz + k * e, p[2]); } } }
    // Masts and wires for the trains, and the pillars of the metro.
    for (const t of town.tracks) { if (!t) continue; yield; for (let d = 0.45; d < t.length; d += 0.9) { t.point(d, p); if (Math.hypot(p[0] - x, p[1] - z) > REACH + 1 || masts.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 0.4) || town.stops.some((s) => Math.abs(s.x - p[0]) < 1.6 && Math.abs(s.z - p[1]) < 1.6 && Math.abs(town.across(s, p[0], p[1])[0]) < PLATFORM.long + 0.2)) continue; masts.push([p[0], p[1]]); this.masts.add(p[0], 0, p[1], p[2]); } }
    for (const l of town.city.lines) if (l.kind === "metro" && !l.underground) { yield; const t = new Track(l.path); for (let d = 0.2; d < t.length; d += 0.4) { t.point(d, p); if (Math.hypot(p[0] - x, p[1] - z) > REACH + 2) continue; this.deck.add(p[0], 0, p[1], p[2], 0.4, 1, 1); } }
    for (const q of town.piers) if (Math.hypot(q.x - x, q.z - z) < REACH + 2) { this.pillars.add(q.x, 0, q.z, q.angle); things.push({ x: q.x, z: q.z, r: 0.034 }); }
    yield; for (const m of this.laid()) m.done(); this.signals = signals; this.game.things = things; this.game.solids = boxes;
    // Stations and stands come and go with the distance.
    const spots = new Map<string, Stop>(); for (const s of town.stops) if (Math.hypot(s.x - x, s.z - z) < 14 && ![...spots.values()].some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.15)) spots.set(`${s.line}/${s.index}`, s); this.near = [...spots.values()];
    for (const [k, g] of this.stations) if (!spots.has(k)) { this.drop(g); this.stations.delete(k); }
    for (const [k, s] of spots) if (!this.stations.has(k)) { yield; const g = idle(this.station(s)); this.stations.set(k, g); this.group.add(g); }
    for (const [s, g] of this.standModels) if (!stands.includes(s)) { this.drop(g); this.standModels.delete(s); }
    for (const s of stands) if (!this.standModels.has(s)) { yield; const g = this.standModel(s); this.standModels.set(s, g); this.group.add(g); }
  }
  /** A little of the work in every picture, so that nothing stops while driving. After a jump everything has to be there at once. */
  private work: Generator<void> | null = null;
  private move(step: number) {
    const { game } = this, far = Math.hypot(game.x - this.cx, game.z - this.cz); if (far > step && (!this.work || far > 5)) this.work = this.layout(game.x, game.z);
    if (this.work) { const until = far > 5 ? Infinity : performance.now() + 2; do if (this.work.next().done) { this.work = null; break; } while (performance.now() < until); }
  }
  /** Leaves out what the camera does not see. */
  see() { for (const m of this.laid()) m.see(); for (const g of this.stations.values()) g.visible = SEEN.sees(g.position.x, 0.1, g.position.z, 1.3) || SEEN.shades(g.position.x, g.position.z, 1.3); }
  /** Traffic, the people on the footpaths, and the signals. */
  private streetLife(dt: number, flow: Float32Array | null, blocks: { x: number; z: number }[]) {
    const { game } = this, inside = game.mode === "train", away = (p: { x: number; z: number }) => Math.hypot(p.x - game.x, p.z - game.z), outside = !inside && !game.indoors;
    this.traffic.update(dt, game, { me: outside && game.mode !== "over" ? game : null, flow, blocks, closed: game.closed, crossing: this.walkers.all.filter((w) => w.crossing) });
    this.walkers.update(dt, game, this.traffic.cars, game.closed, game.mode === "walk" ? [...game.solids.map((b) => ({ x: b.x, z: b.z, r: 0.04 })), { x: game.x, z: game.z, r: 0.034 }] : [], this.first); this.first = false;
    this.fleet.clear(); for (const v of this.traffic.cars) { const saloon = v.kind === 2 && v.paint % 2; this.fleet.add(saloon ? 5 : v.kind, v.x, v.y + 0.002, v.z, v.angle, v.pitch, CAR * [0.8, 1, 1, 1.25, 0.56][v.kind], v.kind === 2 ? PAINT[v.paint % PAINT.length] : v.kind === 4 ? SHIRTS[v.paint % SHIRTS.length] : WHITE, v.brake, away(v)); } this.fleet.done();
    game.cabs = this.traffic.cars.filter((v) => v.kind < 2); game.vehicles = this.traffic.cars;
    // Whoever is held up by the player says so.
    if ((this.honk -= dt) < 0 && outside && this.traffic.cars.some((v) => v.waited > 1.2 && away(v) < 0.24)) { this.honk = 5; game.noises.push("horn"); }
    this.people.clear(); for (const w of this.walkers.all) this.people.add(w.id, w.x, w.y + 0.0072, w.z, w.angle, PERSON * (0.9 + hash(w.id, 5) * 0.14), SHIRTS[(w.id * 7) % SHIRTS.length], w.stride * 104, Math.min(1, w.now / 0.03), away(w)); this.people.done();
    this.lights.clear(); for (const s of this.signals) { const light = this.traffic.light(s.node, s.road), c = Math.cos(s.turn), k = Math.sin(s.turn); for (const [y, side] of lampAt(light)) this.lights.add(s.x + c * 0.0105 - k * side, y, s.z + k * 0.0105 + c * side, 0, 1, 1, 1, LIGHT[light]); } this.lights.done();
  }
  private drop(g: THREE.Object3D) { this.group.remove(g); g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.geometry !== this.model) m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; if (![...this.pictures.values()].includes(mat.map as THREE.CanvasTexture)) mat.map?.dispose(); mat.dispose(); }); }

  update(dt: number, t: number, queues: number[], flow: Float32Array | null, blocks: { x: number; z: number }[]) {
    const { game } = this, fast = game.mode === "train"; this.wires.mesh.visible = this.masts.mesh.visible = !fast; /* the camera looks into the coach from above */ this.move(fast ? 4 : 2.2);
    if (this.drops.visible) { const p = this.drops.geometry.getAttribute("position") as THREE.BufferAttribute, a = p.array as Float32Array; for (let i = 0; i < 600; i++) { let y = a[i * 6 + 1] - dt * 1.5; if (y < 0) y += 0.7; a[i * 6 + 1] = y; a[i * 6 + 4] = y + 0.03; } p.needsUpdate = true; this.drops.position.set(game.x, 0, game.z); }
    this.streetLife(dt, flow, game.closed ? [...blocks, game.closed] : blocks); this.waiting.clear();
    for (const s of this.near) {
      const all = this.town.city.stations.findIndex((x) => x.name === s.hub), here = Math.min(this.most, 26 + (queues[all] ?? 0));
      // Everybody has a place of their own along the platform and looks out for the train.
      for (let i = 0; i < here; i++) { const side = i % 2, slot = (Math.floor(i / 2) * 37) % 90, a = (Math.floor(slot / 2) / 45 - 0.5) * 2.24 + (hash(i, 3) - 0.5) * 0.016, off = PLATFORM.off - 0.05 + (slot % 2) * 0.034 + (hash(i, all + 7) - 0.5) * 0.008, p = this.town.spot(s, a, off * (side ? -1 : 1)); outOfRound(p, game, 0.038); const look = hash(i, 4), to = look < 0.62 ? 0 : look < 0.8 ? 0.9 : -0.9; this.waiting.add(i + all * 31, p.x, PLATFORM.height, p.z, s.angle + (side ? -1 : 1) * Math.PI / 2 + to + Math.sin(t * 0.4 + i) * 0.12, PERSON * (0.9 + hash(i, 6) * 0.14), SHIRTS[(i * 3) % SHIRTS.length], 0, 0, Math.hypot(p.x - game.x, p.z - game.z)); }
    }
    this.waiting.done();
    // Yellow dots lead the way.
    this.dots.clear(); if (game.mode === "walk" || game.mode === "scooty" || game.mode === "drive") { const p = game.path; let left = 0.1, high = game.height, i = 0, x = game.x, z = game.z; while (i < p.length - 2) { const ex = p[i + 2], ez = p[i + 3], l = Math.hypot(ex - x, ez - z); if (l < left) { left -= l; x = ex; z = ez; i += 2; continue; } x += ((ex - x) / l) * left; z += ((ez - z) / l) * left; left = 0.1; if (Math.hypot(x - game.x, z - game.z) > 4.5 || this.dots.add(x, 0.009 + (game.indoors ? game.height : (high = this.town.deck(x, z, high))), z, 0) < 0) break; } } this.dots.done();
    const goal = game.target(); this.beacon.position.set(goal.x, game.indoors || game.atHome ? game.height : 0, goal.z); this.beacon.visible = !fast && !game.atHome && game.mode !== "over" && game.mode !== "act" && !game.quietGoal && !(game.scooters.length && game.far() < 0.45 && game.mode === "walk"); (this.beacon.material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(t * 3) * 0.1; const s = Math.max(1, Math.min(6, game.far() * 0.5)); this.beacon.scale.set(s, 1, s);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
