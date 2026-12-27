import * as THREE from "three";
import { COACH } from "../game/coach";
import { SPECS } from "../data/garage";
import type { Journey } from "../game/journey";
import { PLATFORM, type Town } from "../game/town";
import { bend, figure, hold, SIT } from "./cast";
import { build } from "./models";
import type { Limb } from "./people";
import { LEHENGA, SHERWANI } from "./party";
import { paint, REAL } from "./real";
import { CAR } from "./street";


/** How near the camera sees when walking. */
export const NEAR = 0.006;

/** The person being played, the vehicle they sit in, and the camera behind them. */
export class Player {
  readonly group = new THREE.Group(); private body: THREE.Group; private limbs: Limb[]; private readonly stick: THREE.Object3D; private readonly own: ReturnType<typeof figure>; private readonly others = new Map<string, ReturnType<typeof figure>>(); private readonly rides: Record<"auto" | "taxi" | "bus", THREE.Mesh>;
  /** Through the person's own eyes. */ eyes = false; pitch = 0.3; private back = 0.3; private readonly from = new THREE.Vector3(); private readonly look = new THREE.Vector3(); private fresh = true; private swing = 0; private steep = 0; private shot = false; private readonly aim = new THREE.Vector3();

  constructor(private readonly town: Town, private readonly game: Journey) {
    const me = figure("#ffc917", "#2c4f7c", "#a3262b", false, "Ani"); this.own = me; this.body = me.body; this.limbs = me.limbs; this.stick = hold(me.limbs[3]); this.group.add(this.body);
    const ride = (g: THREE.BufferGeometry, size: number) => { const m = new THREE.Mesh(g, paint()); m.castShadow = true; m.scale.setScalar(size); m.visible = false; this.group.add(m); return m; };
    this.rides = { auto: ride(REAL.auto(), CAR * 0.8), taxi: ride(REAL.taxi(), CAR), bus: ride(REAL.bus(), CAR * 1.25) };
  }

