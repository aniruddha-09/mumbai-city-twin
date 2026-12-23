import * as THREE from "three";
import type { Journey } from "../game/journey";
import { PLATFORM, type Town } from "../game/town";
import { figure } from "./cast";
import { MODELS } from "./models";
import { CAR } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/** The person being played, the vehicle they sit in, and the camera behind them. */
export class Player {
  readonly group = new THREE.Group(); private readonly body: THREE.Group; private readonly limbs: THREE.Group[]; private readonly rides: Record<"auto" | "taxi" | "bus", THREE.Mesh>;
  /** Through the person's own eyes. */ eyes = false; pitch = 0.3; private back = 0.3; private readonly from = new THREE.Vector3(); private readonly look = new THREE.Vector3(); private fresh = true; private swing = 0; private steep = 0; private shot = false; private readonly aim = new THREE.Vector3();

  constructor(private readonly town: Town, private readonly game: Journey) {
    const me = figure("#ffc917", "#2c4f7c", "#a3262b"); this.body = me.body; this.limbs = me.limbs; this.group.add(this.body);
    const ride = (g: THREE.BufferGeometry, size: number) => { const m = new THREE.Mesh(g, lit()); m.castShadow = true; m.scale.setScalar(size); m.visible = false; this.group.add(m); return m; };
    this.rides = { auto: ride(MODELS.auto(), CAR * 0.8), taxi: ride(MODELS.taxi(), CAR), bus: ride(MODELS.bus(), CAR * 1.25) };
  }

  update(dt: number, camera: THREE.PerspectiveCamera, away: number) {
    const g = this.game, riding = g.mode === "auto" || g.mode === "bus", train = g.mode === "train", kind = g.mode === "bus" ? "bus" : g.z > 66 ? "taxi" : "auto";
    for (const k of ["auto", "taxi", "bus"] as const) { const m = this.rides[k]; m.visible = riding && k === kind; if (m.visible) { m.position.set(g.x, 0.003, g.z); m.rotation.y = -g.heading; } }
    this.body.visible = !riding && !this.eyes && g.mode !== "scooty"; const step = Math.sin(g.stride * 62), want = g.pace > 0 && !train ? Math.min(1, 0.45 + g.pace * 1.3) : 0; this.swing += (want - this.swing) * Math.min(1, dt * 10); const s = this.swing;
    this.limbs[0].rotation.z = step * 0.8 * s; this.limbs[1].rotation.z = -step * 0.8 * s; this.limbs[2].rotation.z = -step * 0.7 * s; this.limbs[3].rotation.z = train ? 2.6 : step * 0.7 * s; // holding on in the train
    if (g.sitting) { this.limbs[0].rotation.z = this.limbs[1].rotation.z = 1.45; this.limbs[2].rotation.z = this.limbs[3].rotation.z = 0.95; }
    if (g.arms) { this.limbs[2].rotation.z = g.arms[0]; this.limbs[3].rotation.z = g.arms[1]; } this.body.rotation.z += ((g.fallen ? 1.5 : 0) - this.body.rotation.z) * Math.min(1, dt * 12);
    this.body.position.set(g.x, g.height + (!g.indoors && g.onPath ? 0.007 : 0.003) + Math.abs(step) * 0.0022 * s, g.z); this.body.rotation.y = -g.heading;

    const y = train ? 0.03 : g.height, dirX = Math.cos(g.yaw), dirZ = Math.sin(g.yaw), side = train ? 1 : 0, // the platform is always to the left of where the train is going
      outX = Math.sin(g.heading) * side, outZ = -Math.cos(g.heading) * side, to = this.look, at = this.from;
    if (this.eyes) {
      const eye = riding ? (g.mode === "bus" ? 0.085 : 0.05) : g.mode === "scooty" ? 0.064 : 0.054, p = this.pitch - 0.25, reach = riding ? 0.045 : 0.006; at.set(g.x + dirX * reach + outX * 0.012, y + eye, g.z + dirZ * reach + outZ * 0.012); to.set(at.x + dirX * Math.cos(p) + outX * 0.6, at.y - Math.sin(p), at.z + dirZ * Math.cos(p) + outZ * 0.6);
      camera.position.copy(at); camera.lookAt(to); this.fresh = true; return;
    }
    const shot = g.camera(); if (shot) { const k = this.fresh ? 1 : Math.min(1, dt * 5); at.set(shot.from.x, shot.from.y, shot.from.z); to.set(shot.to.x, shot.to.y, shot.to.z); if (!this.shot) this.aim.set(g.x + dirX * 0.12, y + 0.05, g.z + dirZ * 0.12); this.shot = true; camera.position.lerp(at, k); this.aim.lerp(to, k); camera.lookAt(this.aim); this.fresh = false; return; } this.shot = false;
    const far = (train ? 0.5 : g.mode === "scooty" ? 0.36 + g.pace * 0.1 : g.mode === "bus" ? 0.6 : riding ? 0.4 : 0.3) * away; let back = far; if (g.indoors) { const d = g.wallBehind(g.yaw, 0.3), need = d < 0.29 ? Math.min(1.3, Math.atan2(0.112, d)) : 0; this.steep += (Math.max(0.38, need - this.pitch) - this.steep) * Math.min(1, dt * 7); } else this.steep = 0; const pitch = Math.min(1.35, this.pitch + this.steep), flat = Math.cos(pitch); // over the walls
    // The camera comes closer instead of ending up inside a house.
    if (!train) for (let k = 1; k <= 8; k++) { const d = (far * k) / 8; const cx = g.x - dirX * d * flat, cz = g.z - dirZ * d * flat; if (this.town.clear({ x: cx, z: cz }, 0.012) || g.solid(cx, cz) || (g.mode === "walk" && g.things.some((o) => o.r > 0.03 && Math.hypot(o.x - cx, o.z - cz) < o.r))) { back = Math.max(0.07, (far * (k - 1)) / 8); break; } }
    this.back += (back - this.back) * Math.min(1, dt * (back < this.back ? 14 : 3)); const b = this.back;
    at.set(g.x - dirX * b * flat, y + 0.055 + b * Math.sin(pitch), g.z - dirZ * b * flat); to.set(g.x + dirX * 0.12, y + 0.052, g.z + dirZ * 0.12);
    if (g.mode === "act") to.y -= g.indoors ? 0.085 : 0.05; // room for the words below
    // Under a platform roof the camera stays low.
    if (g.mode === "walk" && !g.indoors && g.height > PLATFORM.height * 0.6 && g.height < PLATFORM.height * 1.5) at.y = Math.min(at.y, 0.175);
    // In the train it hangs out of the door too, below the platform roofs.
    if (train) { const c = Math.cos(g.heading), s = Math.sin(g.heading), b = 0.3 * away; at.set(g.x - c * b + outX * 0.095, 0.105 + this.pitch * 0.06, g.z - s * b + outZ * 0.095); to.set(g.x + c * 0.25 + Math.cos(g.yaw) * 0.05, 0.075, g.z + s * 0.25 + Math.sin(g.yaw) * 0.05); }
    if (this.fresh) { camera.position.copy(at); this.fresh = false; } else camera.position.lerp(at, train ? 1 : Math.min(1, dt * 12)); camera.lookAt(to);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
