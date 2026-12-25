import type * as THREE from "three";

/** Sun and shade give stone, asphalt and earth a little grain. */
export function grainy(m: THREE.Material, size = 260, much = 0.09) {
  const before = m.onBeforeCompile.bind(m); m.onBeforeCompile = (s, r) => { before(s, r); s.vertexShader = `varying vec2 vGrain;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 grainAt = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        grainAt = instanceMatrix * grainAt;
      #endif
      vGrain = (modelMatrix * grainAt).xz;`);
    s.fragmentShader = `varying vec2 vGrain; float grainHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float grainNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grainHash(i), grainHash(i + vec2(1.0, 0.0)), f.x), mix(grainHash(i + vec2(0.0, 1.0)), grainHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      { vec2 g = mod(vGrain, 97.0); vec3 near = clamp(1.4 - max(fwidth(vGrain.x), fwidth(vGrain.y)) * vec3(${size.toFixed(1)}, 41.0, 7.0), 0.0, 1.0);
        diffuseColor.rgb *= 1.0 + ((grainNoise(g * ${size.toFixed(1)}) - 0.5) * near.x * 1.6 + (grainNoise(g * 41.0) - 0.5) * near.y + (grainNoise(g * 7.0) - 0.5) * near.z * 1.7) * ${much.toFixed(2)}; }`); };
  m.customProgramCacheKey = () => `grain${size}${much}`; return m;
}
