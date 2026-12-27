import * as THREE from "three";
import type { Roam } from "../game/roam";
import { coat, quiet, type Friend } from "../game/together";
import type { Town } from "../game/town";
import { figure, move, riders, type Figure } from "./cast";
import { vehicle } from "./garage";
import { build } from "./models";
import { LEHENGA, SHERWANI } from "./party";
import { paint } from "./real";
import { board } from "./street";

type Seen = Figure & { tag: THREE.Sprite; name: string; coat: string; suit: THREE.Mesh | null; car: { mesh: THREE.Mesh; key: string } | null };
const drop = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } else if ((c as THREE.Sprite).isSprite) { const s = (c as THREE.Sprite).material; s.map?.dispose(); s.dispose(); } });

/** Draws the real friends: each in a shirt of their own colour, with their name, and in whatever they drive. */
export class FriendsView {
  readonly group = new THREE.Group(); private readonly people = new Map<string, Seen>(); private readonly dots: THREE.InstancedMesh;
  constructor(private readonly town: Town) { this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshPhongMaterial({ shininess: 80, specular: "#999999" }), 200); this.dots.count = 0; this.dots.frustumCulled = false; this.group.add(this.dots); }
  private make(f: Friend): Seen { const made = figure(f.colour, "#2c4f7c", "#3a3f49", f.woman, coat(f)), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: board([{ text: f.name, size: f.name.length > 9 ? 64 : 88 }], f.colour, "#ffffff", 360, 120) })); tag.scale.set(0.056, 0.0187, 1); this.group.add(made.body, tag); return { ...made, tag, name: f.name, coat: coat(f), suit: null, car: null }; }
  private remove(id: string, s: Seen) { for (const o of [s.body, s.tag, s.car?.mesh]) if (o) { this.group.remove(o); drop(o); } this.people.delete(id); }
  update(dt: number, t: number, j: Roam, eye: THREE.Vector3) {
    const all = j.together; for (const [id, s] of this.people) { const f = all?.friends.get(id); if (!f || f.name !== s.name || coat(f) !== s.coat) this.remove(id, s); } this.group.visible = !!all; if (!all) return;
    for (const f of all.friends.values()) {
      let s = this.people.get(f.id); if (!s) { s = this.make(f); this.people.set(f.id, s); } const near = f.here && Math.hypot(f.x - j.x, f.z - j.z) < 14, drives = near && f.m === "drive" && !!f.k; s.body.visible = near && (f.m === "walk" || f.m === "sit"); s.tag.visible = near && f.m !== "hide"; s.tag.material.opacity = quiet(f) ? 0.45 : 1;
      if (f.w && !s.suit) { s.suit = new THREE.Mesh(build(f.woman ? LEHENGA : SHERWANI), paint()); s.suit.castShadow = true; s.body.add(s.suit); } if (s.suit) s.suit.visible = f.w;
      // In a game two players have the same place, so the friend is next to the player, or ahead in a slide.
      const same = !!all.game && all.game.with === f.id && !!j.sport, slide = same && all.game!.g.startsWith("slide"), a = slide ? f.d : j.yaw + Math.PI / 2, off = same ? 0.075 : 0, x = f.x + Math.cos(a) * off, z = f.z + Math.sin(a) * off, y = f.h + 0.0045 - (slide ? 0.012 : 0);
      if (s.body.visible) { s.body.position.set(x, y, z); s.body.rotation.y = -f.d; move(s, { pace: f.p, stride: f.s, pose: f.m === "sit" ? 3 : 0, arms: f.a, lean: f.l }, t, dt, false); }
      const on = [coat(f), ...(all.seat === f.id ? [coat({ colour: "#ffc917", woman: j.woman })] : [])], key = `${f.k}:${on.join()}`; if (drives && s.car?.key !== key) { if (s.car) { this.group.remove(s.car.mesh); drop(s.car.mesh); } const mesh = vehicle(f.k === "scooty" || !f.k ? "bullet" : f.k, on, riders); s.car = { mesh, key }; this.group.add(mesh); }
      if (s.car) { s.car.mesh.visible = drives; if (drives) { s.car.mesh.position.set(f.x, 0.003 + this.town.deck(f.x, f.z, f.h), f.z); s.car.mesh.rotation.y = -f.d; } } s.tag.position.set(x, y + (drives ? 0.1 : f.m === "sit" ? 0.064 : 0.078), z); if (s.tag.position.distanceTo(eye) < 0.2) s.tag.visible = false;
    }
    const o = new THREE.Object3D(), c = new THREE.Color(), dots = [...all.balls, ...all.drops], n = Math.min(200, dots.length); for (let i = 0; i < n; i++) { const d = dots[i]; o.position.set(d.x, d.y, d.z); o.scale.setScalar(d.size); o.updateMatrix(); this.dots.setMatrixAt(i, o.matrix); this.dots.setColorAt(i, c.set(d.colour)); } this.dots.count = n; this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true;
  }
}
