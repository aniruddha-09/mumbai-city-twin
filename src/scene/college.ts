import * as THREE from "three";
import { NAME, STOREYS, type RoomKind } from "../data/college";
import { BACK, box, CAR, CORE, DESK, END, FRONT, HALL, HIGH, LIFTS, seat, STAIRS, STATUE, WALL, type Box, type Campus } from "../game/campus";
import type { Story } from "../game/story";
import { build, MODELS, type Part } from "./models";
import { board, PERSON } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts: Part[], shadow = true) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = shadow; m.receiveShadow = true; return m; };
const PAINT = { wall: "#dcd7ca", band: "#6b4a3d", pier: "#cfcabd", inside: "#f3eee2", cap: "#6b4a3d", floor: "#d9d2c4", hall: "#c9bfae", wood: "#a8743f", steel: "#8d9499", dark: "#2a2f36", glass: "#38424b", board: "#24513f" };
const SHIRTS = ["#d9534f", "#4f86c6", "#f2b134", "#6aa84f", "#8e6bbf", "#e8e4da", "#3aa6a0", "#e07b39"].map((c) => new THREE.Color(c));
/** A block by its edges, in the building's own directions. */
const slab = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, colour: string): Part => ({ size: [u1 - u0, y1 - y0, v1 - v0], at: [(u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2], colour });
/** The middle of the cricket ground and its size. */
const CRICKET = { u: -0.79, v: 0.72, r: 0.3 };
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** An outer wall with windows. along is the direction it runs in. */
function wall(at: number, from: number, to: number, side: "u" | "v", holes: number[], door = -9): { solid: Part[]; glass: Part[] } {
  const t = WALL / 2, w = 0.05, low = 0.042, top = 0.104, solid: Part[] = [], glass: Part[] = [], put = (a: number, b: number, y0: number, y1: number, colour: string, thin = 1, list = solid) => { if (b - a > 0.001) list.push(side === "v" ? slab(at - t * thin, at + t * thin, y0, y1, a, b, colour) : slab(a, b, y0, y1, at - t * thin, at + t * thin, colour)); };
  const gap = door > -9 ? [door - 0.075, door + 0.075] : [to, to]; put(from, gap[0], 0, low, PAINT.wall); put(gap[1], to, 0, low, PAINT.wall); put(from, to, top, HIGH - 0.012, PAINT.wall); put(from, to, HIGH - 0.012, HIGH, PAINT.band, 1.7);
  let v = from; for (const h of holes) { put(v, h - w, low, top, PAINT.pier); put(h - w, h + w, low - 0.004, low + 0.002, PAINT.band, 1.6); put(h - w, h + w, low, top, PAINT.glass, 0.4, glass); put(h - 0.002, h + 0.002, low, top, "#e9e4da", 0.6); v = h + w; if (door > h && door < h + 0.4) { put(v, gap[0], low, top, PAINT.pier); v = gap[1]; } } put(v, to, low, top, PAINT.pier);
  return { solid, glass };
}

/** What stands in a room. b gives its place, y is the floor. */
function contents(b: Box, kind: RoomKind, y: number): Part[] {
  const out: Part[] = [], put = (along: number, off: number, deep: number, h0: number, h1: number, half: number, colour: string, shape?: Part["shape"]) => out.push({ size: [half * 2, h1 - h0, deep * 2], at: [b.u + off, y + (h0 + h1) / 2, b.v + b.toward * along], colour, shape });
  const table = (along: number, off: number, deep: number, half: number, colour = PAINT.wood) => { put(along, off, deep, 0.031, 0.035, half, colour); for (const s of [-1, 1]) put(along, off + s * (half - 0.006), deep * 0.85, 0, 0.031, 0.002, PAINT.steel); };
  const endWall = 0.223, shelf = (off: number) => { put(-endWall + 0.012, off, 0.012, 0, 0.09, 0.05, "#7b5a3c"); for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) put(-endWall + 0.024, off - 0.038 + k * 0.015, 0.003, 0.012 + i * 0.027, 0.03 + i * 0.027 + hash(i, k) * 0.005, 0.0055, ["#a5432f", "#2e6fbb", "#3a9d6e", "#f2b134", "#5a4a8a"][Math.floor(hash(k, i + 4) * 5)]); };
  if (kind === "class") {
    for (const r of DESK.rows) for (const s of [-1, 1]) { table(r, s * DESK.off, DESK.deep, DESK.half); put(r - 0.034, s * DESK.off, 0.008, 0.017, 0.02, DESK.half, PAINT.wood); put(r - 0.034, s * DESK.off, 0.006, 0, 0.017, 0.003, PAINT.steel); }
  } else if (kind === "office" || kind === "council") {
    table(-0.08, 0, 0.05, 0.085); for (const s of [-1, 1]) for (const e of [-1, 1]) put(-0.08 + s * 0.068, e * 0.045, 0.012, 0.016, 0.02, 0.014, "#34383d");
    if (kind === "office") { put(-0.08, 0.04, 0.006, 0.035, 0.055, 0.02, PAINT.dark); put(-0.06, -0.03, 0.014, 0.035, 0.038, 0.012, "#ffffff"); shelf(0.09); }
    else { ["#cf1f2b", "#1b6fa8", "#ffc917"].forEach((c, i) => put(-endWall + 0.004, (i - 1) * 0.09, 0.002, 0.05, 0.1, 0.034, c)); put(-0.08, 0, 0.012, 0.035, 0.058, 0.009, "#d9a520"); put(-0.08, 0, 0.016, 0.055, 0.068, 0.016, "#f2c14e", "ball"); put(-0.1, 0.05, 0.016, 0.035, 0.037, 0.02, "#ffffff"); }
  } else for (const s of [-1, 1]) for (const [row, a] of [0.02, -0.12].entries()) {
    table(a, s * 0.1, 0.035, 0.045, kind === "chemistry" ? "#e9e4da" : kind === "canteen" ? "#c8483a" : PAINT.wood);
    if (kind === "physics") { put(a - 0.02, s * 0.1, 0.004, 0.035, 0.037, 0.03, PAINT.dark); if (row) { put(a, s * 0.1 - 0.02, 0.006, 0.035, 0.05, 0.006, "#cf1f2b"); put(a, s * 0.1 + 0.015, 0.01, 0.035, 0.045, 0.014, "#1b4fa0"); } }
    if (kind === "chemistry") { for (let i = 0; i < 4; i++) { const c = ["#58b7d6", "#f2b134", "#7cc36a", "#b07cc6"][(i + row) % 4]; put(a + 0.012, s * 0.1 - 0.033 + i * 0.022, 0.0055, 0.035, 0.044, 0.0055, c, "ball"); put(a + 0.012, s * 0.1 - 0.033 + i * 0.022, 0.002, 0.043, 0.052, 0.002, "#dff1f5"); } }
    if (kind === "computers") for (const e of [-1, 1]) { put(a, s * 0.1 + e * 0.022, 0.002, 0.04, 0.062, 0.016, PAINT.dark); put(a + 0.0025, s * 0.1 + e * 0.022, 0.0005, 0.043, 0.059, 0.014, "#6cc3e8"); put(a + 0.018, s * 0.1 + e * 0.022, 0.006, 0.035, 0.037, 0.013, "#d6d3cc"); }
    if (kind === "canteen") for (const e of [-1, 1]) { put(a, s * 0.1 + e * 0.02, 0.009, 0.035, 0.037, 0.009, "#ffffff"); put(a, s * 0.1 + e * 0.02, 0.005, 0.037, 0.043, 0.005, "#d9983a", "ball"); }
    if (kind === "library" && row) { put(a, s * 0.1, 0.012, 0.035, 0.037, 0.016, "#ffffff"); shelf(s * 0.09); }
  }
  if (kind !== "canteen") { put(endWall - 0.006, 0, 0.002, 0.048, 0.1, 0.092, "#6b4a2d"); put(endWall - 0.0085, 0, 0.001, 0.051, 0.097, 0.088, kind === "council" ? "#c9a57a" : PAINT.board); if (kind === "class") for (let i = 0; i < 3; i++) put(endWall - 0.01, -0.03 + i * 0.006, 0.0004, 0.085 - i * 0.011, 0.0865 - i * 0.011, 0.045 - i * 0.012, "#e9f0ea"); }
  else { put(endWall - 0.03, 0.09, 0.02, 0, 0.042, 0.06, "#17708f"); put(endWall - 0.006, 0.05, 0.002, 0.06, 0.1, 0.05, "#ffd23c"); }
  if (kind === "chemistry") shelf(-0.09);
  return out;
}

