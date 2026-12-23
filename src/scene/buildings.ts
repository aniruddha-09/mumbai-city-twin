import * as THREE from "three";

const WALLS = ["#fbf7ee", "#f4ecdd", "#efe6d8", "#f7e9d3", "#e9e4dc", "#f3ddcb", "#dfe5e3", "#f6efc9"].map((c) => new THREE.Color(c));
const SHEDS = ["#5f8fb8", "#7da7c4", "#b9a58e", "#a8765c", "#9aa3a5", "#c7b49a"].map((c) => new THREE.Color(c));
const GLASS = ["#c9dbe0", "#b5cbd3", "#dde6e6"].map((c) => new THREE.Color(c));

/** Heights are stretched a little, as on a model, so the skyline reads from far away. */
const TALLER = 1.7;

/** About 77,000 boxes, split into tiles so that only the ones in view are drawn. */
export class Buildings {
  readonly group = new THREE.Group();
  readonly night = { value: 0 };
  /** Numbers of the buildings that are drawn. */
  readonly shown: number[] = [];

  constructor(data: Int32Array, share: number, clear: (readonly [number, number, number])[] = [], inTheWay: (x: number, z: number, r: number) => boolean = () => false) {
    const tile = 34, tiles = new Map<string, number[]>(), count = data.length / 7;
    for (let i = 0; i < count; i++) { if (share < 1 && (i * 0.618) % 1 > share) continue; if (clear.some(([x, z, r]) => Math.hypot(data[i * 7] / 100 - x, data[i * 7 + 1] / 100 - z) < r + Math.max(data[i * 7 + 2], data[i * 7 + 3]) / 200) || inTheWay(data[i * 7] / 100, data[i * 7 + 1] / 100, Math.max(data[i * 7 + 2], data[i * 7 + 3]) / 200)) continue; this.shown.push(i); const k = `${Math.floor(data[i * 7] / 100 / tile)},${Math.floor(data[i * 7 + 1] / 100 / tile)}`; const list = tiles.get(k); if (list) list.push(i); else tiles.set(k, [i]); }
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    box.setIndex([...(box.index!.array as Uint16Array)].filter((_, i) => Math.floor(i / 6) !== 3)); // nobody sees the floor
    const material = new THREE.MeshLambertMaterial();
    material.onBeforeCompile = (s) => {
      s.uniforms.uNight = this.night;
      s.vertexShader = `attribute vec3 aSize; varying vec3 vLocal; varying vec3 vSide; varying float vSeed;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position * aSize; vSide = normal; vSeed = fract(aSize.x * 91.7 + aSize.y * 37.3 + aSize.z * 53.1);");
      s.fragmentShader = `uniform float uNight; varying vec3 vLocal; varying vec3 vSide; varying float vSeed;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\n${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
        float lit = 0.0;
        if (vSide.y < 0.5) {
          vec2 uv = vec2(abs(vSide.x) > 0.5 ? vLocal.z : vLocal.x, vLocal.y) / vec2(0.045, 0.036) + 0.5;
          vec2 cell = floor(uv), f = fract(uv), w = fwidth(uv);
          float fade = clamp(1.6 - max(w.x, w.y) * 2.2, 0.0, 1.0);
          float window = step(0.24, f.x) * step(f.x, 0.76) * step(0.3, f.y) * step(f.y, 0.78);
          window = mix(0.25, window, fade);
          float on = step(0.52, hash(cell + vSeed * 97.0));
          diffuseColor.rgb *= 1.0 - window * 0.42;
          diffuseColor.rgb *= 0.86 + 0.14 * smoothstep(0.0, 0.12, vLocal.y);
          lit = mix(0.42, window * on * 1.5, fade) * uNight;
        }`).replace("#include <opaque_fragment>", "outgoingLight += vec3(1.0, 0.74, 0.38) * lit * 0.95;\n#include <opaque_fragment>");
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
