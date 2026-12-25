import * as THREE from "three";
import { OURS } from "../data/gangs";
import type { Brawl } from "../game/brawl";
import { onGround } from "../game/brawl";
import { Battle, POLE, Revenge } from "../game/battle";
import type { Matter } from "../game/matter";
import { Visarjan } from "../game/visarjan";
import { BeachView } from "./beach";
import { build, wheels, type Part } from "./models";
import { board, CAR, twoSided } from "./street";

const MOST = 60, SPLATS = 40, DROPS = 12, RINGS = 14;
const jeep: Part[] = [
  { size: [1.2, 0.3, 0.52], at: [0, 0.32, 0], colour: "#f4f4f0" }, { size: [1.21, 0.08, 0.53], at: [0, 0.33, 0], colour: "#1f3f9a" }, { size: [1.21, 0.035, 0.53], at: [0, 0.39, 0], colour: "#e0b02a" }, { size: [0.78, 0.24, 0.48], at: [-0.14, 0.59, 0], colour: "#1f282e", taper: [0.88, 0.92] }, { size: [0.7, 0.04, 0.44], at: [-0.14, 0.73, 0], colour: "#f4f4f0" },
  ...[0.17, -0.17].map((z): Part => ({ size: [0.03, 0.09, 0.1], at: [0.6, 0.34, z], colour: "#fff6cf" })), { size: [0.06, 0.12, 0.56], at: [0.62, 0.2, 0], colour: "#34383d" }, ...wheels(0.36, 0.23, 0.25),
];
const clean = (g: THREE.Object3D) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } });

/** What any fight needs apart from people: what is thrown, what is left of it on the ground, a lamp, and a red ring where the leader is about to hit. */
export class BrawlView {
  readonly group = new THREE.Group(); private readonly fruit: THREE.InstancedMesh; private readonly splats: THREE.InstancedMesh; private readonly lamp = new THREE.PointLight("#ffe6bd", 0, 2.6, 1.1); private readonly ring: THREE.Mesh; private readonly fill: THREE.Mesh; private readonly o = new THREE.Object3D(); private readonly paint: THREE.Color[];
  constructor(private readonly brawl: Brawl, private readonly at: { x: number; z: number }) {
    this.paint = brawl.rules.ammo.colours.map((c) => new THREE.Color(c)); const many = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ emissive: "#33291c" }), n); m.frustumCulled = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, this.paint[0]); this.group.add(m); return m; };
    this.fruit = many(new THREE.IcosahedronGeometry(0.0062, 1), MOST); this.splats = many(new THREE.CylinderGeometry(0.016, 0.016, 0.0006, 9), SPLATS);
    const red = (g: THREE.BufferGeometry, opacity: number) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff2a2a", transparent: true, opacity, depthWrite: false })); m.visible = false; m.renderOrder = 9; this.group.add(m); return m; };
    this.ring = red(new THREE.RingGeometry(0.93, 1, 40), 0.95); this.fill = red(new THREE.CircleGeometry(1, 40), 0.4); this.group.add(this.lamp);
  }
  update(t: number) {
    const { brawl: b, o } = this, size = b.rules.ammo.size; this.lamp.position.set(this.at.x, 0.62, this.at.z); this.lamp.intensity = 0.75;
    this.fruit.count = Math.min(MOST, b.fruit.length); b.fruit.slice(0, MOST).forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.rotation.set(t * 9, t * 7, 0); const odd = f.kind === 1, big = size * (f.kind === 3 ? 1.7 : 1); o.scale.set(odd ? size * 1.8 : big, odd ? size * 0.7 : big, big); o.updateMatrix(); this.fruit.setMatrixAt(i, o.matrix); this.fruit.setColorAt(i, this.paint[f.kind]); });
    this.splats.count = b.splats.length; b.splats.forEach((f, i) => { o.position.set(f.x, 0.0052 + i * 0.00002, f.z); o.rotation.set(0, i, 0); const s = Math.min(1, 0.4 + f.age * 6) * size; o.scale.set(s, 1, s * 0.8); o.updateMatrix(); this.splats.setMatrixAt(i, o.matrix); this.splats.setColorAt(i, this.paint[f.kind]); });
    for (const k of [this.fruit, this.splats]) { k.instanceMatrix.needsUpdate = true; k.instanceColor!.needsUpdate = true; }
    const d = b.danger; this.ring.visible = this.fill.visible = !!d; if (d) { this.ring.position.set(d.x, 0.0062, d.z); this.fill.position.set(d.x, 0.0064, d.z); this.ring.scale.setScalar(d.r); this.fill.scale.setScalar(d.r * Math.max(0.05, d.k)); }
  }
  dispose() { clean(this.group); }
}

