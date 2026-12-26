import * as THREE from "three";

/** The light that smooth things reflect. The day sets it. */
export const SKY = { uSkyHigh: { value: new THREE.Color("#7fb2dd") }, uSkyLow: { value: new THREE.Color("#dfe9ec") }, uEarth: { value: new THREE.Color("#7d7468") } };
/** What a smooth surface reflects: the sky above, a row of houses at the horizon, the road below. way is a direction in the world. */
export const MIRROR = `uniform vec3 uSkyHigh; uniform vec3 uSkyLow; uniform vec3 uEarth;
  vec3 mirrored(vec3 way) { float y = way.y, a = atan(way.z, way.x) * 7.0, roof = 0.05 + 0.13 * fract(sin(floor(a) * 91.7) * 437.5); vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(0.05, 0.75, y)); return mix(mix(uEarth * 0.55, uEarth * 1.05, smoothstep(-0.5, 0.0, y)), c, smoothstep(roof - 0.03, roof + 0.03, y)); }\n`;
