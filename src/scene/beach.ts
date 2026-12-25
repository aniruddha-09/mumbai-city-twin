import * as THREE from "three";
import { gangOf, OURS } from "../data/gangs";
import { SHORE, TRUCK, type Visarjan } from "../game/visarjan";
import { build, wheels, type Part } from "./models";
import { murti } from "./society";
import { board, PERSON, twoSided } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const truck: Part[] = [{ size: [0.2, 0.016, 0.11], at: [0, 0.034, 0], colour: "#c4181f" }, { size: [0.206, 0.006, 0.116], at: [0, 0.044, 0], colour: "#f0b323" }, { size: [0.05, 0.06, 0.1], at: [-0.13, 0.05, 0], colour: "#f29a2e" }, { size: [0.004, 0.024, 0.086], at: [-0.156, 0.062, 0], colour: "#1f282e" }, ...wheels(0.075, 0.05, 0.028), ...[-0.054, 0.054].flatMap((z) => Array.from({ length: 9 }, (_, i): Part => ({ size: [0.012, 0.012, 0.012], at: [-0.088 + i * 0.022, 0.05, z], colour: i % 2 ? "#f2920f" : "#ffd23c", shape: "ball" })))];
const drum: Part[] = [{ size: [0.3, 0.3, 0.42], at: [0.26, 0.56, 0], colour: "#c98a3a", shape: "ball" }, { size: [0.26, 0.26, 0.45], at: [0.26, 0.56, 0], colour: "#f4ecd8", shape: "ball" }];
type Someone = { colour: string; /** During the fight, and at the water. */ a: [number, number]; b: [number, number]; drum: boolean };

