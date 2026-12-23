import * as THREE from "three";
import type { Matter } from "../game/matter";
import { build, wheels, type Part } from "./models";
import { board, CAR } from "./street";

const MOST = 60, SPLATS = 40, PAINT = ["#d8322a", "#f2c52e", "#f08a24", "#3f9a45"].map((c) => new THREE.Color(c));
const jeep: Part[] = [
  { size: [1.2, 0.3, 0.52], at: [0, 0.32, 0], colour: "#f4f4f0" }, { size: [1.21, 0.08, 0.53], at: [0, 0.33, 0], colour: "#1f3f9a" }, { size: [1.21, 0.035, 0.53], at: [0, 0.39, 0], colour: "#e0b02a" }, { size: [0.78, 0.24, 0.48], at: [-0.14, 0.59, 0], colour: "#1f282e", taper: [0.88, 0.92] }, { size: [0.7, 0.04, 0.44], at: [-0.14, 0.73, 0], colour: "#f4f4f0" },
  ...[0.17, -0.17].map((z): Part => ({ size: [0.03, 0.09, 0.1], at: [0.6, 0.34, z], colour: "#fff6cf" })), { size: [0.06, 0.12, 0.56], at: [0.62, 0.2, 0], colour: "#34383d" }, ...wheels(0.36, 0.23, 0.25),
];
/** What the matter needs apart from people: fruit in the air and on the ground, and the police. */
export class MatterView {
  readonly group = new THREE.Group(); private readonly fruit: THREE.InstancedMesh; private readonly splats: THREE.InstancedMesh; private readonly car = new THREE.Group(); private readonly lights: THREE.Mesh[]; private readonly glow: THREE.PointLight; private readonly lamp = new THREE.PointLight("#ffe6bd", 0, 2.6, 1.1); private readonly o = new THREE.Object3D(); private readonly red = new THREE.Color("#ff2a2a"); private readonly blue = new THREE.Color("#3a62ff");
  constructor() {
    const many = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ emissive: "#33291c" }), n); m.frustumCulled = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, PAINT[0]); this.group.add(m); return m; };
    this.group.add(this.lamp); this.fruit = many(new THREE.IcosahedronGeometry(0.0062, 1), MOST); this.splats = many(new THREE.CylinderGeometry(0.016, 0.016, 0.0006, 9), SPLATS);
    const body = new THREE.Mesh(build(jeep), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#1c1c20" })); body.castShadow = true; body.scale.setScalar(CAR); this.car.add(body);
    this.lights = [0.011, -0.011].map((z, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.008, 0.018), new THREE.MeshBasicMaterial({ color: i ? "#ff2a2a" : "#3a62ff" })); m.position.set(-0.014, 0.079, z); this.car.add(m); return m; });
    for (const s of [1, -1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.013), new THREE.MeshBasicMaterial({ map: board([{ text: "POLICE", size: 100 }], "#1f3f9a", "#ffffff", 460, 120, "#1f3f9a") })); sign.position.set(-0.01, 0.027, s * 0.0272); if (s < 0) sign.rotation.y = Math.PI; this.car.add(sign); }
    this.glow = new THREE.PointLight("#3a62ff", 0, 1.6, 1.3); this.glow.position.set(0, 0.13, 0); this.car.add(this.glow); this.car.position.set(900, 0, 900); this.group.add(this.car);
  }
  update(m: Matter | null, t: number) {
    const j = m?.jeep; if (j) { const on = Math.floor(t * 7) % 2; this.car.position.set(j.x, 0.003, j.z); this.car.rotation.y = -j.heading; this.lights.forEach((l, i) => { l.scale.setScalar(on === i ? 1.35 : 0.8); }); this.glow.color.copy(on ? this.red : this.blue); this.glow.intensity = 0.3; }
    if (!m) return; this.lamp.position.set(m.ground.x - Math.cos(m.ground.out) * 0.15, 0.62, m.ground.z - Math.sin(m.ground.out) * 0.15); this.lamp.intensity = 0.75; this.fruit.count = Math.min(MOST, m.fruit.length); m.fruit.slice(0, MOST).forEach((f, i) => { this.o.position.set(f.x, f.y, f.z); this.o.rotation.set(t * 9, t * 7, 0); const big = f.kind === 3 ? 1.7 : 1; this.o.scale.set(f.kind === 1 ? 1.8 : big, f.kind === 1 ? 0.7 : big, big); this.o.updateMatrix(); this.fruit.setMatrixAt(i, this.o.matrix); this.fruit.setColorAt(i, PAINT[f.kind]); });
    this.splats.count = m.splats.length; m.splats.forEach((f, i) => { this.o.position.set(f.x, 0.0052 + i * 0.00002, f.z); this.o.rotation.set(0, i, 0); const s = Math.min(1, 0.4 + f.age * 6) * (f.kind === 3 ? 1.5 : 1); this.o.scale.set(s, 1, s * 0.8); this.o.updateMatrix(); this.splats.setMatrixAt(i, this.o.matrix); this.splats.setColorAt(i, PAINT[f.kind === 3 ? 0 : f.kind]); });
    for (const k of [this.fruit, this.splats]) { k.instanceMatrix.needsUpdate = true; k.instanceColor!.needsUpdate = true; }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