/** The matter: the fight at the back road, and the police. */
export class MatterView {
  readonly group = new THREE.Group(); private fight: BrawlView | null = null; private readonly car = new THREE.Group(); private readonly lights: THREE.Mesh[]; private readonly glow: THREE.PointLight; private readonly red = new THREE.Color("#ff2a2a"); private readonly blue = new THREE.Color("#3a62ff");
  constructor() {
    const body = new THREE.Mesh(build(jeep), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#1c1c20" })); body.castShadow = true; body.scale.setScalar(CAR); this.car.add(body);
    this.lights = [0.011, -0.011].map((z, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.008, 0.018), new THREE.MeshBasicMaterial({ color: i ? "#ff2a2a" : "#3a62ff" })); m.position.set(-0.014, 0.079, z); this.car.add(m); return m; });
    for (const s of [1, -1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.013), new THREE.MeshBasicMaterial({ map: board([{ text: "POLICE", size: 100 }], "#1f3f9a", "#ffffff", 460, 120, "#1f3f9a") })); sign.position.set(-0.01, 0.027, s * 0.0272); if (s < 0) sign.rotation.y = Math.PI; this.car.add(sign); }
    this.glow = new THREE.PointLight("#3a62ff", 0, 1.6, 1.3); this.glow.position.set(0, 0.13, 0); this.car.add(this.glow); this.car.position.set(900, 0, 900); this.group.add(this.car);
  }
  update(m: Matter | null, t: number) {
    if (!m) return; const j = m.jeep; if (j) { const on = Math.floor(t * 7) % 2; this.car.position.set(j.x, 0.003, j.z); this.car.rotation.y = -j.heading; this.lights.forEach((l, i) => { l.scale.setScalar(on === i ? 1.35 : 0.8); }); this.glow.color.copy(on ? this.red : this.blue); this.glow.intensity = 0.3; }
    if (!this.fight) { this.fight = new BrawlView(m.brawl, onGround(m.ground, -0.15, 0)); this.group.add(this.fight.group); } this.fight.update(t);
  }
  dispose() { clean(this.group); }
}

