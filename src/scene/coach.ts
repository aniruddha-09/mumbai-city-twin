import * as THREE from "three";
import { COACH } from "../game/coach";
import type { Journey, View } from "../game/journey";
import { build, type Part } from "./models";
import { board, PERSON } from "./street";

/** Tube lights: it is never dark in a coach. */
const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#2b2822" });
const SHIRTS = ["#d9534f", "#4f86c6", "#f2b134", "#6aa84f", "#8e6bbf", "#e8e4da", "#3aa6a0", "#e07b39", "#c2457a", "#90a4ae", "#f4f4f2", "#5c7fa3"].map((c) => new THREE.Color(c));
const SKIN = "#8a5a3c", HAIR = "#17120f", DARK = "#2f3540";
const head: Part[] = [{ size: [0.21, 0.24, 0.21], at: [0, 0.97, 0], colour: SKIN, shape: "ball" }, { size: [0.23, 0.15, 0.24], at: [-0.02, 1.05, 0], colour: HAIR, shape: "ball" }];
/** Someone standing and holding on to a handle above. */
const standing: Part[] = [{ size: [0.13, 0.42, 0.13], at: [0, 0.21, 0.08], colour: DARK }, { size: [0.13, 0.42, 0.13], at: [0, 0.21, -0.08], colour: DARK }, { size: [0.2, 0.42, 0.38], at: [0, 0.62, 0], colour: "#ffffff", taper: [0.9, 1.05] }, { size: [0.1, 0.24, 0.1], at: [0.02, 0.9, 0.23], colour: "#ffffff" }, { size: [0.075, 0.26, 0.075], at: [0.03, 1.13, 0.22], colour: SKIN }, { size: [0.1, 0.34, 0.1], at: [0, 0.6, -0.24], colour: "#ffffff" }, { size: [0.08, 0.1, 0.08], at: [0, 0.39, -0.24], colour: SKIN }, ...head];
const sitting: Part[] = [{ size: [0.32, 0.12, 0.13], at: [0.13, 0.42, 0.08], colour: DARK }, { size: [0.32, 0.12, 0.13], at: [0.13, 0.42, -0.08], colour: DARK }, { size: [0.11, 0.38, 0.12], at: [0.27, 0.19, 0.08], colour: DARK }, { size: [0.11, 0.38, 0.12], at: [0.27, 0.19, -0.08], colour: DARK }, ...[...standing.slice(2, 3), { size: [0.26, 0.09, 0.09], at: [0.12, 0.56, 0.2], colour: SKIN } as Part, { size: [0.26, 0.09, 0.09], at: [0.12, 0.56, -0.2], colour: SKIN } as Part], ...head];

