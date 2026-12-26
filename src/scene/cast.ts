import * as THREE from "three";
import { clothes } from "../data/goregaon";
import { HOUSEHOLD, PUPS } from "../data/bungalow";
import { SPECS } from "../data/garage";
import { DOGS, FRIENDS, PLACES } from "../data/my-life";
import { LOOKS } from "../data/college";
import { NEIGHBOURS } from "../data/home";
import { INSPECTOR, RIVALS } from "../data/matter";
import { PEOPLE } from "../data/people";
import { CART } from "../game/brawl";
import type { Actor, Journey, Scooter } from "../game/journey";
import { Story } from "../game/story";
import type { Ground, Town } from "../game/town";
import { vehicle } from "./garage";
import { build, type Part } from "./models";
import { LEHENGA } from "./party";
import { head, HIP, KNEE, REAL, SHOULDER } from "./real";
import { board, PERSON } from "./street";
import { idle } from "./seen";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts: Part[]) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = true; return m; };
const limb = (parts: Part[], x: number, y: number, z: number) => { const pivot = new THREE.Group(); pivot.position.set(x, y, z); pivot.add(mesh(parts)); return pivot; };
const SKIN = "#8a5a3c", HAIR = "#17120f";

/** A person with legs and arms that move: left leg, right leg, left arm, right arm. Each leg has a knee. */
export function figure(shirt: string, trousers: string, bag: string | null, woman = false) {
  const leg = (z: number) => { const g = limb([{ size: [0.13, 0.29, 0.13], at: [0, -0.12, 0], colour: trousers, shape: "pill" }], 0, HIP, z), low = limb([{ size: [0.105, 0.28, 0.105], at: [0, -0.11, 0], colour: trousers, shape: "pill" }, { size: [0.2, 0.05, 0.1], at: [0.035, -0.25, 0], colour: "#f4f4f2", shape: "soft" }, { size: [0.205, 0.02, 0.105], at: [0.035, -0.28, 0], colour: "#3a3d42", shape: "soft" }], 0, KNEE - HIP, 0); g.add(low); return g; };
  const arm = (z: number) => limb([{ size: [0.105, 0.21, 0.105], at: [0, -0.1, 0], colour: shirt, shape: "pill" }, { size: [0.072, 0.42, 0.072], at: [0.004, -0.2, 0], colour: SKIN, shape: "pill" }, { size: [0.064, 0.09, 0.055], at: [0.008, -0.425, 0], colour: SKIN, shape: "orb" }], 0, SHOULDER, z);
  const limbs = [leg(0.082), leg(-0.082), arm(0.218), arm(-0.218)], strap = (z: number): Part => ({ size: [0.03, 0.36, 0.045], at: [0.092, 0.76, z], colour: "#7c1c21", shape: "soft" });
  const trunk = limb([{ size: [0.195, 0.44, 0.36], at: [0, 0.72, 0], colour: shirt, shape: "soft", taper: [0.98, 1.06] }, { size: [0.14, 0.05, 0.16], at: [0, 0.93, 0], colour: shirt, shape: "soft" }, { size: [0.178, 0.13, 0.32], at: [0, 0.5, 0], colour: trousers, shape: "soft" }, { size: [0.2, 0.026, 0.345], at: [0, 0.535, 0], colour: "#2a1c14" }, { size: [0.006, 0.36, 0.014], at: [0.098, 0.74, 0], colour: "#e9e4da" },
    ...(bag ? [{ size: [0.15, 0.36, 0.29], at: [-0.17, 0.75, 0], colour: bag, shape: "soft" }, { size: [0.06, 0.16, 0.22], at: [-0.25, 0.67, 0], colour: "#7c1c21", shape: "soft" }, strap(0.11), strap(-0.11)] as Part[] : []), ...head(HAIR, woman)], 0, 0, 0);
  const body = new THREE.Group(); body.add(trunk, ...limbs); body.scale.setScalar(PERSON); return { body, limbs };
}
/** Bends the knees: when a leg swings forward, and when somebody sits. */
export function bend(limbs: THREE.Group[], phase: number, size: number) { for (const [i, side] of [[0, 1], [1, -1]]) { const knee = limbs[i].children[1]; if (knee) knee.rotation.z = limbs[i].rotation.z > 1.2 ? -1.5 : -(0.06 + Math.max(0, Math.cos(phase) * side) * 0.95) * size; } }
/** Puts a stick in a hand. */
export function hold(arm: THREE.Group) { const m = mesh([{ size: [0.66, 0.05, 0.05], at: [0.22, -0.37, 0], colour: "#b98a4e" }]); m.visible = false; arm.add(m); return m; }
export type Figure = { body: THREE.Group; limbs: THREE.Group[]; swing?: number; stride?: number };
/** Moves the arms and legs of a person: walking, talking, sitting, fighting, or lying on the ground. */
export function move(f: Figure, a: Pick<Actor, "pace" | "stride" | "pose" | "arms" | "lean">, t: number, dt: number, talks: boolean) {
  const l = f.limbs, step = Math.sin(a.stride * 62); f.swing = (f.swing ?? 0) + ((a.pace > 0.02 ? 1 : 0) - (f.swing ?? 0)) * Math.min(1, dt * 10); const s = f.swing * 0.8;
  l[0].rotation.z = step * s * 0.7; l[1].rotation.z = -step * s * 0.7; l[2].rotation.z = talks ? 0.8 + Math.sin(t * 6) * 0.35 : -step * s; l[3].rotation.z = step * s;
  if (a.pose === 3) { l[0].rotation.z = l[1].rotation.z = 1.45; if (!talks) l[2].rotation.z = 0.95; l[3].rotation.z = 0.95; } if (a.arms) { l[2].rotation.z = a.arms[0]; l[3].rotation.z = a.arms[1]; }
  const to = a.pose === 4 ? 1.5 : a.lean ?? 0, now = f.body.rotation.z; f.body.rotation.z = now + (to - now) * Math.min(1, dt * 12); bend(l, a.stride * 62, s); if (a.pose === 4) f.body.position.y += 0.005;
}
function dog(coat: string, chest: string) {
  const leg = (): Part[] => [{ size: [0.07, 0.24, 0.07], at: [0, -0.12, 0], colour: coat }, { size: [0.09, 0.05, 0.08], at: [0.015, -0.225, 0], colour: chest }], limbs = [limb(leg(), 0.19, 0.25, 0.08), limb(leg(), 0.19, 0.25, -0.08), limb(leg(), -0.2, 0.25, 0.08), limb(leg(), -0.2, 0.25, -0.08)];
  const trunk = limb([{ size: [0.52, 0.19, 0.2], at: [0, 0.32, 0], colour: coat }, { size: [0.14, 0.17, 0.17], at: [0.25, 0.31, 0], colour: chest }, { size: [0.13, 0.2, 0.13], at: [0.29, 0.45, 0], colour: coat }, { size: [0.2, 0.18, 0.18], at: [0.36, 0.57, 0], colour: coat }, { size: [0.14, 0.09, 0.1], at: [0.5, 0.535, 0], colour: chest }, { size: [0.04, 0.04, 0.05], at: [0.575, 0.565, 0], colour: "#17120f" },
    ...[0.075, -0.075].flatMap((z): Part[] => [{ size: [0.05, 0.13, 0.035], at: [0.31, 0.63, z * 1.3], colour: chest }, { size: [0.02, 0.03, 0.025], at: [0.462, 0.61, z * 0.75], colour: "#17120f" }]), { size: [0.14, 0.03, 0.15], at: [0.29, 0.42, 0], colour: "#cf1f2b" }], 0, 0, 0), tail = limb([{ size: [0.05, 0.24, 0.05], at: [-0.03, 0.1, 0], colour: coat }], -0.26, 0.38, 0);
  const mouth = limb([{ size: [0.1, 0.1, 0.1], at: [0.58, 0.5, 0], colour: "#c8e03a", shape: "ball" }], 0, 0, 0), body = new THREE.Group(); body.add(trunk, tail, mouth, ...limbs); body.scale.setScalar(PERSON * 1.05); return { body, limbs, tail, mouth };
}
/** Someone sitting on a scooty, at a place along the seat. */
export const rider = (shirt: string, trousers: string, x: number, holds: boolean, bag: string | null): Part[] => [
  ...[0.11, -0.11].flatMap((z): Part[] => [{ size: [0.32, 0.13, 0.12], at: [x + 0.1, 0.5, z], colour: trousers, shape: "soft" }, { size: [0.1, 0.34, 0.1], at: [x + 0.22, 0.32, z * 1.1], colour: trousers, shape: "pill" }, { size: [0.19, 0.06, 0.09], at: [x + 0.26, 0.15, z * 1.1], colour: "#f4f4f2", shape: "soft" }, { size: [0.1, 0.2, 0.1], at: [x + 0.03, 0.86, z * 1.85], colour: shirt, shape: "soft", lean: 0.75 }, { size: [holds ? 0.32 : 0.24, 0.07, 0.07], at: [x + (holds ? 0.2 : 0.15), 0.78, z * 1.7], colour: SKIN, shape: "soft" }]),
  { size: [0.18, 0.42, 0.33], at: [x, 0.74, 0], colour: shirt, shape: "soft" }, ...(bag ? [{ size: [0.14, 0.32, 0.28], at: [x - 0.16, 0.76, 0], colour: bag, shape: "soft" } as Part] : []), { size: [0.09, 0.08, 0.09], at: [x, 0.97, 0], colour: SKIN, shape: "tube" }, { size: [0.17, 0.2, 0.16], at: [x + 0.02, 1.07, 0], colour: SKIN, shape: "orb" }, { size: [0.23, 0.2, 0.22], at: [x - 0.012, 1.12, 0], colour: x > -0.1 ? "#cf1f2b" : "#34383d", shape: "orb" },
];
export const scooty = (paint: string, on: string[]): Part[] => [
  { size: [0.3, 0.3, 0.08], at: [0.46, 0.15, 0], colour: "#1c1c1e", shape: "tyre" }, { size: [0.17, 0.17, 0.085], at: [0.46, 0.15, 0], colour: "#a9b0b5", shape: "tyre" }, { size: [0.3, 0.3, 0.09], at: [-0.4, 0.15, 0], colour: "#1c1c1e", shape: "tyre" }, { size: [0.17, 0.17, 0.095], at: [-0.4, 0.15, 0], colour: "#a9b0b5", shape: "tyre" }, { size: [0.44, 0.06, 0.24], at: [0.08, 0.14, 0], colour: "#34383d" },
  { size: [0.09, 0.42, 0.3], at: [0.34, 0.36, 0], colour: paint, shape: "soft", taper: [0.7, 0.7] }, { size: [0.3, 0.07, 0.13], at: [0.46, 0.32, 0], colour: paint, shape: "soft" }, { size: [0.16, 0.14, 0.24], at: [0.35, 0.65, 0], colour: paint, shape: "soft" }, { size: [0.03, 0.09, 0.12], at: [0.44, 0.65, 0], colour: "#fff6cf" }, { size: [0.05, 0.04, 0.56], at: [0.3, 0.73, 0], colour: "#1c1c1e" },
  { size: [0.56, 0.26, 0.26], at: [-0.32, 0.31, 0], colour: paint, shape: "soft", taper: [0.9, 0.9] }, { size: [0.62, 0.07, 0.24], at: [-0.28, 0.46, 0], colour: "#2a211c", shape: "soft" }, { size: [0.03, 0.07, 0.16], at: [-0.61, 0.36, 0], colour: "#c4181f" },
  ...[0.36, -0.36].map((z): Part => ({ size: [0.02, 0.07, 0.1], at: [0.33, 0.84, z * 0.8], colour: "#8d9499" })),
  ...on.flatMap((n, i) => { const f = n ? clothes(n) : null; return rider(f?.shirt ?? "#ffc917", f?.trousers ?? "#2c4f7c", i ? -0.42 : -0.06, i === 0, f ? null : "#a3262b"); }),
];