/** The founder, Bhausaheb Vartak, in bronze: Gandhi cap, thick glasses, closed-neck coat. x looks at the gate. */
function statue(): Part[] {
  const metal = "#6d5230", light = "#80633b", dark = "#3a2b1a", y = 0.084, k = 0.105, p = (size: [number, number, number], at: [number, number, number], colour = metal, shape?: Part["shape"], taper?: [number, number]): Part => ({ size: [size[0] * k, size[1] * k, size[2] * k], at: [at[0] * k, y + at[1] * k, at[2] * k], colour, shape, taper });
  return [slab(-0.06, 0.06, 0, 0.012, -0.06, 0.06, "#8d8578"), slab(-0.046, 0.046, 0.012, 0.02, -0.046, 0.046, "#a39a8b"), slab(-0.035, 0.035, 0.02, 0.078, -0.035, 0.035, "#4a3a34"), slab(-0.041, 0.041, 0.078, 0.085, -0.041, 0.041, "#a39a8b"),
    p([0.15, 0.4, 0.15], [0, 0.2, 0.09]), p([0.15, 0.4, 0.15], [0.03, 0.2, -0.09]), p([0.3, 0.66, 0.46], [0, 0.6, 0], light, undefined, [0.82, 0.96]), p([0.02, 0.5, 0.02], [0.14, 0.62, 0], dark), p([0.17, 0.08, 0.2], [0, 0.95, 0], light), p([0.13, 0.42, 0.12], [0.03, 0.68, 0.28]), p([0.13, 0.3, 0.12], [0.06, 0.72, -0.28]), p([0.26, 0.1, 0.1], [0.15, 0.58, -0.22]), p([0.1, 0.02, 0.14], [0.27, 0.62, -0.2], light),
    p([0.24, 0.28, 0.24], [0.01, 1.1, 0], light, "ball"), p([0.03, 0.07, 0.09], [0.125, 1.12, 0.06], dark), p([0.03, 0.07, 0.09], [0.125, 1.12, -0.06], dark), p([0.02, 0.015, 0.05], [0.13, 1.13, 0], dark), p([0.3, 0.09, 0.22], [0, 1.225, 0], "#9a7b4d", undefined, [0.94, 0.62])];
}

