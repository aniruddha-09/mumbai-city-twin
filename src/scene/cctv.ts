import * as THREE from "three";
import { LENGTH, stand, type Body, type Clip } from "../game/clip";
import { SLOT } from "../game/mystery";
import { figure, move, type Figure } from "./cast";
import { build, MODELS, wheels, type Part } from "./models";
import { board } from "./street";

const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true }), BIG = 1.42;
const tempo = () => build([{ size: [0.3, 0.42, 0.42], at: [0.36, 0.33, 0], colour: "#ffffff", taper: [0.7, 0.92] }, { size: [0.04, 0.17, 0.36], at: [0.47, 0.42, 0], colour: "#1a2228" }, { size: [0.68, 0.5, 0.46], at: [-0.16, 0.42, 0], colour: "#ffffff" }, { size: [0.98, 0.07, 0.4], at: [0, 0.14, 0], colour: "#2b2c30" }, { size: [0.02, 0.05, 0.1], at: [0.51, 0.22, 0.13], colour: "#fff6cf" }, { size: [0.02, 0.05, 0.1], at: [0.51, 0.22, -0.13], colour: "#fff6cf" }, ...wheels(0.32, 0.19, 0.2)]);
const LONG = { auto: 2.9, taxi: 4, car: 4, tempo: 4.6 };
type One = { body: Body; figure: Figure; hit: THREE.Mesh; coat: THREE.Group | null; stride: number };

