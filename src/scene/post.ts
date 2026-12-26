import * as THREE from "three";

/** What a device can carry. The picture never becomes coarser than the last step. */
export type Quality = { /** Real pixels for each one on the page. */ ratio: number; /** The most pixels of one picture, in millions, for big screens. */ most: number; /** Soft shade in corners, glow and sharpening. */ fine: boolean; ao: boolean; shadow: number };
/** Best first. A phone starts further down, and a slow device moves on. */
export const LEVELS: Quality[] = [{ ratio: 2, most: 3.4, fine: true, ao: true, shadow: 2048 }, { ratio: 1.75, most: 2.4, fine: true, ao: false, shadow: 2048 }, { ratio: 1.6, most: 1.9, fine: false, ao: false, shadow: 1024 }, { ratio: 1.3, most: 1.3, fine: false, ao: false, shadow: 1024 }, { ratio: 1.1, most: 0.9, fine: false, ao: false, shadow: 0 }];
/** Real pixels for each one on a page of this size. */
export const ratioOf = (q: Quality, w: number, h: number) => Math.max(0.75, Math.min(window.devicePixelRatio, q.ratio, Math.sqrt((q.most * 1e6) / (w * h))));

const FULL = "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const VIEW = `uniform sampler2D tDepth; uniform mat4 uBack; varying vec2 vUv;
  vec3 spot(vec2 uv) { vec4 p = uBack * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

/** What happens to the picture of the street after it was drawn: shade where things meet, glow round lamps, crisp edges. */
export class Post {
  private readonly scene: THREE.WebGLRenderTarget; private readonly shade: THREE.WebGLRenderTarget; private readonly glow: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readonly eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private readonly sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); private readonly size = new THREE.Vector2();
  private readonly ao: THREE.ShaderMaterial; private readonly pick: THREE.ShaderMaterial; private readonly blur: THREE.ShaderMaterial; private readonly last: THREE.ShaderMaterial;
  constructor() {
    const rt = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.scene = rt({ depthBuffer: true, samples: 4 }); this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType); this.shade = rt({ type: THREE.UnsignedByteType }); this.glow = [rt(), rt()]; this.sheet.frustumCulled = false;
    const make = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    const depth = { value: this.scene.depthTexture }, back = { value: new THREE.Matrix4() };
    this.ao = make(`${VIEW} uniform mat4 uProject; uniform vec2 uPixel;
      void main() {
        vec3 p = spot(vUv); if (p.z < -45.0) { gl_FragColor = vec4(1.0); return; }
        vec3 r = spot(vUv + vec2(uPixel.x, 0.0)) - p, l = p - spot(vUv - vec2(uPixel.x, 0.0)), u = spot(vUv + vec2(0.0, uPixel.y)) - p, d = p - spot(vUv - vec2(0.0, uPixel.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float reach = clamp(-p.z * 0.09, 0.028, 0.5), turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), dark = 0.0;
        for (int i = 0; i < 12; i++) {
          float k = (float(i) + 0.5) / 12.0, a = turn + float(i) * 2.39996; vec3 way = vec3(cos(a) * sqrt(1.0 - k * k), sin(a) * sqrt(1.0 - k * k), k); vec3 side = normalize(abs(n.z) < 0.9 ? cross(n, vec3(0.0, 0.0, 1.0)) : cross(n, vec3(0.0, 1.0, 0.0)));
          vec3 q = p + n * reach * 0.03 + (side * way.x + cross(n, side) * way.y + n * way.z) * reach * mix(0.12, 1.0, fract(k * 7.31 + 0.17)); vec4 c = uProject * vec4(q, 1.0); vec2 at = c.xy / c.w * 0.5 + 0.5;
          float z = spot(at).z, gap = z - q.z; dark += step(reach * 0.02, gap) * smoothstep(reach * 2.4, reach * 0.4, gap);
        }
        gl_FragColor = vec4(vec3(pow(1.0 - dark / 12.0, 1.35)), 1.0);
      }`, { tDepth: depth, uBack: back, uProject: { value: new THREE.Matrix4() }, uPixel: { value: new THREE.Vector2() } });
    this.pick = make("uniform sampler2D tMap; uniform vec2 uPixel; varying vec2 vUv; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(texture2D(tMap, vUv + (vec2(float(i % 2), float(i / 2)) * 2.0 - 1.0) * uPixel).rgb, vec3(2.6)) * 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.95, 1.7, l), 1.0); }", { tMap: { value: this.scene.texture }, uPixel: { value: new THREE.Vector2() } });
    this.blur = make("uniform sampler2D tMap; uniform vec2 uStep; varying vec2 vUv; void main() { vec3 c = texture2D(tMap, vUv).rgb * 0.227; c += (texture2D(tMap, vUv + uStep * 1.385).rgb + texture2D(tMap, vUv - uStep * 1.385).rgb) * 0.316; c += (texture2D(tMap, vUv + uStep * 3.231).rgb + texture2D(tMap, vUv - uStep * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }", { tMap: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.last = make(`${VIEW} uniform sampler2D tMap; uniform sampler2D tShade; uniform sampler2D tGlow; uniform vec2 uPixel; uniform float uAo; uniform float uNight;
      vec3 seen(vec2 uv) { return min(texture2D(tMap, uv).rgb, vec3(8.0)); }
      void main() {
        vec3 c = seen(vUv), around = (seen(vUv + vec2(uPixel.x, 0.0)) + seen(vUv - vec2(uPixel.x, 0.0)) + seen(vUv + vec2(0.0, uPixel.y)) + seen(vUv - vec2(0.0, uPixel.y))) * 0.25, was = c;
        c += clamp((c - around) * 0.55, -0.12, 0.12); c = max(c, was * 0.4);
        if (uAo > 0.5) { float z = spot(vUv).z, sum = 0.0, all = 0.0; for (int i = 0; i < 16; i++) { vec2 at = vUv + (vec2(float(i % 4), float(i / 4)) - 1.5) * uPixel * 2.0; float w = 1.0 / (0.002 + abs(spot(at).z - z) / max(0.05, -z)); sum += texture2D(tShade, at).r * w; all += w; } c *= mix(vec3(0.24, 0.22, 0.26), vec3(1.0), sum / all); }
        c += texture2D(tGlow, vUv).rgb * mix(0.2, 0.3, uNight);
        // A little more colour and depth, and darker corners.
        float grey = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(grey), c, 1.1), 0.0); c *= 1.0 - 0.16 * dot(vUv - 0.5, vUv - 0.5) * 2.0; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3.0 - 2.0 * gl_FragColor.rgb), 0.16);
        #include <colorspace_fragment>
      }`, { tDepth: depth, uBack: back, tMap: { value: this.scene.texture }, tShade: { value: this.shade.texture }, tGlow: { value: this.glow[0].texture }, uPixel: { value: new THREE.Vector2() }, uAo: { value: 1 }, uNight: { value: 0 } }); this.last.toneMapped = true;
  }
  private pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.sheet.material = m; r.setRenderTarget(to); r.render(this.sheet, this.eye); }
  prepare(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) { r.setRenderTarget(this.scene); r.compile(scene, camera); r.setRenderTarget(null); }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, ao: boolean, night: number) {
    r.getDrawingBufferSize(this.size); const { x: w, y: h } = this.size; if (this.scene.width !== w || this.scene.height !== h) { this.scene.setSize(w, h); this.shade.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); for (const g of this.glow) g.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); }
    r.setRenderTarget(this.scene); r.render(scene, camera); const shadows = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; (this.ao.uniforms.uBack.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (this.ao.uniforms.uProject.value as THREE.Matrix4).copy(camera.projectionMatrix); (this.ao.uniforms.uPixel.value as THREE.Vector2).set(1 / w, 1 / h); (this.pick.uniforms.uPixel.value as THREE.Vector2).set(1 / w, 1 / h); (this.last.uniforms.uPixel.value as THREE.Vector2).set(1 / w, 1 / h); this.last.uniforms.uAo.value = ao ? 1 : 0; this.last.uniforms.uNight.value = night;
    if (ao) this.pass(r, this.ao, this.shade); this.pass(r, this.pick, this.glow[0]); const s = this.blur.uniforms.uStep.value as THREE.Vector2;
    for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; this.blur.uniforms.tMap.value = this.glow[0].texture; s.set((k * 4) / w, 0); this.pass(r, this.blur, this.glow[1]); this.blur.uniforms.tMap.value = this.glow[1].texture; s.set(0, (k * 4) / h); this.pass(r, this.blur, this.glow[0]); }
    this.pass(r, this.last, null); r.shadowMap.needsUpdate = shadows;
  }
  dispose() { for (const t of [this.scene, this.shade, ...this.glow]) t.dispose(); for (const m of [this.ao, this.pick, this.blur, this.last]) m.dispose(); this.sheet.geometry.dispose(); }
}