/** The college building with its garden. From outside it is a whole building. Inside, the floors above are lifted off, so that the rooms can be seen from above. */
export class College {
  readonly group = new THREE.Group(); private readonly shells: THREE.Group[] = []; private readonly rooms: THREE.Group[] = []; private readonly panes: THREE.Mesh[] = []; private readonly roof = new THREE.Group(); private readonly cars: { car: THREE.Group; doors: THREE.Mesh[]; own: THREE.Mesh[] }[] = [];
  private readonly walkers: THREE.InstancedMesh; private readonly pendulum = new THREE.Group(); private readonly flask: THREE.Mesh; private readonly o = new THREE.Object3D();

  constructor(private readonly campus: Campus, private readonly game: Story) {
    const g = campus.ground; this.group.position.set(g.x, 0, g.z); this.group.rotation.y = -g.out; STOREYS.forEach((_, f) => this.floor(f)); this.garden(); this.top();
    for (const v of LIFTS) {
      const w = CAR.half - 0.006, d = CAR.deep - 0.004, car = new THREE.Group(), leaf = () => mesh([{ size: [0.004, 0.1, 0.039], at: [0, 0.05, 0], colour: "#aeb6ba" }, { size: [0.005, 0.03, 0.012], at: [0, 0.066, 0], colour: "#5e6b72" }], false);
      const own = [leaf(), leaf()], doors = [leaf(), leaf()]; car.add(mesh([slab(-d, d, 0.001, 0.005, -w, w, "#6b5f52"), slab(d - 0.004, d, 0.005, 0.1, -w, w, "#c2c8ca"), slab(-d, d, 0.005, 0.1, -w, -w + 0.004, "#b3babd"), slab(-d, d, 0.005, 0.1, w - 0.004, w, "#b3babd"), slab(d - 0.008, d - 0.004, 0.045, 0.047, -w * 0.8, w * 0.8, "#6d757a"), slab(-d + 0.004, -d + 0.02, 0.05, 0.075, w - 0.006, w - 0.004, "#1d2126")], false), ...own);
      own.forEach((m) => { m.position.x = -d - 0.003; }); car.position.set(CAR.u, 0, v); this.group.add(car, ...doors); this.cars.push({ car, doors, own });
    }
    this.walkers = new THREE.InstancedMesh(MODELS.person(), lit(), 10); this.walkers.frustumCulled = false; for (let i = 0; i < 10; i++) this.walkers.setColorAt(i, SHIRTS[i % SHIRTS.length]); this.group.add(this.walkers);
    // The two experiments: a pendulum that swings, and a flask that turns pink.
    const lab = (kind: RoomKind) => { const f = STOREYS.findIndex((s) => s.rooms.some((r) => r.kind === kind)); return { f, b: box(STOREYS[f].rooms.findIndex((r) => r.kind === kind)) }; }, ph = lab("physics"), ch = lab("chemistry");
    const at = (l: typeof ph, off: number) => new THREE.Vector3(l.b.u + off, l.f * HIGH + 0.035, l.b.v + l.b.toward * 0.025);
    const stand = mesh([{ size: [0.03, 0.003, 0.02], at: [0, 0.0015, 0], colour: PAINT.dark }, { size: [0.003, 0.062, 0.003], at: [-0.012, 0.031, 0], colour: PAINT.steel }, { size: [0.026, 0.003, 0.003], at: [0, 0.061, 0], colour: PAINT.steel }], false); stand.position.copy(at(ph, ph.b.back ? 0.08 : -0.08));
    this.pendulum.add(mesh([{ size: [0.0012, 0.044, 0.0012], at: [0, -0.022, 0], colour: "#f4f4f2" }, { size: [0.012, 0.012, 0.012], at: [0, -0.047, 0], colour: "#d9a520", shape: "ball" }], false)); this.pendulum.position.set(0.008, 0.06, 0); stand.add(this.pendulum); this.rooms[ph.f].add(stand);
    const rig = mesh([{ size: [0.03, 0.003, 0.02], at: [0, 0.0015, 0], colour: PAINT.dark }, { size: [0.003, 0.07, 0.003], at: [-0.013, 0.035, 0], colour: PAINT.steel }, { size: [0.004, 0.04, 0.004], at: [0.004, 0.05, 0], colour: "#dff1f5" }, { size: [0.018, 0.002, 0.002], at: [-0.004, 0.055, 0], colour: PAINT.steel }], false); rig.position.copy(at(ch, ch.b.back ? 0.08 : -0.08));
    this.flask = new THREE.Mesh(new THREE.ConeGeometry(0.0095, 0.02, 12), new THREE.MeshLambertMaterial({ color: "#eef6f7" })); this.flask.position.set(0.004, 0.013, 0); rig.add(this.flask); this.rooms[ch.f].add(rig);
  }