/** Plays one video from a camera on a pole. */
export class Cctv {
  time = 0; playing = true; rate = 1; private readonly renderer: THREE.WebGLRenderer; private readonly scene = new THREE.Scene(); private readonly camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 90); private readonly people: One[] = []; private readonly cars: THREE.Mesh[] = []; private readonly trains: THREE.Group[] = [];
  private readonly watch: ResizeObserver; private last = 0; private near = 0; private mark = -1; private readonly eye = new THREE.Vector3(1.2, 7.6, 14.6); private readonly aim = new THREE.Vector3(0.4, 0.5, 0.4); private readonly ring: THREE.Mesh;
  constructor(private readonly host: HTMLElement, readonly clip: Clip, private readonly onTime: (t: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio)); this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.25; host.append(this.renderer.domElement); this.scene.background = new THREE.Color("#10151d"); this.scene.fog = new THREE.Fog("#10151d", 26, 60);
    this.scene.add(new THREE.HemisphereLight("#dfe8ff", "#5a5348", 1.9)); const lamp = new THREE.DirectionalLight("#fff0d2", 2.1); lamp.position.set(-6, 14, 10); this.scene.add(lamp); this.stage();
    for (const b of clip.bodies) this.people.push(this.person(b)); for (const c of clip.cars) { const m = new THREE.Mesh(c.kind === "tempo" ? tempo() : MODELS[c.kind](), lit()); (m.material as THREE.MeshLambertMaterial).color.set(c.paint); m.scale.setScalar(LONG[c.kind]); m.rotation.y = Math.PI / 2; this.scene.add(m); this.cars.push(m); }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffc917", side: THREE.DoubleSide })); this.ring.visible = false; this.scene.add(this.ring);
    this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(host); this.fit(); this.camera.position.copy(this.eye); this.last = performance.now(); this.renderer.setAnimationLoop(() => this.draw());
  }
  private fit() { const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = Math.max(46, (Math.atan(0.47 / (w / h)) * 360) / Math.PI); this.camera.updateProjectionMatrix(); }
  private add(parts: Part[], x = 0, z = 0) { const m = new THREE.Mesh(build(parts), lit()); m.position.set(x, 0, z); this.scene.add(m); return m; }

  /** The platform or the gate at the back, the open floor, and the road on the right. */
  private stage() {
    const { clip } = this, floor: Part[] = [{ size: [22, 0.2, 16], at: [-2.6, -0.1, 5.3], colour: "#b9ae9b" }, { size: [7, 0.16, 60], at: [12.4, -0.2, 0], colour: "#4a4b50" }, { size: [0.3, 0.24, 60], at: [8.75, -0.08, 0], colour: "#ddd4c0" }, { size: [16, 0.2, 60], at: [24, -0.14, 0], colour: "#8d8475" }]; for (let i = -10; i < 10; i++) floor.push({ size: [0.14, 0.02, 1.4], at: [12.4, -0.1, i * 3], colour: "#e9e4da" }); for (let i = 0; i < 9; i++) floor.push({ size: [22, 0.012, 0.04], at: [-2.6, 0.004, -1.5 + i * 1.8], colour: "#a4997f" });
    if (clip.station) floor.push({ size: [22, 0.02, 0.35], at: [-2.6, 0.012, -2.35], colour: "#ffc917" }, { size: [40, 0.2, 5], at: [-2.6, -1, -5.2], colour: "#5b5348" }, { size: [40, 0.12, 0.12], at: [-2.6, -0.84, -4], colour: "#b9bec3" }, { size: [40, 0.12, 0.12], at: [-2.6, -0.84, -5.6], colour: "#b9bec3" }, { size: [40, 7, 0.4], at: [-2.6, 2.4, -8], colour: "#3b4654" }, { size: [2.4, 0.9, 1.6], at: [-12.3, 0.45, -1.6], colour: "#8b8374" }, { size: [1.6, 1.8, 1.6], at: [-13.1, 0.9, -1.6], colour: "#7c7567" });
    else floor.push({ size: [24, 5.2, 0.6], at: [-2.6, 2.6, -3.2], colour: "#c98f5e" }, { size: [5, 3.6, 0.7], at: [-2, 1.8, -3.15], colour: "#2a211c" }, { size: [26, 0.4, 1.2], at: [-2.6, 5.3, -3], colour: "#8a5a34" }); this.add(floor);
    for (const x of [-9, 6]) this.add([{ size: [0.22, 5, 0.22], at: [0, 2.5, 0], colour: "#6a7078" }, { size: [1.3, 0.12, 0.4], at: [0, 5, 0], colour: "#fff3cf" }], x, -1.5);
    this.add([{ size: [1.8, 1, 1], at: [0, 0.5, 0], colour: "#17708f" }, { size: [2.1, 0.1, 1.4], at: [0, 2.3, 0], colour: "#f2b134" }, { size: [0.08, 2.3, 0.08], at: [-0.9, 1.15, 0.5], colour: "#5b6167" }, { size: [0.08, 2.3, 0.08], at: [0.9, 1.15, 0.5], colour: "#5b6167" }, { size: [0.5, 0.35, 0.5], at: [0.3, 1.15, 0], colour: "#9b9a94", shape: "ball" }, { size: [0.36, 0.7, 0.4], at: [0, 1.4, -0.8], colour: "#e4572e" }, { size: [0.3, 0.32, 0.3], at: [0, 1.92, -0.8], colour: "#7a4b32", shape: "ball" }], 7.2, -0.6);
    const long = clip.name.length > 15, sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: board([{ text: clip.name, size: long ? 58 : 92 }], clip.station ? "#ffc917" : "#6b1f1f", clip.station ? "#17181a" : "#ffe9b8", 760, 140) })); sign.position.set(-2, clip.station ? 4.6 : 4.4, clip.station ? -7.7 : -2.7); this.scene.add(sign);
    for (const p of clip.trains) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(MODELS.coach(), lit()); (m.material as THREE.MeshLambertMaterial).color.set(p.colour).lerp(new THREE.Color("#ffffff"), 0.55); m.scale.set(8, 7.2, 8); m.position.set((i - 2.5) * 8.2, -1.05, 0); g.add(m); } g.position.z = -4.8; g.visible = false; this.scene.add(g); this.trains.push(g); }
  }
  private person(b: Body): One {
    const f = figure(b.shirt, b.trousers, b.bag, false, typeof b.who === "string" ? b.who : b.shirt), trunk = f.body, extra = (parts: Part[], on: THREE.Object3D) => { const m = new THREE.Mesh(build(parts), lit()); on.add(m); return m; }; f.body.scale.setScalar(BIG * b.tall);
    if (b.cap) extra([{ size: [0.19, 0.1, 0.155], at: [0.015, 1.19, 0], colour: b.cap, shape: "orb" }, { size: [0.1, 0.014, 0.12], at: [0.13, 1.175, 0], colour: b.cap, shape: "soft" }], trunk);
    if (b.box) extra([{ size: [0.2, 0.15, 0.2], at: [0.04, -0.3, 0], colour: "#e8b21c" }], f.limbs[2].low); let coat: THREE.Group | null = null;
    if (b.coat !== undefined) { coat = new THREE.Group(); extra([{ size: [0.26, 0.66, 0.42], at: [0, 0.7, 0], colour: "#8a9097", shape: "tube", taper: [0.85, 0.85] }, { size: [0.21, 0.19, 0.18], at: [-0.012, 1.135, 0], colour: "#8a9097", shape: "orb" }], coat); coat.visible = false; trunk.add(coat); }
    else if (b.who === "krish" && !b.box) extra([{ size: [0.24, 0.6, 0.36], at: [0, 0.66, 0], colour: b.shirt, shape: "tube", taper: [0.85, 0.9] }], trunk);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.1, 8).translate(0, 1.05, 0), new THREE.MeshBasicMaterial({ visible: false })); this.scene.add(f.body, hit); return { body: b, figure: f, hit, coat, stride: Math.random() * 9 };
  }

  seek(t: number) { this.time = Math.max(0, Math.min(LENGTH, t)); this.onTime(this.time); }
  /** The person under a point of the picture, by number in the clip. */
  pick(x: number, y: number) {
    const r = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(); let best = -1, least = Infinity; ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera); this.people.forEach((p, i) => { if (!p.figure.body.visible) return; p.hit.updateMatrixWorld(); const h = ray.ray.distanceSqToPoint(p.hit.position.clone().setY(1)); if (h < 0.6 && h < least) { least = h; best = i; } }); return best;
  }
  /** Goes close to somebody, or back to the whole picture with -1. */
  close(i: number) { this.mark = i; }
  private draw() {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (this.playing) { this.time = Math.min(LENGTH, this.time + dt * this.rate); if (this.time >= LENGTH) this.playing = false; this.onTime(this.time); } const t = this.time;
    for (const p of this.people) {
      const s = stand(p.body, t), { body: g } = p.figure; g.visible = !!s; if (!s) continue; const walk = s.moving && this.playing, limp = p.body.limp; if (walk) p.stride += dt * this.rate * (limp ? 0.1 : 0.14); g.position.set(s.x, 0.02, s.z); g.rotation.y = -s.heading; move(p.figure, { pace: s.moving ? 1 : 0, stride: p.stride, pose: 0, lean: 0 }, t, dt, false);
      // A limp: one leg stays stiff and the body dips on every second step.
      if (limp && s.moving) { const k = Math.sin(p.stride * 62); p.figure.limbs[1].rotation.z *= 0.2; g.position.y -= Math.max(0, k) * 0.12; g.rotation.x = Math.max(0, k) * 0.2; } else g.rotation.x = 0; p.hit.position.set(s.x, 0, s.z); if (p.coat) p.coat.visible = t >= p.body.coat!;
    }
    this.clip.cars.forEach((c, i) => { const m = this.cars[i], ease = (k: number) => k * k, z = t < c.stop ? c.z + 26 * ease(Math.max(0, (c.stop - t) / (c.stop - c.come))) : t > c.go ? c.z - 30 * ease(Math.min(1, (t - c.go) / 2.2)) : c.z; m.visible = t > c.come && t < c.go + 2.2; m.position.set(10.4, -0.1, z); });
    this.clip.trains.forEach((p, i) => { const g = this.trains[i], d = t - p.at; g.visible = d > -3 && d < 4.2; g.position.x = d < -0.3 ? -60 * ((-0.3 - d) / 2.7) ** 1.6 : d > 1.4 ? 64 * ((d - 1.4) / 2.8) ** 1.6 : 0; });
    const m = this.mark >= 0 ? stand(this.clip.bodies[this.mark], t) : null; this.near += ((m ? 1 : 0) - this.near) * Math.min(1, dt * 5); const seen = this.camera.aspect < 1.2 ? 1.14 : 1; if (m) { this.aim.lerp(new THREE.Vector3(m.x, 0.9, m.z), Math.min(1, dt * 6)); this.camera.position.lerp(new THREE.Vector3(m.x + 0.6, 3.1, m.z + 5.4), Math.min(1, dt * 5)); } else { this.aim.lerp(new THREE.Vector3(0.4, 0.5, 0.4), Math.min(1, dt * 5)); this.camera.position.lerp(this.eye.clone().multiplyScalar(seen), Math.min(1, dt * 5)); }
    this.ring.visible = !!m; if (m) this.ring.position.set(m.x, 0.05, m.z); this.camera.lookAt(this.aim); this.renderer.render(this.scene, this.camera);
  }
  dispose() { this.renderer.setAnimationLoop(null); this.watch.disconnect(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); } }); this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); }
}
/** The clock in the corner of the video. */
export const stamp = (clip: Clip, t: number) => { const s = clip.from + (t / LENGTH) * SLOT, two = (n: number) => String(Math.floor(n)).padStart(2, "0"); return `${two(s / 3600)}:${two((s / 60) % 60)}:${two(s % 60)}`; };
