import * as THREE from "three";
import type { Journey } from "../game/journey";
import { PLATFORM, type Town } from "../game/town";
import { build, MODELS, type Part } from "./models";
import { CAR, PERSON } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const part = (parts: Part[], x: number, y: number, z: number) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = true; const pivot = new THREE.Group(); pivot.position.set(x, y, z); pivot.add(m); return pivot; };

/** The person being played, the vehicle they sit in, and the camera behind them. */
export class Player {
  readonly group = new THREE.Group(); private readonly body = new THREE.Group(); private readonly limbs: THREE.Group[]; private readonly rides: Record<"auto" | "taxi" | "bus", THREE.Mesh>;
  /** Through the person's own eyes. */ eyes = false; pitch = 0.3; private back = 0.3; private readonly from = new THREE.Vector3(); private readonly look = new THREE.Vector3(); private fresh = true; private swing = 0;

  constructor(private readonly town: Town, private readonly game: Journey) {
    const skin = "#8a5a3c", shirt = "#ffc917", jeans = "#2c4f7c", leg = (): Part[] => [{ size: [0.14, 0.4, 0.14], at: [0, -0.2, 0], colour: jeans }, { size: [0.21, 0.07, 0.15], at: [0.03, -0.425, 0], colour: "#f4f4f2" }], arm = (): Part[] => [{ size: [0.12, 0.17, 0.11], at: [0, -0.07, 0], colour: shirt }, { size: [0.09, 0.24, 0.09], at: [0, -0.26, 0], colour: skin }];
    this.limbs = [part(leg(), 0, 0.46, 0.09), part(leg(), 0, 0.46, -0.09), part(arm(), 0, 0.86, 0.25), part(arm(), 0, 0.86, -0.25)];
    const trunk = part([{ size: [0.23, 0.45, 0.4], at: [0, 0.68, 0], colour: shirt, taper: [0.95, 1.04] }, { size: [0.17, 0.36, 0.32], at: [-0.19, 0.7, 0], colour: "#a3262b", taper: [0.8, 0.86] }, { size: [0.04, 0.4, 0.06], at: [0.115, 0.7, 0.12], colour: "#7c1c21" }, { size: [0.04, 0.4, 0.06], at: [0.115, 0.7, -0.12], colour: "#7c1c21" }, { size: [0.1, 0.08, 0.1], at: [0, 0.93, 0], colour: skin }, { size: [0.24, 0.27, 0.24], at: [0.01, 1.07, 0], colour: skin, shape: "ball" }, { size: [0.26, 0.17, 0.27], at: [-0.025, 1.155, 0], colour: "#17120f", shape: "ball" }], 0, 0, 0);
    this.body.add(trunk, ...this.limbs); this.body.scale.setScalar(PERSON); this.group.add(this.body);
    const ride = (g: THREE.BufferGeometry, size: number) => { const m = new THREE.Mesh(g, lit()); m.castShadow = true; m.scale.setScalar(size); m.visible = false; this.group.add(m); return m; };
    this.rides = { auto: ride(MODELS.auto(), CAR * 0.8), taxi: ride(MODELS.taxi(), CAR), bus: ride(MODELS.bus(), CAR * 1.25) };
  }

  update(dt: number, camera: THREE.PerspectiveCamera, away: number) {
    const g = this.game, riding = g.mode === "auto" || g.mode === "bus", train = g.mode === "train", kind = g.mode === "bus" ? "bus" : g.z > 66 ? "taxi" : "auto";
    for (const k of ["auto", "taxi", "bus"] as const) { const m = this.rides[k]; m.visible = riding && k === kind; if (m.visible) { m.position.set(g.x, 0.003, g.z); m.rotation.y = -g.heading; } }
    this.body.visible = !riding && !this.eyes; const step = Math.sin(g.stride * 62), want = g.pace > 0 && !train ? Math.min(1, 0.45 + g.pace * 1.3) : 0; this.swing += (want - this.swing) * Math.min(1, dt * 10); const s = this.swing;
    this.limbs[0].rotation.z = step * 0.8 * s; this.limbs[1].rotation.z = -step * 0.8 * s; this.limbs[2].rotation.z = -step * 0.7 * s; this.limbs[3].rotation.z = train ? 2.6 : step * 0.7 * s; // holding on in the train
    this.body.position.set(g.x, g.height + (g.onPath ? 0.007 : 0.003) + Math.abs(step) * 0.0022 * s, g.z); this.body.rotation.y = -g.heading;

    const y = train ? 0.03 : g.height, dirX = Math.cos(g.yaw), dirZ = Math.sin(g.yaw), side = train ? 1 : 0, // the platform is always to the left of where the train is going
      outX = Math.sin(g.heading) * side, outZ = -Math.cos(g.heading) * side, to = this.look, at = this.from;
    if (this.eyes) {
      const eye = riding ? (g.mode === "bus" ? 0.085 : 0.05) : 0.054, p = this.pitch - 0.25, reach = riding ? 0.045 : 0.006; at.set(g.x + dirX * reach + outX * 0.012, y + eye, g.z + dirZ * reach + outZ * 0.012); to.set(at.x + dirX * Math.cos(p) + outX * 0.6, at.y - Math.sin(p), at.z + dirZ * Math.cos(p) + outZ * 0.6);
      camera.position.copy(at); camera.lookAt(to); this.fresh = true; return;
    }
    const far = (train ? 0.5 : g.mode === "bus" ? 0.6 : riding ? 0.4 : 0.3) * away; let back = far; const flat = Math.cos(this.pitch);
    // The camera comes closer instead of ending up inside a house.
    if (!train) for (let k = 1; k <= 8; k++) { const d = (far * k) / 8; const cx = g.x - dirX * d * flat, cz = g.z - dirZ * d * flat; if (this.town.clear({ x: cx, z: cz }, 0.012) || (g.mode === "walk" && g.things.some((o) => o.r > 0.03 && Math.hypot(o.x - cx, o.z - cz) < o.r))) { back = Math.max(0.07, (far * (k - 1)) / 8); break; } }
    this.back += (back - this.back) * Math.min(1, dt * (back < this.back ? 14 : 3)); const b = this.back;
    at.set(g.x - dirX * b * flat, y + 0.055 + b * Math.sin(this.pitch), g.z - dirZ * b * flat); to.set(g.x + dirX * 0.12, y + 0.052, g.z + dirZ * 0.12);
    // Under a platform roof the camera stays low.
    if (g.mode === "walk" && g.height > PLATFORM.height * 0.6 && g.height < PLATFORM.height * 1.5) at.y = Math.min(at.y, 0.175);
    // In the train it hangs out of the door too, below the platform roofs.
    if (train) { const c = Math.cos(g.heading), s = Math.sin(g.heading), b = 0.3 * away; at.set(g.x - c * b + outX * 0.095, 0.105 + this.pitch * 0.06, g.z - s * b + outZ * 0.095); to.set(g.x + c * 0.25 + Math.cos(g.yaw) * 0.05, 0.075, g.z + s * 0.25 + Math.sin(g.yaw) * 0.05); }
    if (this.fresh) { camera.position.copy(at); this.fresh = false; } else camera.position.lerp(at, train ? 1 : Math.min(1, dt * 12)); camera.lookAt(to);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
