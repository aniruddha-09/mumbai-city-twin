import * as THREE from "three";
import type { IncidentKind, Scene } from "../sim/simulation";
import { build, MODELS, wheels, type Part } from "./models";

const SHIRTS = ["#e4572e", "#2e6fbb", "#f2b134", "#3a9d6e", "#ffffff", "#8e4a8b", "#e98aa0", "#5ab6c9"].map((c) => new THREE.Color(c));
const lit = new THREE.MeshLambertMaterial({ vertexColors: true });
const van = (body: string, stripe: string, long = 1.3): Part[] => [
  { size: [long, 0.42, 0.5], at: [0, 0.36, 0], colour: body }, { size: [long * 1.005, 0.1, 0.51], at: [0, 0.34, 0], colour: stripe }, { size: [long * 0.9, 0.2, 0.46], at: [-0.04, 0.66, 0], colour: "#26323a", taper: [0.88, 0.9] }, { size: [long * 0.78, 0.04, 0.4], at: [-0.06, 0.78, 0], colour: body }, ...wheels(long * 0.32, 0.22, 0.22),
];
const HELP: Partial<Record<IncidentKind, () => THREE.BufferGeometry>> = {
  fight: () => build(van("#f6f6f2", "#1f4fa3")), accident: () => build(van("#ffffff", "#d3222a", 1.4)),
  fire: () => build([...van("#d3222a", "#ffd23c", 1.9), { size: [1.3, 0.06, 0.16], at: [-0.1, 0.88, 0], colour: "#d9dde0" }]),
};
type Mover = (t: number, size: number) => void;
type Shown = { root: THREE.Group; help: THREE.Group | null; lamps: THREE.Mesh[]; move: Mover; at: THREE.Vector3; helpAt: THREE.Vector3; fresh: boolean; scene: Scene };

/** Small animated scenes that sit on the map wherever something is going on. */
export class Incidents {
  readonly group = new THREE.Group();
  private readonly shown = new Map<number, Shown>();

  show(scenes: Scene[]) {
    for (const [id, s] of this.shown) if (!scenes.some((x) => x.id === id && x.phase !== "over")) { this.group.remove(s.root); if (s.help) this.group.remove(s.help); this.shown.delete(id); }
    for (const s of scenes) {
      if (s.phase === "over") continue;
      const old = this.shown.get(s.id); if (old) { old.scene = s; continue; }
      const root = new THREE.Group(), move = STAGE[s.kind](root), make = HELP[s.kind], lamps: THREE.Mesh[] = []; let help: THREE.Group | null = null;
      if (make) { help = new THREE.Group(); help.add(new THREE.Mesh(make(), lit)); for (const [k, colour] of [["#2f6bff"], ["#ff2d2d"]].map(([c], i) => [i, c] as const)) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: colour })); lamp.position.set(0.12, 0.85, k ? 0.11 : -0.11); help.add(lamp); lamps.push(lamp); } help.visible = false; this.group.add(help); }
      this.group.add(root); this.shown.set(s.id, { root, help, lamps, move, at: new THREE.Vector3(s.x, 0, s.z), helpAt: new THREE.Vector3(), fresh: true, scene: s });
    }
  }

  update(t: number, dt: number, size: number) {
    const ease = Math.min(1, dt * 6);
    for (const v of this.shown.values()) {
      const s = v.scene; v.at.lerp(new THREE.Vector3(s.x, 0, s.z), ease); v.root.position.copy(v.at).setY(0.02); v.root.rotation.y = -s.angle; v.root.scale.setScalar(size); v.move(t, size);
      if (v.help) {
        v.help.visible = !!s.help;
        if (s.help) { const to = new THREE.Vector3(s.help[0], 0.02, s.help[1]); if (v.fresh) { v.helpAt.copy(to); v.fresh = false; } v.helpAt.lerp(to, ease); v.help.position.copy(v.helpAt); if (s.phase === "working") v.help.position.copy(v.at).add(new THREE.Vector3(Math.cos(s.angle), 0, Math.sin(s.angle)).multiplyScalar(size * 3)); v.help.rotation.y = -s.help[2]; v.help.scale.setScalar(size); v.lamps.forEach((l, i) => { l.visible = Math.floor(t * 5) % 2 === i; }); }
      }
    }
  }
}