/** Aksa beach on the last evening: the sand, the sea, the truck with Bappa, and everybody who came. x looks at the water. */
export class BeachView {
  readonly group = new THREE.Group(); private readonly idol = new THREE.Group(); private readonly people: Someone[] = []; private readonly shirts: THREE.InstancedMesh; private readonly skins: THREE.InstancedMesh; private readonly drums: THREE.InstancedMesh; private readonly petals: THREE.InstancedMesh; private readonly foam: THREE.Mesh[] = []; private readonly rings: THREE.Mesh[] = []; private readonly o = new THREE.Object3D(); private gone = 0; private last = 0;
  constructor(private readonly game: Visarjan) {
    const { ground: g, party } = game; this.group.position.set(g.x, 0, g.z); this.group.rotation.y = -g.out;
    const sheet = (x0: number, x1: number, wide: number, y: number, colour: string, opacity = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, wide).rotateX(-Math.PI / 2), opacity < 1 ? new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: colour })); m.position.set((x0 + x1) / 2, y, 0); m.receiveShadow = opacity === 1; this.group.add(m); return m; };
    sheet(-0.6, SHORE + 0.04, 6, 0.0022, "#dcc494"); sheet(SHORE - 0.05, SHORE + 0.05, 6, 0.0026, "#b89c6c"); sheet(SHORE, 9, 16, 0.0036, "#2f7f93"); for (let i = 0; i < 4; i++) this.foam.push(sheet(0, 0.02 + i * 0.006, 6, 0.0044 + i * 0.0002, "#f4fbff", 0.75));
    const put = (parts: Part[], to: THREE.Object3D) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = true; to.add(m); return m; };
    const car = new THREE.Group(); car.position.set(TRUCK.f - 0.02, 0.004, TRUCK.side); put(truck, car); this.group.add(car);
    const bappa = put(murti(), this.idol); bappa.rotation.y = -Math.PI / 2; const halo = new THREE.PointLight("#ffd28a", 0.12, 1.2, 1.4); halo.position.set(-0.08, 0.14, 0); this.idol.add(halo); this.group.add(this.idol);
    for (const s of [-1, 1]) { const flag = twoSided(board([{ text: s < 0 ? "गणपती बाप्पा मोरया" : OURS.flag, size: 92 }], "#f07a1a", "#fff6d8", 760, 190, "#fff6d8"), 0.2, 0.05); flag.position.set(SHORE - 0.1, 0.19, TRUCK.side + s * 0.42); flag.rotation.y = -Math.PI / 2; this.group.add(flag); put([{ size: [0.005, 0.22, 0.005], at: [SHORE - 0.098, 0.11, TRUCK.side + s * 0.42 - 0.1], colour: "#5b6167" }, { size: [0.005, 0.22, 0.005], at: [SHORE - 0.098, 0.11, TRUCK.side + s * 0.42 + 0.1], colour: "#5b6167" }], this.group); }
    const lamp = new THREE.PointLight("#ffe2b0", 0.5, 3, 1.1); lamp.position.set(-0.1, 0.6, 0.1); this.group.add(lamp);
    this.fill(); const n = Math.max(1, this.people.length), many = (parts: Part[], paint: boolean, count = n) => { const m = new THREE.InstancedMesh(build(parts), lit(), count); m.frustumCulled = false; m.castShadow = true; if (paint) this.people.forEach((p, i) => m.setColorAt(i, new THREE.Color(p.colour))); this.group.add(m); return m; };
    this.shirts = many([{ size: [0.23, 0.45, 0.42], at: [0, 0.68, 0], colour: "#ffffff" }, { size: [0.1, 0.36, 0.1], at: [0.02, 1.08, 0.27], colour: "#ffffff" }, { size: [0.1, 0.36, 0.1], at: [0.02, 1.08, -0.27], colour: "#ffffff" }], true);
    this.skins = many([{ size: [0.15, 0.46, 0.3], at: [0, 0.23, 0], colour: "#34383d" }, { size: [0.24, 0.27, 0.24], at: [0.01, 1.07, 0], colour: "#8a5a3c", shape: "ball" }, { size: [0.26, 0.17, 0.27], at: [-0.025, 1.155, 0], colour: "#17120f", shape: "ball" }, { size: [0.09, 0.14, 0.09], at: [0.02, 1.32, 0.27], colour: "#8a5a3c" }, { size: [0.09, 0.14, 0.09], at: [0.02, 1.32, -0.27], colour: "#8a5a3c" }], false);
    this.drums = many(drum, false); this.petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.009, 0.007), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), party.flowers ? 260 : 1); this.petals.frustumCulled = false; for (let i = 0; i < this.petals.count; i++) this.petals.setColorAt(i, new THREE.Color(["#ff8a1f", "#ffd23c", "#e8322a", "#ff7ab0"][i % 4])); this.petals.visible = party.flowers; this.group.add(this.petals);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#dff4ff", transparent: true, opacity: 0.6, depthWrite: false })); r.visible = false; this.rings.push(r); this.group.add(r); }
  }
  /** Everybody who was helped sends people, in their own colour. */
  private fill() {
    const { party } = this.game, c = party.crowd, colours = [...Array(c.ours).fill(OURS.colour), ...Array(c.students).fill("#4fa3e0"), ...Array(c.office).fill("#e6e2d6"), ...c.guests.flatMap((g) => Array(g.count).fill(gangOf(g.id).colour))] as string[], drums = party.dhol ? 12 : 0;
    // Mixed, so that no colour stands alone.
    const mixed = colours.map((colour, i) => ({ colour, k: (i * 7919) % 101 })).sort((a, b) => a.k - b.k).map((x) => x.colour);
    [...Array(drums).fill("#ffffff"), ...mixed].forEach((colour, i) => {
      const d = i < drums, j = i - drums, row = Math.floor(j / 26), at = -1.25 + (((j % 26) + (row % 2) * 0.5) / 26) * 2.5 + ((j * 13) % 7) * 0.004, a: [number, number] = d ? [-0.45 + (i % 2) * 0.05, -0.5 + i * 0.09] : [Math.cos(at + Math.PI) * (0.69 + row * 0.075), Math.sin(at + Math.PI) * (0.69 + row * 0.075)];
      // At the water: on both sides of the way that Bappa takes, and some of them in it.
      const s = i % 2 ? 1 : -1, k = Math.floor(j / 2), b: [number, number] = d ? [-0.1 - Math.floor(i / 4) * 0.02, TRUCK.side + s * (0.36 + Math.floor(i / 2) * 0.055)] : [0.36 - Math.floor(k / 9) * 0.085 + ((k * 5) % 4) * 0.012, TRUCK.side + s * (0.17 + (k % 9) * 0.075 + (Math.floor(k / 9) % 2) * 0.035)]; this.people.push({ colour, a, b, drum: d });
    });
  }
  update(t: number) {
    const { game, o } = this, water = game.phase === "flag" || game.phase === "won", dt = Math.min(0.1, Math.max(0, t - this.last)); this.last = t; this.gone += ((water ? 1 : 0) - this.gone) * Math.min(1, dt * 1.6); const k = this.gone, cheer = water ? 1 : 0.35;
    let drums = 0; this.people.forEach((p, i) => {
      const x = p.a[0] + (p.b[0] - p.a[0]) * k, z = p.a[1] + (p.b[1] - p.a[1]) * k, hop = Math.abs(Math.sin(t * (4.6 + (i % 5) * 0.3) + i * 1.7)) * 0.009 * cheer, deep = x > SHORE ? -(x - SHORE) * 0.12 : 0, to = water ? Math.atan2(TRUCK.side - z, 0.55 - x) : Math.atan2(-z, -x); o.position.set(x, 0.004 + hop + deep, z); o.rotation.set(0, -to + Math.sin(t * 3 + i) * 0.2 * cheer, 0); o.scale.setScalar(PERSON * (0.92 + ((i * 31) % 10) * 0.016)); o.updateMatrix(); this.shirts.setMatrixAt(i, o.matrix); this.skins.setMatrixAt(i, o.matrix); if (p.drum) this.drums.setMatrixAt(drums++, o.matrix); });
    this.shirts.count = this.skins.count = this.people.length; this.drums.count = drums; for (const m of [this.shirts, this.skins, this.drums]) m.instanceMatrix.needsUpdate = true;
    // Bappa leaves the truck, goes into the sea, and slowly down.
    const w = game.walk, far = Math.min(1, w / 0.68), down = Math.max(0, (w - 0.62) / 0.38); this.idol.position.set(TRUCK.f + 0.03 + far * 0.4, 0.05 - Math.min(1, w * 5) * 0.028 - far * 0.006 - down * 0.17 + (far > 0.2 ? Math.sin(t * 2) * 0.003 : 0), TRUCK.side); this.idol.rotation.set(0, 0, Math.sin(t * 1.7) * 0.03 * far); this.idol.visible = w < 0.995;
    this.rings.forEach((r, i) => { const a = (t * 0.45 + i / 3) % 1; r.visible = far > 0.3; r.position.set(this.idol.position.x, 0.0056, TRUCK.side); r.scale.setScalar(0.05 + a * 0.2); (r.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - a); });
    this.foam.forEach((f, i) => { const a = (t * 0.09 + i / 4) % 1; f.position.x = SHORE + 0.02 + (1 - a) * 0.5 + Math.sin(t * 0.8) * 0.012; (f.material as THREE.MeshBasicMaterial).opacity = 0.7 * Math.sin(a * Math.PI); });
    if (this.petals.visible) { for (let i = 0; i < this.petals.count; i++) { const fall = (t * (0.05 + (i % 7) * 0.006) + i * 0.0137) % 0.42, x = -0.45 + ((i * 37) % 100) * 0.011, z = -0.5 + ((i * 61) % 100) * 0.0145; o.position.set(x + Math.sin(t + i) * 0.02, 0.42 - fall, z); o.rotation.set(t * 2 + i, t + i * 2, 0); o.scale.setScalar(water ? 1 : 0.0001); o.updateMatrix(); this.petals.setMatrixAt(i, o.matrix); } this.petals.instanceMatrix.needsUpdate = true; }
  }
}