/** The coach that the player is in, open at the top and on the near side so that one can look in. */
export class CoachView {
  readonly group = new THREE.Group(); private readonly shut = new THREE.Group(); private readonly people: THREE.InstancedMesh; private readonly o = new THREE.Object3D(); private readonly sign: THREE.Mesh; private told = ""; private readonly mark: THREE.Mesh;
  constructor() {
    const { half: L, wide: W, doors, door: D } = COACH, y = 0.0295, box = (a0: number, a1: number, y0: number, y1: number, s0: number, s1: number, colour: string): Part => ({ size: [a1 - a0, y1 - y0, s1 - s0], at: [(a0 + a1) / 2, (y0 + y1) / 2, -(s0 + s1) / 2], colour }), solid: Part[] = [box(-L, L, 0.012, 0.024, -W, W, "#4a4d52"), box(-L, L, 0.024, y, -W, W, "#9d978b")], shut: Part[] = [];
    // A side wall: panels between the doors with barred windows. Whole on the platform side, low on the near side.
    const side = (s: number, low: boolean, to: Part[]) => {
      const at = (a0: number, a1: number, y0: number, y1: number, colour: string, thin = 1) => to.push(box(a0, a1, y0, y1, s - 0.002 * thin, s + 0.002 * thin, colour)); let a = -L;
      for (const d of [...doors, 9]) {
        const b = Math.min(L, d - D); at(a, b, 0.018, 0.052, "#e9e0cf"); at(a, b, 0.052, 0.057, "#7a2f8a", 1.3);
        if (!low) { at(a, b, 0.093, 0.118, "#e9e0cf"); const n = Math.max(1, Math.round((b - a) / 0.045)), w = (b - a) / n; for (let i = 0; i <= n; i++) at(Math.max(a, a + i * w - 0.004), Math.min(b, a + i * w + 0.004), 0.057, 0.093, "#e9e0cf"); for (const h of [0.066, 0.075, 0.084]) at(a, b, h, h + 0.0012, "#6d757a", 0.5); }
        if (d === 9) break; if (!low) at(d - D, d + D, 0.106, 0.118, "#e9e0cf"); a = d + D;
      }
    };
    side(W, false, solid); side(-W, true, solid); side(-W, false, shut); for (const a of [-L, L]) solid.push(box(a - 0.002, a + 0.002, 0.018, 0.09, -W, W, "#d8cfbd"));
    shut.push(box(-L, L, 0.118, 0.124, -W, W, "#d6d3cc")); for (const s of [-0.02, 0.02]) shut.push(box(-L, L, 0.108, 0.1095, s - 0.0008, s + 0.0008, "#b9c0c4"));
    // Poles at the doors, and benches that face each other.
    for (const d of doors) { for (const s of [-0.02, 0.02]) solid.push({ size: [0.0026, 0.09, 0.0026], at: [d, y + 0.045, s], colour: "#c9d0d3", shape: "wheel" }); solid.push(box(d - D, d + D, y, y + 0.0006, W - 0.012, W, "#ffc917")); }
    const seats: { a: number; s: number; turn: number }[] = []; for (const [from, to] of [[-0.45, -0.346], [-0.254, -0.046], [0.046, 0.254], [0.346, 0.45]]) for (let a = from + 0.012, i = 0; a < to - 0.01; a += 0.046, i++) for (const k of [-1, 1]) {
      const s0 = Math.min(k * COACH.aisle, k * (W - 0.003)), s1 = Math.max(k * COACH.aisle, k * (W - 0.003)); solid.push(box(a - 0.008, a + 0.008, y + 0.013, y + 0.017, s0, s1, "#2e6f8e"), box(a - 0.009 + (i % 2 ? 0.016 : 0), a - 0.007 + (i % 2 ? 0.016 : 0), y, y + 0.036, s0, s1, "#24566e")); for (const w of [0.0335, 0.053]) seats.push({ a, s: k * w, turn: i % 2 ? Math.PI : 0 });
    }
    const add = (parts: Part[], to: THREE.Group) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = m.receiveShadow = true; to.add(m); }; add(solid, this.group); add(shut, this.shut); this.group.add(this.shut);
    const many = (parts: Part[], n: number) => { const m = new THREE.InstancedMesh(build(parts), lit(), n); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < n; i++) m.setColorAt(i, SHIRTS[(i * 7) % SHIRTS.length]); this.group.add(m); return m; };
    const sat = many(sitting, seats.length); seats.forEach((p, i) => { this.o.position.set(p.a - Math.cos(p.turn) * 0.003, y - 0.002, -p.s); this.o.rotation.set(0, p.turn, 0); this.o.scale.setScalar(PERSON * 0.96); this.o.updateMatrix(); sat.setMatrixAt(i, this.o.matrix); });
    this.people = many(standing, 70); this.sign = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0125), new THREE.MeshBasicMaterial()); this.sign.position.set(-0.15, 0.1055, -W + 0.0026); this.group.add(this.sign); this.mark = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.014, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: "#ffc917", depthTest: false, transparent: true })); this.mark.renderOrder = 20; this.group.add(this.mark); this.group.visible = false;
  }
  update(j: Journey, view: View, eyes: boolean) {
    const c = j.coach; this.group.visible = !!c; if (!c) { this.told = ""; return; } this.group.position.set(j.coachAt.x, 0, j.coachAt.z); this.group.rotation.y = -j.coachAt.angle; this.shut.visible = eyes; this.mark.visible = !eyes; this.mark.position.set(c.me.a, COACH.floor + 0.072 + Math.sin(performance.now() / 180) * 0.002, -c.me.s);
    this.people.count = Math.min(70, c.riders.length); c.riders.slice(0, 70).forEach((r, i) => { this.o.position.set(r.a, COACH.floor, -r.s); this.o.rotation.set(0, r.out ? Math.PI / 2 : r.face, 0); this.o.scale.setScalar(PERSON * r.size); this.o.updateMatrix(); this.people.setMatrixAt(i, this.o.matrix); this.people.setColorAt(i, SHIRTS[r.shirt % SHIRTS.length]); }); this.people.instanceMatrix.needsUpdate = true; this.people.instanceColor!.needsUpdate = true;
    const next = j.nextStop(view)?.hub ?? "Last stop"; if (next !== this.told) { this.told = next; const m = this.sign.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.map = board([{ text: `Next: ${next}`, size: 80 }], "#120c06", "#ff9d2e", 800, 100, "#120c06"); m.needsUpdate = true; }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
