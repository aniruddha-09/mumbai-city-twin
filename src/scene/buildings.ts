import * as THREE from "three";
import { MIRROR, SKY } from "./shine";

const WALLS = ["#fbf7ee", "#f4ecdd", "#efe6d8", "#f7e9d3", "#e9e4dc", "#f3ddcb", "#dfe5e3", "#f6efc9"].map((c) => new THREE.Color(c));
const SHEDS = ["#5f8fb8", "#7da7c4", "#b9a58e", "#a8765c", "#9aa3a5", "#c7b49a"].map((c) => new THREE.Color(c));
const GLASS = ["#c9dbe0", "#b5cbd3", "#dde6e6"].map((c) => new THREE.Color(c));

/** Heights are stretched a little, as on a model, so the skyline reads from far away. */
const TALLER = 1.7;

/** About 77,000 boxes, split into tiles so that only the ones in view are drawn. */
export class Buildings {
  readonly group = new THREE.Group();
  readonly night = { value: 0 }; /** Down on the street: storeys as high as people, with frames, sills and balconies. */ readonly close = { value: 0 };
  /** Numbers of the buildings that are drawn. */
  readonly shown: number[] = [];

  constructor(data: Int32Array, share: number, clear: (readonly [number, number, number])[] = [], inTheWay: (x: number, z: number, r: number) => boolean = () => false) {
    const tile = 34, tiles = new Map<string, number[]>(), count = data.length / 7;
    for (let i = 0; i < count; i++) { if (share < 1 && (i * 0.618) % 1 > share) continue; if (clear.some(([x, z, r]) => Math.hypot(data[i * 7] / 100 - x, data[i * 7 + 1] / 100 - z) < r + Math.max(data[i * 7 + 2], data[i * 7 + 3]) / 200) || inTheWay(data[i * 7] / 100, data[i * 7 + 1] / 100, Math.max(data[i * 7 + 2], data[i * 7 + 3]) / 200)) continue; this.shown.push(i); const k = `${Math.floor(data[i * 7] / 100 / tile)},${Math.floor(data[i * 7 + 1] / 100 / tile)}`; const list = tiles.get(k); if (list) list.push(i); else tiles.set(k, [i]); }
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    box.setIndex([...(box.index!.array as Uint16Array)].filter((_, i) => Math.floor(i / 6) !== 3)); // nobody sees the floor
    const material = new THREE.MeshLambertMaterial();
    material.onBeforeCompile = (s) => {
      s.uniforms.uNight = this.night; s.uniforms.uClose = this.close; Object.assign(s.uniforms, SKY);
      s.vertexShader = `attribute vec3 aSize; varying vec3 vLocal; varying vec3 vSide; flat varying float vSeed;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position * aSize; vSide = normal; vSeed = fract(aSize.x * 91.7 + aSize.y * 37.3 + aSize.z * 53.1);");
      s.fragmentShader = `${MIRROR}uniform float uNight; uniform float uClose; varying vec3 vLocal; varying vec3 vSide; flat varying float vSeed;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }\n${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
        float lit = 0.0, mirror = 0.0;
        if (vSide.y < 0.5) {
          vec2 uv = vec2(abs(vSide.x) > 0.5 ? vLocal.z : vLocal.x, vLocal.y) / mix(vec2(0.045, 0.036), vec2(0.085, 0.082), uClose) + vec2(0.5, 0.5 - 0.5 * uClose);
          vec2 cell = floor(uv), f = fract(uv), w = fwidth(uv);
          float fade = clamp(1.6 - max(w.x, w.y) * 2.2, 0.0, 1.0);
          float window = step(0.24, f.x) * step(f.x, 0.76) * step(0.3, f.y) * step(f.y, 0.78);
          float pane = window;
          window = mix(0.25, window, fade);
          float on = step(mix(0.52, 0.6, uClose), hash(cell + vSeed * 97.0));
          if (uClose > 0.5) {
            float kind = hash(vec2(cell.x, vSeed * 31.0)), shut = hash(cell * 1.7 + vSeed * 13.0);
            vec3 wall = diffuseColor.rgb; bool ground = vLocal.y < 0.082;
            // Walls: rain marks, a slab at every floor, a painted base.
            float fine = clamp(1.5 - max(w.x, w.y) * 26.0, 0.0, 1.0), rain = soft(vec2(uv.x * 3.1 + vSeed * 50.0, cell.y * 0.7)); wall *= 1.0 - 0.2 * rain * smoothstep(0.25, 1.0, f.y) * fade;
            wall = mix(wall, wall * 0.72, step(0.955, f.y) * fade); if (ground) wall = mix(wall, vec3(0.36, 0.2, 0.15), 0.55 * step(f.y, 0.3) * fade);
            { vec2 q = uv * vec2(0.085, 0.082) + vSeed * 40.0; float wide = max(w.x, w.y) * 0.083, close = clamp(1.5 - wide * 420.0, 0.0, 1.0); wall *= 1.0 + (soft(q * 420.0) - 0.5) * 0.12 * close + (soft(q * 34.0) - 0.5) * 0.16 + (soft(q * vec2(9.0, 3.0)) - 0.5) * 0.14; wall *= 1.0 - 0.28 * smoothstep(0.035, 0.0, vLocal.y) * soft(q * vec2(60.0, 8.0)); }
            // Glass with a frame and a bar in the middle, sometimes a curtain or bars.
            vec2 d = abs(f - vec2(0.5, 0.54)) - vec2(0.26, 0.24); float inside = max(d.x, d.y), frame = step(-0.035, inside) * step(inside, 0.0) + step(abs(f.x - 0.5), 0.014) * step(inside, 0.0);
            vec3 glass = mix(vec3(0.07, 0.11, 0.14), vec3(0.32, 0.43, 0.5), smoothstep(0.3, 0.8, f.y + f.x * 0.3)); if (shut > 0.72) glass = mix(glass, shut > 0.86 ? vec3(0.62, 0.44, 0.3) : vec3(0.42, 0.52, 0.56), 0.75); if (shut < 0.3) glass *= 0.55 + 0.45 * mix(0.84, step(0.16, fract(f.y * 13.0)), fine);
            vec3 near = mix(mix(wall, glass, step(inside, 0.0)), vec3(0.78, 0.76, 0.7), frame); near *= 1.0 - 0.35 * step(abs(f.x - 0.5), 0.3) * step(0.26, f.y) * step(f.y, 0.3); near = mix(near, vec3(0.8, 0.77, 0.7), step(abs(f.x - 0.5), 0.31) * step(0.78, f.y) * step(f.y, 0.81));
            // Every few columns have balconies with a railing, some have an air conditioner.
            if (kind > 0.6 && !ground) { float rail = step(f.y, 0.4) * step(0.06, f.y) * step(abs(f.x - 0.5), 0.42); near = mix(near, wall * (0.62 + 0.3 * mix(0.55, step(0.45, fract(f.x * 14.0)), fine)), rail); near = mix(near, wall * 1.12, step(abs(f.y - 0.41), 0.018) * step(abs(f.x - 0.5), 0.44)); near *= 1.0 - 0.3 * step(0.84, f.y) * step(f.y, 0.955) * step(abs(f.x - 0.5), 0.42); }
            else if (shut > 0.45 && shut < 0.6 && !ground) { vec2 a = abs(f - vec2(0.5, 0.17)); near = mix(near, vec3(0.75, 0.76, 0.74) * (0.75 + 0.25 * mix(0.6, step(0.4, fract(f.y * 40.0)), fine)), step(a.x, 0.13) * step(a.y, 0.07)); }
            pane = step(inside, -0.035) * step(shut, 0.86); mirror = pane * step(0.014, abs(f.x - 0.5)) * fade * (shut > 0.72 ? 0.25 : 1.0) * (1.0 - 0.45 * smoothstep(0.62, 0.78, f.y)); diffuseColor.rgb = mix(wall * 0.86, near, fade); window = pane;
          } else
          diffuseColor.rgb *= 1.0 - window * 0.42;
          diffuseColor.rgb *= 0.86 + 0.14 * smoothstep(0.0, 0.12, vLocal.y);
          lit = mix(0.42, window * on * 1.5, fade) * uNight;
        }`).replace("#include <opaque_fragment>", "if (mirror > 0.0) { vec3 eye = normalize(vViewPosition), bent = normalize(normal + (vec3(hash(floor(vLocal.xy * 12.0)), hash(floor(vLocal.zy * 12.0)), 0.5) - 0.5) * 0.05); float edge = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 3.0); outgoingLight = mix(outgoingLight, mirrored(inverseTransformDirection(reflect(-eye, bent), viewMatrix)), mirror * (0.3 + edge * 0.6)); }\noutgoingLight += vec3(1.0, 0.74, 0.38) * lit * 1.15;\n#include <opaque_fragment>");
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Color();
    for (const list of tiles.values()) {
      const g = box.clone(), sizes = new Float32Array(list.length * 3), mesh = new THREE.InstancedMesh(g, material, list.length);
      list.forEach((i, n) => {
        const o = i * 7, w = data[o + 2] / 100, d = data[o + 3] / 100, h = (data[o + 4] / 1000) * TALLER, shed = data[o + 6] === 1;
        p.set(data[o] / 100, 0, data[o + 1] / 100); q.setFromAxisAngle(up, -data[o + 5] / 1000); size.set(w, h, d); m.compose(p, q, size); mesh.setMatrixAt(n, m); sizes.set([w, h, d], n * 3);
        const pick = (Math.abs(data[o] * 13 + data[o + 1] * 7) % 97) / 97, from = shed ? SHEDS : h > 1.5 ? GLASS : WALLS;
        mesh.setColorAt(n, c.copy(from[Math.floor(pick * from.length)]));
      });
      g.setAttribute("aSize", new THREE.InstancedBufferAttribute(sizes, 3));
      mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); mesh.matrixAutoUpdate = false; this.group.add(mesh);
    }
  }
}
