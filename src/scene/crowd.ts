import * as THREE from "three";
import type { Frame } from "../sim/messages";
import { MODELS } from "./models";

const SHIRTS = ["#e4572e", "#2e6fbb", "#f2b134", "#3a9d6e", "#ffffff", "#8e4a8b", "#e98aa0", "#34495e", "#5ab6c9", "#c7d36f"].map((c) => new THREE.Color(c));
const PAINT = ["#ffffff", "#f4f4f2", "#c9ced2", "#8c9499", "#34383d", "#a3262b", "#2c4f7c", "#ffffff"].map((c) => new THREE.Color(c));
const WHITE = new THREE.Color("#ffffff");
const TYPES = ["car", "taxi", "auto", "bus", "person"] as const;
/** Size of each kind compared with a car. */
const SIZE = { car: 1, taxi: 1, auto: 0.8, bus: 1.25, person: 0.5 };

/** Auto rickshaws are not allowed south of Sion and Mahim, so people there take taxis. */
const NO_AUTOS = 66;

type Pool = { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; from: THREE.InstancedBufferAttribute; to: THREE.InstancedBufferAttribute; turn: THREE.InstancedBufferAttribute; tint: THREE.InstancedBufferAttribute; count: number };

/**
 * Every person outside is drawn from their own position. The graphics card slides each one from
 * the last known place to the next, so the page only has to do work when the simulation moves on.
 */
export class Crowd {
  readonly group = new THREE.Group();
  readonly scale = { value: 1 }; readonly mix = { value: 1 }; readonly pulse = { value: 0 }; readonly lift = { value: 0.02 };
  /** On the street nobody is painted red, and the platforms show the people who wait for trains. */
  plain = false;
  private readonly pools: Record<(typeof TYPES)[number], Pool>;
  private readonly picked = new Int32Array(1).fill(-1);

  constructor(people: number) {
    this.pools = Object.fromEntries(TYPES.map((type) => {
      const base = MODELS[type](), g = new THREE.InstancedBufferGeometry();
      for (const name of ["position", "normal", "color"]) g.setAttribute(name, base.getAttribute(name));
      const make = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(people * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      const pool: Pool = { from: make("aFrom", 2), to: make("aTo", 2), turn: make("aTurn", 2), tint: make("aTint", 4), count: 0, mesh: null! };
      g.instanceCount = 0;
      const m = new THREE.MeshLambertMaterial({ vertexColors: true });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uScale: this.scale, uMix: this.mix, uPulse: this.pulse, uLift: this.lift });
        s.vertexShader = `attribute vec2 aFrom; attribute vec2 aTo; attribute vec2 aTurn; attribute vec4 aTint; uniform float uScale; uniform float uMix; uniform float uPulse; uniform float uLift; varying float vStuck;
          mat2 spin() { float d = mod(aTurn.y - aTurn.x + 9.42477796, 6.28318531) - 3.14159265; float a = aTurn.x + d * min(1.0, uMix * 2.5); return mat2(cos(a), sin(a), -sin(a), cos(a)); }\n${s.vertexShader}`
          .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; objectNormal.xz = spin() * objectNormal.xz;")
          .replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb *= aTint.rgb; vStuck = aTint.a;")
          .replace("#include <begin_vertex>", `vec3 transformed = position * uScale * ${SIZE[type].toFixed(2)} * (1.0 + step(0.5, aTint.a) * 0.4 + step(0.5, 1.0 - abs(aTint.a - 1.0)) * 0.35 * uPulse);
            transformed.xz = spin() * transformed.xz + mix(aFrom, aTo, uMix); transformed.y += uLift;`);
        s.fragmentShader = `varying float vStuck;\n${s.fragmentShader}`.replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, vStuck > 1.5 ? vec3(0.36, 0.10, 0.86) : vec3(0.93, 0.07, 0.10), step(0.5, vStuck) * 0.8);\n#include <opaque_fragment>");
      };
      m.customProgramCacheKey = () => type;
      pool.mesh = new THREE.Mesh(g, m); pool.mesh.frustumCulled = false; this.group.add(pool.mesh);
      return [type, pool];
    })) as unknown as Record<(typeof TYPES)[number], Pool>;
  }

  setNight(night: number) { for (const t of TYPES) (this.pools[t].mesh.material as THREE.MeshLambertMaterial).emissive.setScalar(night * 0.16); }

  show(last: Frame, now: Frame) {
    for (const t of TYPES) this.pools[t].count = 0;
    const { xz, angle, kind } = now;
    for (let i = 0; i < kind.length; i++) {
      const k = kind[i] & 15; if (!k || i === this.picked[0] || (this.plain && k === 4)) continue;
      const x = xz[i * 2], z = xz[i * 2 + 1];
      const type = k === 3 ? (i % 10 < 3 ? "taxi" : "car") : k === 2 ? (i % 8 === 0 ? "bus" : z > NO_AUTOS ? "taxi" : "auto") : "person", p = this.pools[type], n = p.count++;
      let px = last.xz[i * 2], pz = last.xz[i * 2 + 1], pa = last.angle[i];
      // Someone who has just stepped out of a train should not fly across the map.
      if (!(last.kind[i] & 15) || Math.abs(px - x) + Math.abs(pz - z) > 9) { px = x; pz = z; pa = angle[i]; }
      p.from.array[n * 2] = px; p.from.array[n * 2 + 1] = pz; p.to.array[n * 2] = x; p.to.array[n * 2 + 1] = z; p.turn.array[n * 2] = pa; p.turn.array[n * 2 + 1] = angle[i];
      const c = type === "person" ? SHIRTS[i % SHIRTS.length] : type === "car" ? PAINT[i % PAINT.length] : WHITE;
      p.tint.array[n * 4] = c.r; p.tint.array[n * 4 + 1] = c.g; p.tint.array[n * 4 + 2] = c.b; p.tint.array[n * 4 + 3] = this.plain ? 0 : kind[i] & 16 ? 1 : kind[i] & 32 ? 2 : 0;
    }
    for (const t of TYPES) {
      const p = this.pools[t]; p.mesh.geometry.instanceCount = p.count;
      for (const a of [p.from, p.to, p.turn, p.tint]) { a.clearUpdateRanges(); a.addUpdateRange(0, p.count * a.itemSize); a.needsUpdate = true; }
    }
  }
}
