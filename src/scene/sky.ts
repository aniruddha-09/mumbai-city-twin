import * as THREE from "three";

/** The sky above the street: paler towards the horizon, with clouds that drift, the sun, and stars at night. */
export class Sky {
  readonly mesh: THREE.Mesh; private readonly u = { uSky: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uGlow: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 } };
  constructor() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u,
      vertexShader: "varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 uSky; uniform vec3 uSun; uniform vec3 uGlow; uniform float uNight; uniform float uTime; varying vec3 vWay;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          vec3 d = normalize(vWay); float up = max(0.0, d.y), high = smoothstep(0.0, 0.55, up);
          vec3 c = mix(uSky, uSky * mix(vec3(0.42, 0.64, 0.9), vec3(0.45, 0.5, 0.7), uNight), high);
          float toSun = max(0.0, dot(d, uSun)); c += uGlow * (pow(toSun, 900.0) * 2.0 + pow(toSun, 14.0) * 0.12) * (1.0 - uNight * 0.8);
          vec2 p = d.xz / (up + 0.16) * 1.5 + uTime * 0.006; float n = noise(p) * 0.5 + noise(p * 2.1) * 0.27 + noise(p * 4.3) * 0.15 + noise(p * 9.0) * 0.08;
          c = mix(c, mix(vec3(1.0, 0.985, 0.96), uSky * 1.25, uNight), smoothstep(0.5, 0.78, n) * smoothstep(0.02, 0.25, up) * (0.75 - uNight * 0.55));
          vec2 s = floor(d.xz / (up + 0.3) * 130.0); c += step(0.9975, hash(s)) * uNight * smoothstep(0.1, 0.4, up) * 0.8;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); this.mesh.scale.setScalar(50); this.mesh.renderOrder = -100; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  update(at: THREE.Vector3, sky: THREE.Color, sun: THREE.Vector3, glow: THREE.Color, night: number, t: number) { this.mesh.position.copy(at); this.u.uSky.value.copy(sky); this.u.uSun.value.copy(sun).normalize(); this.u.uGlow.value.copy(glow); this.u.uNight.value = night; this.u.uTime.value = t; }
}
