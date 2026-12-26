import type * as THREE from "three";

/** What a surface is made of, seen from close by. */
export type Stuff = "stone" | "asphalt" | "paving" | "earth" | "leaf";
const LOOK: Record<Stuff, string> = {
  // Small stones in tar, darker patches where it was mended, thin cracks, dust.
  asphalt: `float speck = grainNoise(g * 900.0), mend = smoothstep(0.62, 0.66, grainNoise(g * 1.9 + 7.0)), line = abs(grainNoise(g * 4.0 + grainNoise(g * 31.0) * 0.35) - 0.5) + step(grainNoise(g * 0.9 + 31.0), 0.66);
    c *= 1.0 + (speck - 0.5) * 0.5 * far.x + (grainNoise(g * 330.0) - 0.5) * 0.22 * far.y + (grainNoise(g * 28.0) - 0.5) * 0.14; c *= 1.0 - mend * 0.17; c *= 1.0 - (1.0 - smoothstep(0.0, 0.007, line)) * 0.2 * far.y * (1.0 - mend); c = mix(c, vec3(0.46, 0.41, 0.33), smoothstep(0.55, 0.95, grainNoise(g * 3.1)) * 0.16);`,
  // Blocks laid in rows, each a little different, with sand in the joints.
  paving: `vec2 t = vTile / vec2(0.02, 0.0125); t.x += mod(floor(t.y), 2.0) * 0.5; vec2 cell = floor(t), f = abs(fract(t) - 0.5); float edge = max(f.x - 0.5 + 0.045, f.y - 0.5 + 0.07); float joint = smoothstep(-0.012, 0.02, edge) * far.y;
    c *= 1.0 + (grainHash(cell) - 0.5) * 0.2 * far.y + (grainNoise(g * 700.0) - 0.5) * 0.2 * far.x + (grainNoise(g * 9.0) - 0.5) * 0.18; c *= 1.0 - joint * 0.42;`,
  // Trodden soil: pebbles, darker damp spots, dry grass here and there.
  // Leaves: many small light and dark spots.
  leaf: `c *= 0.78 + 0.5 * grainNoise(g * 210.0) * mix(1.0, 0.4 + 1.2 * grainNoise(g * 620.0), far.x) + 0.16 * grainNoise(g * 60.0);`,
  earth: `float dry = grainNoise(g * 2.3) * 0.6 + grainNoise(g * 6.1) * 0.4, tuft = smoothstep(0.52, 0.7, dry) * (0.55 + 0.45 * grainNoise(g * 170.0)); float peb = smoothstep(0.78, 0.86, grainNoise(g * 420.0)) * far.x;
    c *= 1.0 + (grainNoise(g * 2300.0) - 0.5) * 0.34 * clamp(1.5 - wide * 2300.0, 0.0, 1.0) + (grainNoise(g * 800.0) - 0.5) * 0.34 * far.x + (grainNoise(g * 150.0) - 0.5) * 0.2 * far.y + (grainNoise(g * 27.0) - 0.5) * 0.17 + (grainNoise(g * 0.7) - 0.5) * 0.22; c = mix(c, c * vec3(1.25, 1.22, 1.18), peb); c = mix(c, vec3(0.23, 0.29, 0.11) * (0.7 + 0.6 * grainNoise(g * 520.0)), tuft * 0.75 * uSoil);`,
  stone: `c *= 1.0 + (grainNoise(g * 850.0) - 0.5) * 0.2 * far.x + (grainNoise(g * 160.0) - 0.5) * 0.13 * far.y + (grainNoise(g * 21.0) - 0.5) * 0.14 + (grainNoise(g * 3.0) - 0.5) * 0.12;`,
};
/** On the street the open ground is soil with grass. On the map it stays paper. */
export const soil = { value: 0 };

/** Gives a flat colour the look of what it is made of. */
export function grainy(m: THREE.Material, stuff: Stuff = "stone") {
  const before = m.onBeforeCompile.bind(m), name = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { before(s, r); s.uniforms.uSoil = soil; s.vertexShader = `varying vec3 vGrain; varying vec2 vTile;\n${s.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 grainAt = vec4(transformed, 1.0); vTile = transformed.xz;
      #ifdef USE_INSTANCING
        vTile = transformed.xz * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); grainAt = instanceMatrix * grainAt;
      #endif
      vGrain = (modelMatrix * grainAt).xyz;`);
    s.fragmentShader = `varying vec3 vGrain; varying vec2 vTile; uniform float uSoil; float grainHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grainNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grainHash(i), grainHash(i + vec2(1.0, 0.0)), f.x), mix(grainHash(i + vec2(0.0, 1.0)), grainHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n${s.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 upright = abs(normalize(cross(dFdx(vGrain), dFdy(vGrain)))); vec2 g = mod(upright.y > 0.55 ? vGrain.xz : vec2(upright.x > upright.z ? vGrain.z : vGrain.x, vGrain.y), 97.0); float wide = max(length(dFdx(vGrain)), length(dFdy(vGrain))); vec2 far = clamp(vec2(1.5) - wide * vec2(850.0, 190.0), 0.0, 1.0); vec3 c = diffuseColor.rgb; ${LOOK[stuff]} diffuseColor.rgb = max(c, 0.0); }`); };
  m.customProgramCacheKey = () => `${name}grain${stuff}`; return m;
}