/** The player's own friends and dogs, their scooties, and the places where they meet. */
export class Cast {
  readonly group = new THREE.Group(); private readonly people = new Map<Actor, { body: THREE.Group; limbs: THREE.Group[]; tail?: THREE.Group; mouth?: THREE.Group; tag: THREE.Sprite; swing: number; stick?: THREE.Object3D; rival: boolean; dress?: THREE.Object3D }>(); private readonly bikes = new Map<Scooter, { mesh: THREE.Mesh; on: string }>(); private readonly ball: THREE.Mesh;
  private readonly all: Actor[];
  constructor(town: Town, private readonly game: Journey) {
    this.all = [...game.cast, ...(game.household?.all ?? [])]; for (const a of this.all) {
      const d = [...DOGS, ...PUPS].find((x) => x.name === a.name), look = a.floor === undefined ? undefined : LOOKS[a.name], rival = a.rival ?? RIVALS.some((r) => r.name === a.name), f = a.look ?? (look ? { shirt: look[0], trousers: look[1] } : [...FRIENDS, ...HOUSEHOLD, ...PEOPLE, ...NEIGHBOURS, ...RIVALS, INSPECTOR].find((x) => x.name === a.name)), made = d ? dog(d.coat, d.chest) : figure(f?.shirt ?? "#ffffff", f?.trousers ?? "#2f3540", null, a.name === "Mummy" || !!a.look?.woman); if (a.name.startsWith("Guard")) made.body.add(mesh([{ size: [0.25, 0.08, 0.24], at: [0, 1.17, 0], colour: "#1b2433", shape: "soft" }, { size: [0.12, 0.02, 0.2], at: [0.14, 1.135, 0], colour: "#0f1114", shape: "soft" }, { size: [0.02, 0.04, 0.05], at: [0.127, 1.17, 0], colour: "#f0c878" }, { size: [0.03, 0.022, 0.13], at: [0.108, 1.015, 0], colour: "#17120f", shape: "soft" }]));
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: board([{ text: a.name, size: a.name.length > 9 ? 70 : 88 }], rival || a.chief ? "#a3131c" : "#17181a", "#ffffff", 360, 120), depthTest: true })); if (a.floor === undefined) tag.scale.set(0.05, 0.0167, 1); else tag.scale.set(0.036, 0.012, 1); this.group.add(idle(made.body), tag); const stick = game instanceof Story && (game.tale.id === "matter" || game.battle) ? hold(made.limbs[3]) : undefined; if (a.chief) made.body.scale.multiplyScalar(1.22); const dress = a.name === "Bot" ? mesh(LEHENGA) : undefined; if (dress) { dress.visible = false; made.body.add(dress); } this.people.set(a, { ...made, tag, swing: 0, stick, rival, dress });
    }
    this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0045, 1), new THREE.MeshLambertMaterial({ color: "#c8e03a" })); this.ball.castShadow = true; this.group.add(this.ball);
    for (const [k, g] of town.grounds) { const kind = PLACES[k].ground!; if (kind !== "college" && kind !== "hall" && kind !== "turf" && kind !== "beach") this.place(g, kind); }
  }

  /** The open ground: a garden, or a tapri with benches. */
  private place(g: Ground, kind: "garden" | "chai") {
    const o = new THREE.Group(), add = (parts: Part[], x: number, z: number, size = 1, turn = 0) => { const m = mesh(parts); m.position.set(x, 0, z); m.scale.setScalar(size); m.rotation.y = turn; o.add(m); return m; }; o.position.set(g.x, 0, g.z); o.rotation.y = -g.out; // +x looks away from the road
    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r, 0.004, 40).translate(0, 0.002, 0), new THREE.MeshLambertMaterial({ color: { garden: "#86a85a", chai: "#a39a8b" }[kind] })); lawn.receiveShadow = true; o.add(lawn);
    add([{ size: [0.14, 0.003, 0.2], at: [-g.r - 0.01, 0.0045, 0], colour: "#d6d0c3" }], 0, 0);
    const tree = (x: number, z: number, s = 1) => add([{ size: [0.016, 0.1, 0.016], at: [0, 0.05, 0], colour: "#6d4d34" }, { size: [0.15, 0.1, 0.15], at: [0, 0.15, 0], colour: "#5f8f45", shape: "ball" }, { size: [0.1, 0.08, 0.1], at: [0.04, 0.2, 0.02], colour: "#75a354", shape: "ball" }], x, z, s), bench = (x: number, z: number, turn: number) => add([{ size: [0.11, 0.004, 0.026], at: [0, 0.02, 0], colour: "#8a5a34" }, { size: [0.005, 0.02, 0.022], at: [-0.045, 0.01, 0], colour: "#5b6167" }, { size: [0.005, 0.02, 0.022], at: [0.045, 0.01, 0], colour: "#5b6167" }], x, z, 1, turn);
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; if (kind !== "chai" || i % 2) tree(Math.cos(a) * (g.r - 0.02), Math.sin(a) * (g.r - 0.02), 0.8 + (i % 3) * 0.16); }
    if (kind === "garden") { bench(0.1, 0.5, 0); bench(0.1, -0.5, 0); add([{ size: [0.05, 0.03, 0.045], at: [0, 0.015, 0], colour: "#a8743f" }, { size: [0.058, 0.004, 0.034], at: [0, 0.036, 0.012], colour: "#cf1f2b" }, { size: [0.058, 0.004, 0.034], at: [0, 0.036, -0.012], colour: "#cf1f2b" }, { size: [0.002, 0.02, 0.018], at: [-0.0255, 0.012, 0], colour: "#2a211c" }], 0.42, 0.28, 1.2, 0.6); }
    if (kind === "chai") {
      add([{ size: [0.05, 0.045, 0.16], at: [0, 0.0225, 0], colour: "#17708f" }, { size: [0.056, 0.004, 0.17], at: [0, 0.047, 0], colour: "#e9e4da" }, { size: [0.024, 0.018, 0.024], at: [0, 0.058, 0.04], colour: "#9b9a94", shape: "ball" }, ...[-0.05, -0.035, -0.02, -0.005].map((z): Part => ({ size: [0.006, 0.01, 0.006], at: [-0.012, 0.054, z], colour: "#c98a4a" })), ...[0.08, -0.08].map((z): Part => ({ size: [0.004, 0.12, 0.004], at: [-0.03, 0.06, z], colour: "#5b6167" })), { size: [0.12, 0.005, 0.2], at: [0, 0.122, 0], colour: "#f2b134" }, { size: [0.01, 0.01, 0.01], at: [-0.02, 0.112, 0], colour: "#fff6cf", shape: "ball" }], 0.2, 0);
      const seller = new THREE.Mesh(REAL.man(), lit()); seller.position.set(0.26, 0.002, 0.01); seller.scale.setScalar(PERSON); seller.rotation.y = Math.PI; o.add(seller); const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.036), new THREE.MeshBasicMaterial({ map: board([{ text: "कटिंग चाय Cutting Chai", size: 62 }], "#6b3f1d", "#ffe9b8", 560, 126) })); sign.position.set(0.137, 0.137, 0); sign.rotation.y = -Math.PI / 2; o.add(sign);
      const light = new THREE.PointLight("#ffd9a0", 0.12, 1.1, 1.6); light.position.set(0.1, 0.16, 0); o.add(light); bench(0.08, 0.26, 0.4); bench(0.08, -0.26, -0.4);
    }
    if (kind === "chai") add([{ size: [0.07, 0.006, 0.12], at: [0, 0.03, 0], colour: "#8a5a34" }, { size: [0.066, 0.012, 0.116], at: [0, 0.022, 0], colour: "#2f7d4f" }, ...[[-0.025, 0.045], [0.025, 0.045], [-0.025, -0.045], [0.025, -0.045]].map(([x, z]): Part => ({ size: [0.026, 0.026, 0.004], at: [x, 0.013, z * 1.15], colour: "#1c1c1e", shape: "wheel" })), ...Array.from({ length: 24 }, (_, i): Part => ({ size: [0.0125, 0.0125, 0.0125], at: [-0.024 + (i % 4) * 0.016, 0.039 + (i % 3 === 1 ? 0.004 : 0), -0.05 + Math.floor(i / 4) * 0.02], colour: ["#d8322a", "#f2c52e", "#f08a24"][Math.floor(i / 8)], shape: "ball" })), { size: [0.034, 0.03, 0.03], at: [0.01, 0.046, 0.05], colour: "#2f7d3a", shape: "ball" }, ...[0.055, -0.055].map((z): Part => ({ size: [0.003, 0.1, 0.003], at: [0.032, 0.08, z], colour: "#5b6167" })), { size: [0.09, 0.004, 0.14], at: [0, 0.13, 0], colour: "#d8432f" }], CART.f, CART.side, 1.15, 0.5);
    this.group.add(o);
  }

  update(dt: number, t: number, eye: THREE.Vector3) {
    const { game } = this, storey = game instanceof Story && game.indoors ? game.campus!.floor : -1;
    for (const [a, p] of this.people) {
      const near = Math.hypot(a.x - game.x, a.z - game.z) < 9 && (a.floor === undefined || a.floor === storey || a.floor === -1), up = a.floor === undefined && !game.inHall ? game.town.deck(a.x, a.z, game.height) : 0, y = a.pose === 1 ? -9 : 0.0045 + up + (a.y ?? 0); p.body.visible = near && a.pose !== 1; p.tag.visible = near && !(game.household?.all.includes(a) && (game.storey === 1 || (a.name === "Mummy" && a.pose === 4 && !game.atHome))) && Math.hypot(a.x - game.x, a.z - game.z) < (a.floor === undefined ? 1.6 : 0.42) && game.mode !== "fight" && !(p.rival && game.mode === "brawl"); if (a.floor === undefined) { const s = game.mode === "brawl" ? 0.6 : 1; p.tag.scale.set(0.05 * s, 0.0167 * s, 1); } if (!near) continue;
      if (p.stick) p.stick.visible = !!a.stick; if (p.dress) p.dress.visible = game.dressed; p.body.position.set(a.x, y, a.z); p.body.rotation.y = -a.heading; const step = Math.sin(a.stride * (a.dog ? 85 : 62)); 
      if (a.dog) { p.swing += ((a.pace > 0.02 ? 1 : 0) - p.swing) * Math.min(1, dt * 10); const s = p.swing * 0.8;
        const sit = a.pose === 2; p.limbs[0].rotation.z = step * s; p.limbs[1].rotation.z = -step * s; p.limbs[2].rotation.z = sit ? 1.1 : -step * s; p.limbs[3].rotation.z = sit ? 1.1 : step * s; p.body.rotation.z = sit ? 0.42 : 0; p.body.position.y = y + (sit ? 0.001 : Math.abs(step) * 0.003 * s);
        p.tail!.rotation.set(Math.sin(t * 13 + a.x) * 0.55, 0, 0.7); p.mouth!.visible = a.ball;
      } else move(p, a, t, dt, game.talk?.who === a.name);
      const high = a.pose === 1 ? 0.088 : a.dog ? 0.052 : a.chief ? 0.092 : 0.077; p.tag.position.set(a.x, high + up + (a.y ?? 0), a.z);
    }
    for (const c of [...game.scooters, ...game.garage]) {
      const on = `${c.kind}:${c.on.length}:${c.on.join()}`; let b = this.bikes.get(c); if (!b || b.on !== on) { if (b) { this.group.remove(b.mesh); b.mesh.geometry.dispose(); (b.mesh.material as THREE.Material).dispose(); } const m = c.kind && c.kind !== "scooty" ? vehicle(c.kind, c.on, rider) : mesh(scooty(this.bikes.size && game.scooters[1] === c ? "#1b6fa8" : "#e8e4da", c.on)); if (!c.kind) m.scale.setScalar(PERSON * 1.05); m.name = c.kind ?? "scooty"; b = { mesh: m, on }; this.bikes.set(c, b); this.group.add(m); }
      const deck = game.town.deck(c.x, c.z, game.height); b.mesh.position.set(c.x, 0.003 + deck, c.z); b.mesh.rotation.y = -c.heading; b.mesh.visible = !(this.hideFirst && (game.mode === "scooty" ? c === game.scooters[0] : c === game.wheels)) && Math.hypot(c.x - game.x, c.z - game.z) < 14; const own = c === game.wheels || (game.mode === "scooty" && c === game.scooters[0]), sp = SPECS[c.kind ?? "scooty"], want = own && !sp.car ? Math.max(-0.5, Math.min(0.5, (Math.atan2(Math.sin(c.heading - (this.last ?? c.heading)), Math.cos(c.heading - (this.last ?? c.heading))) / Math.max(dt, 0.001)) * 0.16)) : 0; if (own) { this.last = c.heading; this.tilt += (want - this.tilt) * Math.min(1, dt * 7); } b.mesh.rotation.x = own ? this.tilt : 0; b.mesh.rotation.order = "YXZ";
      if (c.on.length > 1) c.on.forEach((n, i) => { const a = n && game.cast.find((x) => x.name === n), p = a && this.people.get(a); if (p) p.tag.position.set(c.x + Math.cos(c.heading) * (i ? -0.022 : 0), 0.086 + deck, c.z + Math.sin(c.heading) * (i ? -0.022 : 0)); });
    }
    for (const p of this.people.values()) if (this.quiet || p.tag.position.distanceTo(eye) < 0.2) p.tag.visible = false; // would fill the picture
    this.ball.visible = !!game.ball; if (game.ball) this.ball.position.set(game.ball.x, game.ball.y, game.ball.z);
  }
  private last: number | null = null; private tilt = 0;
  /** No names in a photo. */ quiet = false;
  /** When looking through the driver's eyes. */ hideFirst = false;
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Sprite).isSprite) { if (m.isMesh) m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
}
