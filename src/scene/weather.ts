import * as THREE from "three";
import type { Flood } from "../sim/simulation";

/** Light through the day: hour, sky, sun colour, sun strength, sky light, ground light, sky light strength. */
const DAY: [number, string, string, number, string, string, number][] = [
  [0, "#22335a", "#a3b8e6", 0.6, "#6a84c0", "#343b58", 0.95], [5.2, "#2b3a58", "#9db0dc", 0.6, "#6b80b2", "#39374a", 1.05], [6.4, "#e9b9a0", "#ffb27a", 1.7, "#c9c3dc", "#8d7a70", 1.3],
  [8, "#d5e6e6", "#ffe3b8", 2.5, "#d8e8f0", "#b7a68c", 1.55], [12, "#cfe6ea", "#fff6e4", 2.8, "#dcecf4", "#c2b294", 1.6], [16, "#d9e5e0", "#ffe9c4", 2.6, "#d8e6ec", "#bba98a", 1.5],
  [18, "#f3c39c", "#ffb987", 2.5, "#dcd6e6", "#b39c8e", 1.6], [19.3, "#54557f", "#b99bd0", 1.0, "#8791c4", "#5a5468", 1.35], [20.5, "#26385c", "#a3b8e6", 0.6, "#6a84c0", "#343b58", 0.95], [24, "#22335a", "#a3b8e6", 0.6, "#6a84c0", "#343b58", 0.95],
];

export class Weather {
  readonly sun = new THREE.DirectionalLight(); readonly ambient = new THREE.HemisphereLight(); readonly sky = new THREE.Color(); readonly rain = new THREE.Group();
  readonly direction = new THREE.Vector3(0, 1, 0);
  night = 0; private grey = 0; private readonly fall = { value: 0 };
  private readonly a = new THREE.Color(); private readonly storm = new THREE.Color("#8d9ba1");
  private floods: Flood[] = [];
  private near = false;
  /** Down on the street the water is ankle deep, and the clouds are only a grey sky. */
  set close(on: boolean) { this.near = on; this.settle(); }
  private settle() { this.rain.children.forEach((c, i) => { if (i % 3 === 0) c.position.y = this.near ? 0.0075 : 0.05; else c.visible = !this.near; }); }

  update(hour: number, dt: number) {
    let i = 0; while (DAY[i + 1][0] < hour) i++;
    const p = DAY[i], q = DAY[i + 1], t = (hour - p[0]) / (q[0] - p[0]), wet = Math.min(1, this.floods.length / 4);
    this.grey += (wet - this.grey) * Math.min(1, dt * 1.5);
    const blend = (c: THREE.Color, a: string, b: string) => c.set(a).lerp(this.a.set(b), t);
    blend(this.sky, p[1], q[1]); this.night = hour > 12 ? smooth(18.2, 19.6, hour) : 1 - smooth(5.6, 6.9, hour);
    this.sky.lerp(this.storm, this.grey * 0.75 * (1 - this.night * 0.8));
    blend(this.sun.color, p[2], q[2]); this.sun.intensity = (p[3] + (q[3] - p[3]) * t) * (1 - this.grey * 0.55);
    blend(this.ambient.color, p[4], q[4]); blend(this.ambient.groundColor, p[5], q[5]); this.ambient.intensity = (p[6] + (q[6] - p[6]) * t) * (this.close ? 1 + this.night * 0.7 : 1);
    // The sun crosses from east to west over the southern sky. At night the moon takes a fixed place.
    const day = (hour - 6.1) / 12.5, a = Math.max(0.12, Math.min(0.88, day)) * Math.PI;
    if (this.night > 0.6) this.direction.set(-0.5, 0.8, 0.45); else this.direction.set(Math.cos(a), Math.max(0.3, Math.sin(a)), 0.48);
    this.direction.normalize(); this.fall.value += dt;
  }

  /** Water, a cloud and falling rain for every flooded place. */
  setFloods(floods: Flood[]) {
    this.floods = floods;
    for (const c of [...this.rain.children]) { this.rain.remove(c); (c as THREE.Mesh).geometry.dispose(); }
    for (const f of floods) {
      const edge: THREE.Vector2[] = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = f.r * (0.94 + 0.09 * Math.sin(a * 3 + f.x) + 0.06 * Math.sin(a * 5 + f.z)); edge.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
      const water = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(edge)).rotateX(-Math.PI / 2), this.water()); water.position.set(f.x, 0.05, f.z); water.renderOrder = 8;
      const puffs = new THREE.Mesh(cloud(f.r), new THREE.MeshLambertMaterial({ color: "#75828a", transparent: true, opacity: 0.86 })); puffs.position.set(f.x, 9, f.z); puffs.renderOrder = 10;
      const n = 260, streaks = new Float32Array(n * 6), seed = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { const a = i * 2.39996, r = f.r * 0.95 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r; streaks.set([x, 0, z, x, 0.6, z], i * 6); seed[i * 2] = seed[i * 2 + 1] = (i * 0.618) % 1; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(streaks, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      const m = new THREE.LineBasicMaterial({ color: "#d9ecf5", transparent: true, opacity: 0.6, depthWrite: false });
      m.onBeforeCompile = (s) => { s.uniforms.uFall = this.fall; s.vertexShader = `attribute float aSeed; uniform float uFall;\n${s.vertexShader}`.replace("#include <begin_vertex>", "vec3 transformed = position; transformed.y += fract(aSeed * 7.3 - uFall * 1.6) * 8.2;"); };
      const rain = new THREE.LineSegments(g, m); rain.position.set(f.x, 0, f.z); rain.frustumCulled = false; rain.renderOrder = 9;
      this.rain.add(water, puffs, rain);
    }
    this.settle();
  }

  private water() {
    const m = new THREE.MeshLambertMaterial({ color: "#5f8f9c", transparent: true, opacity: 0.8, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uFall = this.fall; s.vertexShader = `varying vec2 vAt;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position.xz;");
      s.fragmentShader = `uniform float uFall; varying vec2 vAt;\n${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
        vec2 cell = floor(vAt * 1.4), f = fract(vAt * 1.4) - 0.5; float h = fract(sin(dot(cell, vec2(12.9, 78.2))) * 43758.5), age = fract(uFall * 0.9 + h);
        diffuseColor.rgb += smoothstep(0.05, 0.0, abs(length(f) - age * 0.45)) * (1.0 - age) * 0.5;`);
    };
    return m;
  }
}

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function cloud(r: number) {
  const balls: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const a = i * 2.39996, d = r * 0.7 * Math.sqrt(i / 9), s = r * (0.52 - i * 0.026); balls.push(new THREE.IcosahedronGeometry(s, 2).scale(1, 0.42, 1).translate(Math.cos(a) * d, 0, Math.sin(a) * d)); }
  const g = new THREE.BufferGeometry(), all = balls.flatMap((b) => [...(b.getAttribute("position").array as Float32Array)]); g.setAttribute("position", new THREE.Float32BufferAttribute(all, 3)); g.computeVertexNormals(); return g;
}