  /** The player as a woman, or in wedding clothes. */
  private other(woman: boolean, wed: boolean) {
    const key = `${woman}${wed}`; let f = this.others.get(key); if (f) return f; f = woman ? figure(wed ? "#c4152f" : "#ffc917", wed ? "#c4152f" : "#2c4f7c", wed ? null : "#a3262b", true, "#ffc917w") : figure("#f6ecd2", "#f6ecd2", null, false, "Groom");
    if (wed) { const m = new THREE.Mesh(build(woman ? LEHENGA : SHERWANI), paint()); m.castShadow = true; f.body.add(m); } this.others.set(key, f); this.group.add(f.body); return f;
  }
  update(dt: number, camera: THREE.PerspectiveCamera, away: number) {
    const g = this.game, riding = g.mode === "auto" || g.mode === "bus", train = g.mode === "train", wheels = g.mode === "scooty" || g.mode === "drive", car = g.mode === "drive" && SPECS[g.wheels!.kind!].car, kind = g.mode === "bus" ? "bus" : g.z > 66 ? "taxi" : "auto";
    const wear = g.dressed || g.woman ? this.other(g.woman, g.dressed) : this.own; if (wear.body !== this.body) { this.body.visible = false; this.body = wear.body; this.limbs = wear.limbs; }
    for (const k of ["auto", "taxi", "bus"] as const) { const m = this.rides[k]; m.visible = riding && k === kind; if (m.visible) { const c = Math.cos(g.heading) * 0.05, k = Math.sin(g.heading) * 0.05, tilt = Math.atan2(this.town.deck(g.x + c, g.z + k, g.height) - this.town.deck(g.x - c, g.z - k, g.height), 0.1); m.position.set(g.x, 0.003 + g.height, g.z); m.rotation.set(0, -g.heading, 0); m.rotateZ(tilt); } }
    this.body.visible = !riding && !this.eyes && !wheels && !g.unseen; const step = Math.sin(g.stride * 62), want = g.pace > 0 ? Math.min(1, 0.45 + g.pace * 1.3) : 0; this.swing += (want - this.swing) * Math.min(1, dt * 10); const s = this.swing;
    this.limbs[0].rotation.z = step * 0.62 * s; this.limbs[1].rotation.z = -step * 0.62 * s; this.limbs[2].rotation.z = -step * 0.55 * s; this.limbs[3].rotation.z = train && !g.pace ? 2.6 : step * 0.55 * s; // holding on in the train
    this.stick.visible = g.stick; if (g.sitting) { this.limbs[0].rotation.z = this.limbs[1].rotation.z = 1.45; this.limbs[2].rotation.z = this.limbs[3].rotation.z = 0.95; }
    bend(this.limbs, g.stride * 62, s); if (g.arms) { this.limbs[2].rotation.z = g.arms[0]; this.limbs[3].rotation.z = g.arms[1]; } if (g.kneel) { this.limbs[0].rotation.z = 1.5; this.limbs[1].rotation.z = 0; this.limbs[1].low.rotation.z = -1.5; this.limbs[3].rotation.z = 1.75; this.limbs[2].rotation.z = 0.5; } this.body.rotation.z += ((g.fallen ? 1.5 : g.lean) - this.body.rotation.z) * Math.min(1, dt * 12);
    this.body.position.set(g.x, g.height + (train ? 0 : !g.indoors && g.onPath ? 0.007 : 0.003) + Math.abs(step) * 0.0022 * s - (g.kneel ? 0.0145 : 0) - (g.sitting ? SIT : 0), g.z); this.body.rotation.y = -g.heading;

    const y = train ? 0.03 : g.height, dirX = Math.cos(g.yaw), dirZ = Math.sin(g.yaw), to = this.look, at = this.from;
    // Whatever is nearer than the coach, like a platform roof, is cut away.
    const near = train && !this.eyes ? 0.29 * away - 0.115 : NEAR; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
    if (this.eyes) {
      const eye = riding ? (g.mode === "bus" ? 0.085 : 0.05) : car ? 0.05 : wheels ? 0.064 : 0.054, p = this.pitch - 0.25, reach = riding ? 0.045 : car ? 0.02 : 0.006; at.set(g.x + dirX * reach, y + eye, g.z + dirZ * reach); to.set(at.x + dirX * Math.cos(p), at.y - Math.sin(p), at.z + dirZ * Math.cos(p));
      camera.position.copy(at); camera.lookAt(to); this.fresh = true; return;
    }
    // In the train it looks into the coach from above.
    if (train) { const p = Math.max(0.75, Math.min(1.35, this.pitch + 0.65)), d = 0.29 * away, a = g.coachAt.angle, mid = Math.max(-COACH.half + 0.12, Math.min(COACH.half - 0.12, g.coach?.me.a ?? 0)), cx = g.coachAt.x + Math.cos(a) * mid, cz = g.coachAt.z + Math.sin(a) * mid; at.set(cx - dirX * d * Math.cos(p), 0.05 + d * Math.sin(p), cz - dirZ * d * Math.cos(p)); camera.position.copy(at); camera.lookAt(cx, 0.05, cz); this.fresh = true; return; }
    const shot = g.camera(); if (shot) { const k = this.fresh ? 1 : Math.min(1, dt * 5); at.set(shot.from.x, shot.from.y, shot.from.z); to.set(shot.to.x, shot.to.y, shot.to.z); if (!this.shot) this.aim.set(g.x + dirX * 0.12, y + 0.05, g.z + dirZ * 0.12); this.shot = true; camera.position.lerp(at, k); this.aim.lerp(to, k); camera.lookAt(this.aim); this.fresh = false; return; } this.shot = false;
    const far = (car ? 0.42 + g.pace * 0.1 : wheels ? 0.36 + g.pace * 0.1 : g.mode === "bus" ? 0.6 : riding ? 0.4 : 0.3) * away; let back = far; if (g.indoors) { const d = g.wallBehind(g.yaw, 0.3), need = d < 0.29 ? Math.min(1.3, Math.atan2(0.112, d)) : 0; this.steep += (Math.max(0.38, need - this.pitch) - this.steep) * Math.min(1, dt * 7); } else this.steep = g.inHall ? 0.4 : g.atHome ? 0.42 : car ? 0.1 : 0; const pitch = Math.min(1.35, this.pitch + this.steep), flat = Math.cos(pitch); // over the walls
    // The camera comes closer instead of ending up inside a house.
    if (!g.inHall && !(g.atHome && !this.eyes)) for (let k = 1; k <= 8; k++) { const d = (far * k) / 8; const cx = g.x - dirX * d * flat, cz = g.z - dirZ * d * flat; if (this.town.clear({ x: cx, z: cz }, 0.012, false) || g.solid(cx, cz) || g.parked(cx, cz) || (wheels && (g.things.some((o) => Math.hypot(o.x - cx, o.z - cz) < (o.r === 0.022 ? 0.1 : o.r + 0.012)) || g.vehicles.some((o) => Math.hypot(o.x - cx, o.z - cz) < o.long + 0.02))) || (g.mode === "walk" && g.things.some((o) => o.r > 0.03 && Math.hypot(o.x - cx, o.z - cz) < o.r))) { back = Math.max(0.07, (far * (k - 1)) / 8); break; } }
    this.back += (back - this.back) * Math.min(1, dt * (back < this.back ? 14 : 3)); const b = this.back;
    at.set(g.x - dirX * b * flat, y + 0.055 + b * Math.sin(pitch), g.z - dirZ * b * flat); to.set(g.x + dirX * 0.12, y + 0.052, g.z + dirZ * 0.12);
    if (g.mode === "act") to.y -= g.indoors ? 0.085 : 0.05; // room for the words below
    // Under a platform roof the camera stays low.
    if (g.mode === "walk" && !g.indoors && g.height > PLATFORM.height * 0.6 && g.height < PLATFORM.height * 1.5) at.y = Math.min(at.y, 0.175);
    if (this.fresh) { camera.position.copy(at); this.fresh = false; } else camera.position.lerp(at, Math.min(1, dt * 12)); camera.lookAt(to);
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