  private sign(text: string, w: number, h: number, paper: string, ink: string, u: number, y: number, v: number, turn: number, to: THREE.Group) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: board([{ text, size: 88 }], paper, ink, Math.round((120 * w) / h), 120) })); m.position.set(u, y, v); m.rotation.y = turn; to.add(m); }

  private floor(f: number) {
    const s = STOREYS[f], y = f * HIGH, shell = new THREE.Group(), inner = new THREE.Group(), rows = [box(0), box(1), box(2), box(3)].flatMap((b) => [b.v - 0.12, b.v + 0.06].map((v) => v + 0.03)), up = (p: Part): Part => ({ ...p, at: [p.at[0], p.at[1] + y, p.at[2]] });
    const sides = [wall(FRONT, -END, END, "v", f ? [...rows.slice(0, 4), -0.12, 0.12, ...rows.slice(4)] : rows, f ? undefined : 0), wall(BACK, -END, END, "v", rows), ...[-1, 1].map((k) => wall(k * END, FRONT, BACK, "u", [-0.24, -0.1, 0.11, 0.32, 0.46]))];
    const ground = [slab(FRONT, HALL[1], -0.008, 0.005, -END, END, PAINT.floor), slab(HALL[1], BACK, -0.008, 0.005, -END, -CORE, PAINT.floor), slab(HALL[1], BACK, -0.008, 0.005, CORE, END, PAINT.floor), slab(HALL[0], HALL[1], 0.005, 0.0056, -END, END, PAINT.hall), slab(FRONT, HALL[0], 0.005, 0.0056, -CORE, CORE, PAINT.hall)]; if (!f) ground.push(slab(HALL[1], BACK, -0.002, 0.003, -CORE, CORE, "#6b665e"));
    const outer: Part[] = [FRONT, BACK].flatMap((u, k) => { const o = k ? 1 : -1, spots = [box(0), box(1), box(2), box(3)].flatMap((b) => [b.v - 0.165, b.v + 0.015, b.v + 0.195]); return spots.map((v) => slab(u + o * 0.004, u + o * 0.018, 0, HIGH, v - 0.0045, v + 0.0045, "#f6f4ee")); });
    outer.push(slab(FRONT - 0.022, FRONT + 0.24, 0, HIGH, END + 0.006, END + 0.07, PAINT.band)); for (const v of [END + 0.026, END + 0.05]) outer.push(slab(FRONT - 0.0232, FRONT - 0.022, 0.06, 0.074, v - 0.006, v + 0.006, "#1f1b19")); for (const u of [-0.2, -0.12]) outer.push(slab(u - 0.006, u + 0.006, 0.06, 0.074, END + 0.07, END + 0.0712, "#1f1b19"));
    shell.add(mesh([...ground, ...outer, ...sides.flatMap((x) => x.solid)].map(up))); const pane = mesh(sides.flatMap((x) => x.glass).map(up), false); this.panes.push(pane); shell.add(pane);
    // Walls between the rooms come from the same list that stops the player.
    const parts: Part[] = []; for (const [v0, v1, u0, u1] of this.campus.blocks(f)) { if (Math.min(v1 - v0, u1 - u0) > WALL + 0.001 || Math.abs((u0 + u1) / 2 - FRONT) < 0.02 && v1 - v0 > 0.03 || (u0 + u1) / 2 > BACK - 0.01 || Math.abs(v0 + v1) / 2 > END - 0.01) continue; parts.push(slab(u0, u1, 0.005, HIGH - 0.005, v0, v1, PAINT.inside), slab(u0 - 0.0005, u1 + 0.0005, HIGH - 0.005, HIGH - 0.002, v0 - 0.0005, v1 + 0.0005, PAINT.cap), slab(u0 - 0.0006, u1 + 0.0006, 0.005, 0.03, v0 - 0.0006, v1 + 0.0006, "#b9c7bd")); }
    s.rooms.forEach((r, i) => { const b = box(i), hallSide = b.back ? HALL[1] : HALL[0], out = b.back ? -1 : 1; parts.push(...contents(b, r.kind, 0.005)); parts.push(slab(hallSide - 0.007, hallSide + 0.007, 0.094, HIGH - 0.004, b.door - 0.04, b.door + 0.04, PAINT.wood)); this.sign(r.name, 0.1, 0.0215, f === 2 && i === 1 ? "#ffc917" : "#24406e", f === 2 && i === 1 ? "#17181a" : "#ffffff", hallSide + out * 0.0085, y + 0.108, b.door, (out * Math.PI) / 2, inner); });
    // Stairs: up to the landing, round, and up again.
    if (f < STOREYS.length - 1) { for (let i = 0; i < 9; i++) { const h = ((i + 1) / 9) * HIGH * 0.5, u = HALL[1] + 0.012 + i * 0.034; parts.push(slab(u, u + 0.034, h - 0.012, h, STAIRS.v0 + 0.006, 0.148, "#b9ad99"), slab(u, u + 0.034, HIGH - h - 0.012 + HIGH / 18, HIGH - h + HIGH / 18, 0.152, STAIRS.v1 - 0.006, "#b9ad99")); } parts.push(slab(HALL[1] + 0.318, BACK - 0.006, HIGH / 2 - 0.012, HIGH / 2, STAIRS.v0 + 0.006, STAIRS.v1 - 0.006, "#b9ad99"), slab(HALL[1] + 0.02, HALL[1] + 0.318, 0.05, 0.053, 0.1485, 0.1515, PAINT.band)); }
    else parts.push(slab(HALL[1], HALL[1] + 0.004, 0.005, 0.045, STAIRS.v0, 0.15, PAINT.band));
    parts.push(slab(HALL[1] - 0.007, HALL[1] + 0.007, 0.1, HIGH - 0.004, -CORE, STAIRS.v0, "#d6cfc0"), slab(FRONT + 0.02, FRONT + 0.05, 0.018, 0.022, 0.12, 0.23, PAINT.wood), slab(FRONT + 0.02, FRONT + 0.05, 0.018, 0.022, -0.23, -0.12, PAINT.wood)); LIFTS.forEach((v, i) => this.sign(`Lift ${i + 1}`, 0.052, 0.0165, "#17181a", "#ffffff", HALL[1] - 0.0085, y + 0.112, v, -Math.PI / 2, inner)); this.sign(s.name, 0.15, 0.026, "#17708f", "#ffffff", HALL[1] - 0.009, y + 0.112, 0.15, -Math.PI / 2, inner);
    inner.add(mesh(parts.map(up)));
    // Other classes have their own students.
    const seats: { v: number; u: number; turn: number }[] = []; s.rooms.forEach((r, i) => { const b = box(i); if (r.kind !== "class" || (f === 2 && i === 1)) return; for (let k = 0; k < 16; k++) if (hash(k + i * 17, f + 3) < 0.55) seats.push({ ...seat(b, k), turn: (Math.PI / 2) * b.toward }); });
    const crowd = new THREE.InstancedMesh(MODELS.person(), lit(), seats.length); seats.forEach((p, i) => { this.o.position.set(p.u, y - 0.008, p.v); this.o.rotation.set(0, -p.turn, 0); this.o.scale.setScalar(PERSON * (0.94 + hash(i, f) * 0.1)); this.o.updateMatrix(); crowd.setMatrixAt(i, this.o.matrix); crowd.setColorAt(i, SHIRTS[Math.floor(hash(i, f + 9) * SHIRTS.length)]); }); crowd.frustumCulled = false; inner.add(crowd);
    this.shells.push(shell); this.rooms.push(inner); this.group.add(shell, inner);
  }

  private top() {
    const y = STOREYS.length * HIGH; this.roof.add(mesh([slab(FRONT - 0.01, BACK + 0.01, y - 0.004, y + 0.006, -END - 0.01, END + 0.01, "#cfc6b6"), ...[[FRONT - 0.012, FRONT, -END - 0.012, END + 0.012], [BACK, BACK + 0.012, -END - 0.012, END + 0.012], [FRONT, BACK, -END - 0.012, -END], [FRONT, BACK, END, END + 0.012]].map(([a, b, c, d]) => slab(a, b, y, y + 0.05, c, d, PAINT.band)), slab(FRONT - 0.022, FRONT + 0.24, y, y + 0.09, END + 0.006, END + 0.07, PAINT.band), slab(0.2, BACK, y, y + 0.08, -CORE, CORE, PAINT.pier), ...[-0.7, 0.75].map((v): Part => ({ size: [0.09, 0.07, 0.09], at: [0.35, y + 0.04, v], colour: "#2a2f36", shape: "wheel" }))]));
    this.sign(NAME.long, 1.5, 0.05, "#6b4a3d", "#ffffff", FRONT - 0.0135, y + 0.025, 0, -Math.PI / 2, this.roof);
    // Porch over the entrance.
    const porch = mesh([slab(FRONT - 0.16, FRONT, 0.118, 0.13, -0.16, 0.16, PAINT.band), ...[-0.14, 0.14].map((v) => slab(FRONT - 0.15, FRONT - 0.13, 0, 0.12, v - 0.01, v + 0.01, PAINT.pier)), slab(FRONT - 0.17, FRONT, 0, 0.0055, -0.17, 0.17, "#b9ad99")]); this.roof.add(porch); this.sign(NAME.short, 0.2, 0.05, "#24406e", "#ffffff", FRONT - 0.162, 0.157, 0, -Math.PI / 2, this.roof); this.group.add(this.roof);
  }

  private garden() {
    const r = this.campus.ground.r, lawn = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.003, 72).translate(0, 0.0005, 0), new THREE.MeshLambertMaterial({ color: "#86a85a" })); lawn.receiveShadow = true; const parts: Part[] = [slab(-r - 0.08, FRONT - 0.16, 0.001, 0.0035, -0.13, 0.13, "#cfc6b6"), slab(FRONT - 0.18, BACK + 0.12, 0.001, 0.0032, -END - 0.1, END + 0.1, "#c4bba9")];
    const disc = (rad: number, h: number, y: number, colour: string) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 36).translate(STATUE.u, y + h / 2, 0), new THREE.MeshLambertMaterial({ color: colour })); m.receiveShadow = true; this.group.add(m); };
    disc(0.3, 0.0025, 0.0012, "#cfc6b6"); disc(STATUE.r - 0.015, 0.014, 0, "#a39a8b"); disc(STATUE.r - 0.027, 0.016, 0, "#5f8f45");
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, d = STATUE.r - 0.045; parts.push({ size: [0.018, 0.016, 0.018], at: [STATUE.u + Math.cos(a) * d, 0.022, Math.sin(a) * d], colour: ["#e0533d", "#f2c14e", "#e7e3da"][i % 3], shape: "ball" }); }
    // Hedge all the way round, open at the gate.
    for (let i = 0; i < 110; i++) { const a = (i / 110) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.15) continue; parts.push({ size: [0.075, 0.04, 0.085], at: [Math.cos(a) * r, 0.02, Math.sin(a) * r], colour: i % 3 ? "#55803d" : "#618d46" }); }
    const tree = (u: number, v: number, k: number) => parts.push({ size: [0.016 * k, 0.12 * k, 0.016 * k], at: [u, 0.06 * k, v], colour: "#6d4d34" }, { size: [0.17 * k, 0.12 * k, 0.17 * k], at: [u, 0.17 * k, v], colour: "#5f8f45", shape: "ball" }, { size: [0.11 * k, 0.09 * k, 0.11 * k], at: [u + 0.04 * k, 0.23 * k, v + 0.02], colour: "#75a354", shape: "ball" }); [[-0.66, -0.62, 1.1], [-0.93, -0.7, 0.95], [-0.56, -1, 1.05], [-1.12, 0.6, 0.9], [-0.42, 1.24, 0.95], [-0.8, -0.98, 0.9]].forEach(([u, v, k]) => tree(u, v, k));
    // The flag, and benches along the path.
    parts.push(slab(-0.575, -0.565, 0, 0.42, 0.305, 0.315, "#e9e4da"), slab(-0.572, -0.568, 0.385, 0.407, 0.315, 0.415, "#f28c28"), slab(-0.572, -0.568, 0.363, 0.385, 0.315, 0.415, "#ffffff"), slab(-0.572, -0.568, 0.341, 0.363, 0.315, 0.415, "#2f8f46"), { size: [0.006, 0.012, 0.012], at: [-0.57, 0.374, 0.365], colour: "#1b3f8f", shape: "ball" }); for (const [u, v] of [[-0.6, -0.36], [-1.02, -0.4]]) parts.push(slab(u - 0.055, u + 0.055, 0.019, 0.023, v - 0.013, v + 0.013, PAINT.wood), slab(u - 0.045, u - 0.04, 0, 0.019, v - 0.01, v + 0.01, PAINT.steel), slab(u + 0.04, u + 0.045, 0, 0.019, v - 0.01, v + 0.01, PAINT.steel));
    const man = mesh(statue()); man.position.set(STATUE.u, 0.014, 0); man.rotation.y = Math.PI; this.group.add(lawn, mesh(parts), man); this.sign(NAME.founder, 0.066, 0.02, "#d8b45a", "#2a211c", STATUE.u - 0.0358, 0.066, 0, -Math.PI / 2, this.group); this.cricket();
    const gate = new THREE.Group(); gate.add(mesh([...[-0.19, 0.19].flatMap((v) => [slab(-0.022, 0.022, 0, 0.17, v - 0.022, v + 0.022, PAINT.wall), slab(-0.028, 0.028, 0.165, 0.178, v - 0.028, v + 0.028, PAINT.band)]), slab(-0.012, 0.012, 0.178, 0.236, -0.2, 0.2, "#24406e")])); gate.position.x = -r + 0.02; const front = new THREE.Group(); gate.add(front); this.sign(`${NAME.short}, ${NAME.town}`, 0.37, 0.048, "#24406e", "#ffffff", -0.0125, 0.207, 0, -Math.PI / 2, front); this.sign(`${NAME.short}, ${NAME.town}`, 0.37, 0.048, "#24406e", "#ffffff", 0.0125, 0.207, 0, Math.PI / 2, front); this.group.add(gate);
  }

  /** A game of cricket on the bare ground beside the garden. */
  private cricket() {
    const { u, v, r } = CRICKET, soil = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.002, 40).translate(u, 0.0025, v), new THREE.MeshLambertMaterial({ color: "#b07a4c" })); soil.receiveShadow = true; const stumps = [-1, 1].flatMap((k) => [-0.004, 0, 0.004].map((z) => slab(u + k * 0.13 - 0.001, u + k * 0.13 + 0.001, 0.003, 0.028, v + z - 0.001, v + z + 0.001, "#f3e2b8")));
    this.group.add(soil, mesh([slab(u - 0.15, u + 0.15, 0.002, 0.0042, v - 0.03, v + 0.03, "#c99a68"), slab(u - 0.106, u - 0.103, 0.0042, 0.0046, v - 0.03, v + 0.03, "#ffffff"), slab(u + 0.103, u + 0.106, 0.0042, 0.0046, v - 0.03, v + 0.03, "#ffffff"), ...stumps]));
    this.players = new THREE.InstancedMesh(MODELS.person(), lit(), 7); this.players.frustumCulled = false; this.players.castShadow = true; for (let i = 0; i < 7; i++) this.players.setColorAt(i, new THREE.Color(i ? "#2f62c4" : "#f4f4f2")); this.group.add(this.players);
    this.bat = mesh([{ size: [0.006, 0.026, 0.004], at: [0, -0.02, 0], colour: "#d9b77c" }]); this.bat.position.set(u + 0.112, 0.033, v + 0.016); this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.003, 1), new THREE.MeshLambertMaterial({ color: "#b3121d" })); this.group.add(this.bat, this.ball);
  }
  private players!: THREE.InstancedMesh; private bat!: THREE.Mesh; private ball!: THREE.Mesh;
  private playCricket(t: number) {
    const { u, v } = CRICKET, turnNo = Math.floor(t / 5), k = (t % 5) / 5, run = Math.min(1, k / 0.4), way = hash(turnNo, 3) * 2.2 - 1.1, fly = Math.max(0, Math.min(1, (k - 0.56) / 0.3)), field: [number, number][] = [[u + 0.112, v + 0.028], [u - 0.23 + run * 0.12, v - 0.018], [u + 0.2, v], [u - 0.02, v + 0.2], [u + 0.05, v - 0.19], [u - 0.14, v + 0.16], [u - 0.15, v - 0.15]];
    let near = 3, least = 9; const end = { u: u + 0.11 - Math.cos(way) * 0.27, v: v + Math.sin(way) * 0.21 }; for (let i = 3; i < 7; i++) { const d = Math.hypot(field[i][0] - end.u, field[i][1] - end.v); if (d < least) { least = d; near = i; } } field[near][0] += (end.u - field[near][0]) * fly * 0.85; field[near][1] += (end.v - field[near][1]) * fly * 0.85;
    field.forEach(([a, b], i) => { const moves = (i === 1 && k < 0.4) || (i === near && fly > 0 && fly < 1), face = i === 1 ? 0 : i === 0 ? Math.PI : Math.atan2(v - b, u + 0.1 - a); this.o.position.set(a, 0.003 + (moves ? Math.abs(Math.sin(t * 14)) * 0.003 : 0), b); this.o.rotation.set(0, -face, 0); this.o.scale.setScalar(PERSON); this.o.updateMatrix(); this.players.setMatrixAt(i, this.o.matrix); }); this.players.instanceMatrix.needsUpdate = true;
    const bowl = Math.max(0, Math.min(1, (k - 0.4) / 0.16)); if (fly > 0) this.ball.position.set(u + 0.11 + (end.u - u - 0.11) * fly, 0.012 + Math.sin(fly * Math.PI) * 0.07, v + (end.v - v) * fly); else this.ball.position.set(u - 0.1 + bowl * 0.21, 0.05 - bowl * 0.03, v); this.bat.rotation.z = k > 0.5 && k < 0.62 ? -1.9 * Math.sin(((k - 0.5) / 0.12) * Math.PI) : 0.25;
  }

  update(t: number, eyes: boolean) {
    const { campus: c, game } = this, near = Math.hypot(game.x - c.ground.x, game.z - c.ground.z) < 14; this.group.visible = near; if (!near) return; this.playCricket(t); const inside = game.indoors, f = c.floor;
    this.shells.forEach((s, i) => { s.visible = !inside || eyes || i <= f; this.panes[i].visible = !inside || i !== f; }); this.rooms.forEach((r, i) => { r.visible = inside && i === f; }); this.roof.visible = !inside || eyes;
    this.cars.forEach(({ car, doors, own }, i) => { const l = c.lifts[i], here = c.here(l) || (l.y === f && l.open > 0), k = here ? l.open : 0; car.visible = inside && l.y < f + 1 && l.y > f - 1; car.position.y = l.y * HIGH + 0.0005; own.forEach((m, n) => { m.position.z = (n ? 1 : -1) * (0.02 + l.open * 0.034); m.visible = l.y !== f || !here; }); doors.forEach((m, n) => { m.visible = inside; m.position.set(HALL[1] + 0.001, f * HIGH + 0.005, l.v + (n ? 1 : -1) * (0.02 + k * 0.036)); }); });
    this.walkers.visible = inside; if (inside) { const me = c.local(game); for (let i = 0; i < 10; i++) { const long = (END - 0.08) * 2, way = i % 2 ? 1 : -1, d = (hash(i, f) * long * 2 + t * (0.055 + hash(i, 5) * 0.03)) % long, v = way * (d - long / 2), u = way > 0 ? 0.062 + hash(i, 2) * 0.03 : 0.16 - hash(i, 2) * 0.025, close = Math.hypot(u - me.u, v - me.v) < 0.035, step = t * 6 + i; this.o.position.set(u, f * HIGH + 0.005 + Math.abs(Math.sin(step)) * 0.0014, v); this.o.rotation.set(0, (-way * Math.PI) / 2, 0); this.o.scale.setScalar(close ? 0 : PERSON * (0.92 + hash(i, 8) * 0.12)); this.o.updateMatrix(); this.walkers.setMatrixAt(i, this.o.matrix); } this.walkers.instanceMatrix.needsUpdate = true; }
    this.pendulum.rotation.z = Math.sin(t * (game.lab.long ? 2.6 : 4)) * 0.5; this.pendulum.scale.y = game.lab.long ? 1.12 : 0.75; const col = (this.flask.material as THREE.MeshLambertMaterial).color; col.lerp(new THREE.Color(game.lab.pink ? "#f58fb8" : "#eef6f7"), 0.05);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
