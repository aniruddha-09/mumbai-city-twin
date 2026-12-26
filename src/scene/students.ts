import * as THREE from "three";
import { GIRLS } from "../data/college";
import { HIGH } from "../game/campus";
import type { CampusLife, Student } from "../game/campus-life";
import { CREASE, FIELD } from "../game/cricket";
import type { Story } from "../game/story";
import { figure, move, type Figure } from "./cast";
import { build, type Part } from "./models";
import { dressed, group } from "./people";
import { board, PERSON } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const mesh = (parts: Part[]) => { const m = new THREE.Mesh(build(parts), lit()); m.castShadow = m.receiveShadow = true; return m; };
const CLOSE = 0.34, MOST = 26, TAGS = 9;
const tag = (name: string) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: board([{ text: name, size: 78 }], "#17181a", "#ffffff", 460, 110) })); s.scale.set(0.046, 0.011, 1); return s; };

/** Everybody in the college with a name but no part in the story. Only the ones close by have arms and legs that move. */
const girl = (s: Student) => GIRLS.has(s.name.split(" ")[0]);
export class Students {
  readonly group = new THREE.Group(); private readonly far: THREE.InstancedMesh[]; private readonly near = new Map<Student, Figure & { tag: THREE.Sprite }>(); private readonly men: (Figure & { tag: THREE.Sprite })[]; private readonly o = new THREE.Object3D(); private readonly colour = new THREE.Color();
  private readonly bat: THREE.Mesh; private readonly ball: THREE.Mesh; private readonly shadow: THREE.Mesh; private readonly aim: THREE.Mesh; private readonly ground = new THREE.Group();