const cart = (colours: string[], big: number): Part[] => [{ size: [0.07, 0.006, 0.12], at: [0, 0.03, 0], colour: "#8a5a34" }, { size: [0.066, 0.012, 0.116], at: [0, 0.022, 0], colour: "#17708f" }, ...[[-0.025, 0.045], [0.025, 0.045], [-0.025, -0.045], [0.025, -0.045]].map(([x, z]): Part => ({ size: [0.026, 0.026, 0.004], at: [x, 0.013, z * 1.15], colour: "#1c1c1e", shape: "wheel" })), ...Array.from({ length: 24 }, (_, i): Part => ({ size: [0.0125 * big, 0.0125 * big, 0.0125 * big], at: [-0.024 + (i % 4) * 0.016, 0.039 + (i % 3 === 1 ? 0.004 : 0), -0.05 + Math.floor(i / 4) * 0.02], colour: colours[Math.floor(i / 5) % colours.length], shape: "ball" })), ...[0.055, -0.055].map((z): Part => ({ size: [0.003, 0.1, 0.003], at: [0.032, 0.08, z], colour: "#5b6167" })), { size: [0.09, 0.004, 0.14], at: [0, 0.13, 0], colour: "#f2b134" }];
/** A fight for an area: the ground with its flag, or the road in front of Siddhivinayak with water balloons from the terrace. */
export class BattleView {
  readonly group = new THREE.Group(); private readonly fight: BrawlView; private readonly flags: THREE.Group[] = []; private readonly balloons: THREE.InstancedMesh; private readonly rings: THREE.InstancedMesh; private readonly aim = new THREE.Group(); private readonly o = new THREE.Object3D();
  private readonly beach: BeachView | null = null;
  constructor(private readonly battle: Battle) {
    const { ground: g, brawl: b, gang } = battle, home = battle instanceof Revenge, beach = battle instanceof Visarjan; if (beach) { this.beach = new BeachView(battle); this.group.add(this.beach.group); } this.fight = new BrawlView(b, home ? b.place.middle : onGround(g, -0.12, 0)); this.group.add(this.fight.group);
    const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true }), put = (parts: Part[], at: { x: number; z: number }, turn = 0, size = 1) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = true; m.position.set(at.x, 0, at.z); m.rotation.y = turn; m.scale.setScalar(size); this.group.add(m); return m; };
    if (b.place.cart) put(cart(b.rules.ammo.colours, Math.min(1.3, b.rules.ammo.size)), b.place.cart, -g.out + 0.5, 1.15);
    if (!home && !beach) {
      const land = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r, 0.004, 48).translate(0, 0.002, 0), new THREE.MeshLambertMaterial({ color: "#a99a80" })); land.receiveShadow = true; land.position.set(g.x, 0, g.z); this.group.add(land);
      // A wall around the back in the colour of whoever holds the ground, tyres, crates and floodlights.
      const wall: Part[] = []; for (let i = 0; i < 19; i++) { const a = -1.95 + i * 0.2166, x = Math.cos(a) * (g.r + 0.01), z = Math.sin(a) * (g.r + 0.01); wall.push({ size: [0.012, 0.075, 0.142], at: [x, 0.0375, z], turn: -a, colour: i % 3 === 1 ? gang.colour : "#d8cdb8" }, { size: [0.018, 0.006, 0.146], at: [x, 0.078, z], turn: -a, colour: "#8a4a35" }); }
      for (const [f, s, n] of [[0.5, -0.12, 3], [0.47, -0.05, 2], [-0.1, 0.55, 3], [-0.18, -0.54, 2]]) for (let i = 0; i < n; i++) wall.push({ size: [0.036, 0.011, 0.036], at: [f, 0.0095 + i * 0.011, s], colour: i % 2 ? "#26272b" : "#33353a", shape: "ball" }); for (const [f, s] of [[0.52, 0.12], [0.53, 0.165]]) wall.push({ size: [0.038, 0.034, 0.038], at: [f, 0.02, s], colour: "#a8743f" });
      for (const s of [0.42, -0.42]) wall.push({ size: [0.008, 0.42, 0.008], at: [0.42, 0.21, s], colour: "#5b6167" }, { size: [0.014, 0.05, 0.09], at: [0.412, 0.42, s], colour: "#fffbe0" }); wall.push({ size: [0.006, 0.36, 0.006], at: [POLE.f, 0.18, POLE.side], colour: "#c9d0d3" }, { size: [0.045, 0.012, 0.045], at: [POLE.f, 0.008, POLE.side], colour: "#8d9499" }); put(wall, g, -g.out);
      const p = onGround(g, POLE.f, POLE.side); for (const [text, paper, ink] of [[gang.leader.toUpperCase(), gang.colour, "#ffffff"], [OURS.flag, OURS.colour, "#17181a"]]) { const f = new THREE.Group(), cloth = twoSided(board([{ text, size: 104 }], paper, ink, 480, 280, ink), 0.15, 0.0875); cloth.position.x = 0.08; f.add(cloth); f.position.set(p.x, 0, p.z); f.rotation.y = -g.out - Math.PI / 2; this.flags.push(f); this.group.add(f); }
    }
    const many = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(["#e8322a", "#2f8fe0", "#f2c52e", "#3fae5a", "#d64fb0"][i % 5])); this.group.add(m); return m; };
    this.balloons = many(new THREE.IcosahedronGeometry(0.011, 2), new THREE.MeshLambertMaterial({ emissive: "#222222" }), DROPS); this.rings = many(new THREE.RingGeometry(0.45, 1, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.55, depthWrite: false }), RINGS); this.rings.instanceColor = null;
    const mark = (r0: number, r1: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd23c", transparent: true, opacity: 0.95, depthTest: false })); m.renderOrder = 20; this.aim.add(m); }; mark(0.078, 0.087); mark(0, 0.009); this.aim.visible = false; this.group.add(this.aim);
  }
  update(t: number) {
    const { battle: b, o } = this; this.fight.update(t); this.beach?.update(t);
    this.flags.forEach((f, i) => { const k = i ? Math.max(0, b.flag * 2 - 1) : 1 - Math.min(1, b.flag * 2); f.visible = k > 0.02; f.position.y = 0.05 + k * 0.265; f.children[0].rotation.y = Math.sin(t * 3) * 0.16; });
    if (!(b instanceof Revenge)) return; this.aim.visible = b.phase === "roof"; this.aim.position.set(b.aim.x, 0.007, b.aim.z); this.balloons.count = Math.min(DROPS, b.balloons.length); b.balloons.slice(0, DROPS).forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(t * 4, 0, t * 5); o.scale.set(1, 1.25, 1); o.updateMatrix(); this.balloons.setMatrixAt(i, o.matrix); }); this.balloons.instanceMatrix.needsUpdate = true;
    this.rings.count = b.splashes.length; b.splashes.forEach((s, i) => { o.position.set(s.x, 0.0058 + i * 0.00003, s.z); o.rotation.set(0, 0, 0); const k = s.age < 1.4 ? 0.02 + Math.min(1, s.age * 5) * 0.075 * (1 - Math.max(0, s.age - 0.9) * 2) : 0; o.scale.set(Math.max(0, k), 1, Math.max(0, k)); o.updateMatrix(); this.rings.setMatrixAt(i, o.matrix); }); this.rings.instanceMatrix.needsUpdate = true;
  }
  dispose() { clean(this.group); }
}