/** A handful of people that can each be placed anew in every frame. */
function people(root: THREE.Group, n: number, model: () => THREE.BufferGeometry = MODELS.person) {
  const m = new THREE.InstancedMesh(model(), lit, n), o = new THREE.Object3D(); m.frustumCulled = false; m.castShadow = true; root.add(m);
  for (let i = 0; i < n; i++) m.setColorAt(i, SHIRTS[(i * 5 + 2) % SHIRTS.length]);
  return { put(i: number, x: number, y: number, z: number, turn: number, lean = 0) { o.position.set(x, y, z); o.rotation.set(0, turn, lean, "YXZ"); o.scale.setScalar(0.62); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }, done() { m.instanceMatrix.needsUpdate = true; } };
}
function add(root: THREE.Group, parts: Part[], x = 0, z = 0, turn = 0, tint?: string) { const m = new THREE.Mesh(build(parts), tint ? new THREE.MeshLambertMaterial({ vertexColors: true, color: tint }) : lit); m.position.set(x, 0, z); m.rotation.y = turn; m.castShadow = true; root.add(m); return m; }
const cone = (x: number, z: number): Part[] => [{ size: [0.2, 0.04, 0.2], at: [x, 0.02, z], colour: "#e4572e" }, { size: [0.14, 0.3, 0.14], at: [x, 0.18, z], colour: "#ff7a2f", taper: [0.25, 0.25] }];
function smoke(root: THREE.Group, x: number, y: number, z: number, colour: string, n: number, rise: number, wide: number) {
  const puffs = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ color: colour, transparent: true, depthWrite: false })); root.add(m); return m; });
  return (t: number) => puffs.forEach((p, i) => { const a = (t * 0.28 + i / n) % 1; p.position.set(x + Math.sin(i * 9 + a * 3) * wide * a + a * wide, y + a * rise, z + Math.cos(i * 7) * wide * a); p.scale.setScalar(0.25 + a * wide * 1.6); (p.material as THREE.MeshLambertMaterial).opacity = 0.75 * (1 - a); });
}