  constructor(private readonly life: CampusLife, private readonly game: Story) {
    this.far = (["tee", "girl"] as const).map((k) => { const m = new THREE.InstancedMesh(group(k, 110, 2), dressed(), 110); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.setColorAt(0, this.colour); this.group.add(m); return m; });
    // The cricket ground, in the directions of the pitch.
    const c = life.campus.ground, at = life.spot({ x: 0, y: 0 }), g = this.ground; g.position.set(at.x, 0, at.z); g.rotation.y = -c.out; const soil = new THREE.Mesh(new THREE.CylinderGeometry(FIELD, FIELD, 0.002, 48).translate(0, 0.0025, 0), new THREE.MeshLambertMaterial({ color: "#b07a4c" })); soil.receiveShadow = true;
    const flat = (x0: number, x1: number, half: number, colour: string, y = 0.0042): Part => ({ size: [x1 - x0, 0.0016, half * 2], at: [(x0 + x1) / 2, y, 0], colour }), stumps = [-1, 1].flatMap((k) => [-0.004, 0, 0.004].map((z): Part => ({ size: [0.002, 0.025, 0.002], at: [k * CREASE, 0.0155, z], colour: "#f3e2b8" }))), rope = Array.from({ length: 48 }, (_, i): Part => { const a = (i / 48) * Math.PI * 2; return { size: [0.012, 0.004, 0.012], at: [Math.cos(a) * FIELD, 0.004, Math.sin(a) * FIELD], colour: i % 2 ? "#ffffff" : "#ffc917" }; });
    g.add(soil, mesh([flat(-0.15, 0.15, 0.03, "#c99a68", 0.0035), flat(-0.106, -0.103, 0.03, "#ffffff"), flat(0.103, 0.106, 0.03, "#ffffff"), ...stumps, ...rope]));
    this.bat = mesh([{ size: [0.006, 0.03, 0.003], at: [0, -0.026, 0], colour: "#e2c48a" }, { size: [0.003, 0.012, 0.003], at: [0, -0.006, 0], colour: "#2a211c" }]); this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0038, 1), new THREE.MeshLambertMaterial({ color: "#d3131f", emissive: "#5a0508" }));
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2a1a10", transparent: true, opacity: 0.55 })); this.aim = new THREE.Mesh(new THREE.RingGeometry(0.0055, 0.0085, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffc917" })); g.add(this.bat, this.ball, this.shadow, this.aim);
    this.men = life.boys.map((n, i) => { const f = figure(i === 0 ? "#f4f4f2" : i === 2 ? "#ffc917" : "#2f62c4", i === 0 ? "#f4f4f2" : "#20304f", null, false, n), t = tag(n); g.add(f.body, t); return { ...f, tag: t }; }); this.group.add(g);
  }

  update(dt: number, t: number, eye: THREE.Vector3) {
    const { life, game } = this, c = life.campus, inside = game.indoors; for (const m of this.far) m.count = 0; const list: [number, Student][] = [], fight = life.fight;
    for (const s of life.students) {
      const p = c.local(s), out = !c.inside(p); if (out ? inside && c.floor > 0 && Math.abs(p.v) > 0.9 : !inside || s.floor !== c.floor) continue;
      const d = Math.hypot(s.x - game.x, s.z - game.z); if (d < CLOSE || s === fight?.foe) list.push([d, s]); else this.dot(s, out);
    }
    list.sort((a, b) => a[0] - b[0]); const shown = new Set<Student>();
    list.forEach(([d, s], i) => {
      const out = !c.inside(c.local(s)); if (i >= MOST) { this.dot(s, out); return; } shown.add(s); let f = this.near.get(s); if (!f) { f = { ...figure(s.shirt, s.trousers, null, girl(s), s.name), tag: tag(s.name) }; this.near.set(s, f); this.group.add(f.body, f.tag); }
      const y = (out ? 0.0032 : 0.0055 + s.floor * HIGH) + (s.pose === 3 ? -0.001 : 0); f.body.visible = true; f.body.position.set(s.x, y, s.z); f.body.rotation.y = -s.heading; f.far?.(d * 9); move(f, s, t, dt, game.talk?.who === s.name); f.tag.position.set(s.x, y + (s.pose === 4 ? 0.03 : 0.072), s.z);
      f.tag.visible = (i < TAGS ? !fight || s === fight.foe || game.talk?.who === s.name : false) && d < 0.24 && game.mode !== "cricket" && f.tag.position.distanceTo(eye) > 0.1;
    });
    for (const [s, f] of this.near) if (!shown.has(s)) { if (this.near.size > 70) { this.group.remove(f.body, f.tag); scrap(f.body); scrap(f.tag); this.near.delete(s); } else f.body.visible = f.tag.visible = false; }
    for (const m of this.far) m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true;
    this.play(dt, t, eye);
  }
  /** Someone further away, in one piece. */
  private dot(s: Student, out: boolean) { const m = this.far[girl(s) ? 1 : 0], n = m.count; if (n >= 110) return; const step = s.pace ? Math.abs(Math.sin(s.stride * 62)) * 0.0014 : 0; this.o.position.set(s.x, (out ? 0.003 : 0.005 + s.floor * HIGH) + (s.pose === 3 ? -0.013 : step), s.z); this.o.rotation.set(0, -s.heading, 0); this.o.scale.setScalar(PERSON); this.o.updateMatrix(); m.setMatrixAt(n, this.o.matrix); m.setColorAt(n, this.colour.set(s.shirt)); m.count++; }

  private play(dt: number, t: number, eye: THREE.Vector3) {
    const k = this.life.cricket, me = this.game.mode === "cricket" ? k.me : -1, away = Math.hypot(this.game.x - this.ground.position.x, this.game.z - this.ground.position.z); this.ground.visible = !this.game.indoors || this.life.campus.floor === 0; if (!this.ground.visible) return;
    k.men.forEach((m, i) => { const f = this.men[i]; f.body.visible = i !== me; f.body.position.set(m.x, 0.0035, m.y); f.body.rotation.y = -m.face; const pace = m.run ? 0.3 : 0; f.stride = (f.stride ?? 0) + pace * dt; move(f, { pace, stride: f.stride, pose: 0, arms: m.arms[0] || m.arms[1] ? m.arms : null }, t, dt, false); f.tag.position.set(m.x, 0.071, m.y); f.tag.visible = i !== me && i < 2 + (me < 0 ? 6 : 0) && away < 0.62 && f.tag.position.clone().applyMatrix4(this.ground.matrixWorld).distanceTo(eye) > 0.1; });
    const b = k.men[0], h = k.ball; this.bat.position.set(b.x + 0.012, 0.037, b.y - 0.008); this.bat.rotation.z = k.bat; this.ball.position.set(h.x, h.z + 0.004, h.y); this.shadow.position.set(h.x, 0.0053, h.y);
    this.aim.visible = k.phase === "ready" && !k.batting; this.aim.position.set(-0.035, 0.0056, k.aim * 0.026);
  }
  dispose() { scrap(this.group); }
}
function scrap(o: THREE.Object3D) { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh || (x as THREE.Sprite).isSprite) { if (m.isMesh) m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); }