const STAGE: Record<IncidentKind, (root: THREE.Group) => Mover> = {
  fight(root) {
    const fighters = people(root, 12, MODELS.fighter), crowd = people(root, 30), dust = smoke(root, 0, 0, 0, "#cbb68f", 7, 0.7, 0.8);
    return (t) => {
      // Six pairs shove each other. Everyone else stands around and shouts.
      for (let i = 0; i < 12; i++) {
        const pair = i >> 1, side = i % 2 ? 1 : -1, a = pair * 2.4, r = pair ? 0.62 : 0, turn = a + Math.sin(t * 1.3 + pair) * 0.7, push = Math.max(0, Math.sin(t * 6.5 + pair * 2 + (side > 0 ? Math.PI : 0))), gap = 0.24 - push * 0.13;
        fighters.put(i, Math.cos(a) * r + Math.cos(turn) * side * gap, Math.abs(Math.sin(t * 7 + i)) * 0.06, Math.sin(a) * r - Math.sin(turn) * side * gap, side > 0 ? turn + Math.PI : turn, -push * 0.5);
      }
      for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 1.25 + (i % 5) * 0.17; crowd.put(i, Math.cos(a) * r, Math.max(0, Math.sin(t * 4 + i * 1.7)) * 0.09, Math.sin(a) * r, Math.PI - a); }
      fighters.done(); crowd.done(); dust(t);
    };
  },
  accident(root) {
    const a = new THREE.Mesh(MODELS.car(), new THREE.MeshLambertMaterial({ vertexColors: true, color: "#2c6cb5" })), b = new THREE.Mesh(MODELS.taxi(), lit); a.position.set(-0.42, 0, 0.08); a.rotation.y = 0.5; b.position.set(0.44, 0.03, -0.12); b.rotation.set(0, 2.3, 0.08); root.add(a, b);
    add(root, [...cone(-1.3, 0.3), ...cone(-1.3, -0.3), ...cone(1.4, 0.3), ...cone(1.4, -0.3)]); const crowd = people(root, 14), puff = smoke(root, 0, 0.4, 0, "#8b8f92", 6, 1.7, 0.5);
    return (t) => { for (let i = 0; i < 14; i++) { const s = i * 0.45, r = 1.15 + (i % 3) * 0.16; crowd.put(i, Math.cos(s) * r, 0, Math.sin(s) * r, Math.PI - s + Math.sin(t + i) * 0.2); } crowd.done(); puff(t); };
  },
  fire(root) {
    add(root, [{ size: [1.3, 1.7, 1.1], at: [0, 0.85, -1.5], colour: "#8d7f72" }, ...[0.45, 0.95, 1.4].flatMap((y): Part[] => [-0.4, 0, 0.4].map((x) => ({ size: [0.22, 0.26, 0.06], at: [x, y, -0.94], colour: "#2a1a12" }) as Part))]);
    const flames = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.75, 7).translate(0, 0.33, 0), new THREE.MeshBasicMaterial({ color: ["#ff5a1f", "#ffb01f", "#ff8420", "#ffd95a"][i % 4] })); m.position.set(((i * 0.618) % 1) * 1.2 - 0.6, i < 7 ? [0.35, 0.85, 1.3][i % 3] : 1.65, i < 7 ? -0.92 : -1.95 + ((i * 0.37) % 1) * 0.9); root.add(m); return m; });
    const crowd = people(root, 20), dark = smoke(root, 0, 2.1, -1.5, "#35322f", 11, 5, 1.1);
    return (t) => { flames.forEach((f, i) => { const k = 0.7 + 0.45 * Math.sin(t * 9 + i * 2.1) + 0.2 * Math.sin(t * 17 + i); f.scale.set(0.8 + k * 0.3, Math.max(0.3, k) * 1.2, 0.8 + k * 0.3); f.rotation.z = Math.sin(t * 5 + i) * 0.18; }); for (let i = 0; i < 20; i++) crowd.put(i, -1.7 + (i % 10) * 0.37, Math.max(0, Math.sin(t * 3 + i)) * 0.04, 1 + (i > 9 ? 0.35 : 0) + Math.sin(i * 5) * 0.08, Math.PI / 2); crowd.done(); dark(t); };
  },
  march(root) {
    const crowd = people(root, 72), boards = new THREE.Group(); root.add(boards);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(build([{ size: [0.03, 0.75, 0.03], at: [0, 0.75, 0], colour: "#8a6a45" }, { size: [0.04, 0.3, 0.44], at: [0, 1.15, 0], colour: i % 3 ? "#ffffff" : "#ffc917" }]), lit); m.position.set(2.7 - i * 0.65, 0, ((i * 0.618) % 1) * 0.9 - 0.45); boards.add(m); }
    add(root, [{ size: [0.04, 0.34, 1.5], at: [3.25, 0.62, 0], colour: "#d3222a" }]);
    return (t) => { for (let i = 0; i < 72; i++) { const row = Math.floor(i / 4); crowd.put(i, 3 - row * 0.34 + Math.sin(i * 7) * 0.07, Math.abs(Math.sin(t * 5 + i * 1.3)) * 0.05, (i % 4) * 0.33 - 0.5 + Math.sin(i * 3) * 0.06, 0); } crowd.done(); boards.children.forEach((b, i) => { b.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.09; b.rotation.x = Math.sin(t * 2 + i) * 0.1; }); };
  },
  roadworks(root) {
    const bar = (x: number): Part[] => [...[-0.5, -0.25, 0, 0.25, 0.5].map((z, i): Part => ({ size: [0.05, 0.16, 0.25], at: [x, 0.36, z], colour: i % 2 ? "#ffffff" : "#d3222a" })), { size: [0.05, 0.36, 0.05], at: [x, 0.18, -0.55], colour: "#444" }, { size: [0.05, 0.36, 0.05], at: [x, 0.18, 0.55], colour: "#444" }];
    add(root, [...bar(-1.9), ...bar(1.9), { size: [1.5, 0.03, 0.7], at: [-0.5, 0.02, 0], colour: "#4a3524" }, { size: [0.6, 0.34, 0.5], at: [-1.4, 0.17, 0.75], colour: "#8a6846", taper: [0.2, 0.2] }, { size: [0.8, 0.2, 0.62], at: [0.95, 0.12, 0], colour: "#25272a" }, { size: [0.6, 0.34, 0.5], at: [1, 0.42, 0], colour: "#ffc314" }, { size: [0.28, 0.32, 0.3], at: [0.82, 0.72, 0.08], colour: "#26323a" }, ...cone(-1.5, -0.6), ...cone(0.2, -0.6)]);
    const arm = new THREE.Group(); arm.position.set(0.7, 0.5, 0); arm.add(new THREE.Mesh(build([{ size: [0.75, 0.1, 0.1], at: [-0.35, 0.2, 0], colour: "#ffc314" }, { size: [0.1, 0.55, 0.1], at: [-0.72, 0, 0], colour: "#ffc314" }, { size: [0.22, 0.16, 0.26], at: [-0.76, -0.3, 0], colour: "#3a3d41" }]), lit)); root.add(arm);
    const crew = people(root, 5); return (t) => { arm.rotation.z = Math.sin(t * 1.4) * 0.35; arm.rotation.y = Math.sin(t * 0.7) * 0.4; for (let i = 0; i < 5; i++) crew.put(i, -1 + i * 0.35, 0, i % 2 ? 0.62 : -0.62, i, -Math.max(0, Math.sin(t * 3 + i)) * 0.35); crew.done(); };
  },
  breakdown(root) {
    const sign = add(root, [{ size: [0.05, 0.9, 0.9], at: [0, 1.7, 0], colour: "#ffc314", taper: [1, 0.05] }, { size: [0.07, 0.34, 0.09], at: [0, 1.62, 0], colour: "#17181a" }, { size: [0.07, 0.08, 0.09], at: [0, 1.36, 0], colour: "#17181a" }]), crew = people(root, 8), puff = smoke(root, 0, 0.6, 0, "#6c6f72", 6, 1.5, 0.5);
    return (t) => { sign.position.y = Math.sin(t * 3) * 0.1; sign.rotation.y = t; for (let i = 0; i < 8; i++) crew.put(i, -1 + i * 0.28, 0, i % 2 ? 0.75 : -0.75, i % 2 ? Math.PI / 2 : -Math.PI / 2, -Math.max(0, Math.sin(t * 3 + i)) * 0.3); crew.done(); puff(t); };
  },
};
