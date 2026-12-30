import * as THREE from "three";

/** Real looking people: bodies, clothes, hair and skins of MakeHuman (CC0), made small enough for a phone by scripts/people. x looks ahead and somebody is 1.2 high. */
export type Look = "tee" | "shirt" | "uncle" | "cool" | "kurta" | "girl" | "aunty" | "groom";
type Slice = { n: number; i: number; at: number[] };
const MODELS = new Map<Look, THREE.BufferGeometry[]>(); let sheet: THREE.Texture | null = null;
/** Where arms and legs turn. */
export const HIP = 0.62, KNEE = 0.335, SHOULDER = 0.965, ELBOW = 0.68;

export function loadPeople(bin: ArrayBuffer, picture: ImageBitmap | HTMLImageElement) {
  const size = new Uint32Array(bin, 0, 1)[0], from = 4 + size, info = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, size))) as { models: Record<Look, Slice[]> };
  for (const [name, all] of Object.entries(info.models) as [Look, Slice[]][]) MODELS.set(name, all.map(({ n, i, at }) => {
    const g = new THREE.BufferGeometry(), p = new Int16Array(bin, from + at[0], n * 4), place = new Float32Array(n * 3); for (let k = 0; k < n; k++) for (let a = 0; a < 3; a++) place[k * 3 + a] = (p[k * 4 + a] / 32767) * 1.5;
    g.setAttribute("position", new THREE.BufferAttribute(place, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bin, from + at[1], n * 4), 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(bin, from + at[2], n * 2), 2, true));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(bin, from + at[3], n * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(bin, from + at[4], n * 4), 4, true)); g.setAttribute("aCloth", new THREE.BufferAttribute(new Uint8Array(bin, from + at[5], n * 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, from + at[6], i), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.62, 0), 0.75); return g;
  }));
  sheet = new THREE.Texture(picture as HTMLImageElement); sheet.colorSpace = THREE.SRGBColorSpace; sheet.flipY = false; sheet.anisotropy = 4; sheet.needsUpdate = true;
}
/** One of the three versions: 0 from close by, 2 from far away. The numbers are shared, so other values can be added for each copy. */
export function model(look: Look, far: 0 | 1 | 2) { const from = MODELS.get(look)![far], g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(from.attributes)) g.setAttribute(k, a); g.setIndex(from.index); g.boundingSphere = from.boundingSphere; return g; }

// ---- Cloth and skin -------------------------------------------------------------------------------------------------
/** Cloth in the picture is grey, and this makes that grey count as white. */
const LIFT = 1 / ((153 / 255 + 0.055) / 1.055) ** 2.4;
export const HAIR = "#1d1512";
const base = () => new THREE.MeshLambertMaterial({ map: sheet, alphaTest: 0.42, side: THREE.DoubleSide });
/** Light on hair and skin at the edges, and never quite black in the shade. */
const SOFT = "#include <opaque_fragment>";
export type Tints = { shirt: THREE.Color; trousers: THREE.Color; skin: THREE.Color; hair: THREE.Color };
/** For one person: colours as given. */
export function clothed(t: Tints) {
  const m = base(), list = [new THREE.Color(1, 1, 1), t.shirt, t.trousers, t.skin, t.hair];
  m.onBeforeCompile = (s) => { s.uniforms.uTint = { value: list }; s.vertexShader = `attribute vec4 aCloth; uniform vec3 uTint[5]; varying vec3 vTint;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\nint part = int(aCloth.x + 0.5); vTint = uTint[part] * (part == 0 || part == 3 ? 1.0 : ${LIFT.toFixed(3)});`); s.fragmentShader = `varying vec3 vTint;\n${s.fragmentShader}`.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vTint;").replace("#include <opaque_fragment>", SOFT); };
  m.customProgramCacheKey = () => "clothed"; return m;
}
/** Everybody holds still, and where they stand decides how they look. */
const STILL = "vec2 aStep = vec2(0.0); float aLook = 0.0;";
/** For many at once: aStep is how far they are in their step and how big it is, aLook picks skin, hair and trousers. The shirt is the colour of the copy. */
export function dressed(still = false) {
  const m = base();
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec4 aCloth; attribute vec4 skinIndex; attribute vec4 skinWeight; ${still ? STILL : "attribute vec2 aStep; attribute float aLook;"} varying vec3 vTint;
      vec2 turned(vec2 p, float a) { float c = cos(a), k = sin(a); return vec2(p.x * c - p.y * k, p.x * k + p.y * c); }
      vec2 swung(vec2 p, float b, float on) {
        if (b < 0.5) return p; float side = mod(b, 2.0) > 0.5 ? 1.0 : -1.0, go = sin(aStep.x) * side * aStep.y;
        if (b < 2.5 || (b > 4.5 && b < 6.5)) { if (b > 4.5) { vec2 at = vec2(0.0, ${KNEE}) * on; p = turned(p - at, -(0.05 + max(0.0, cos(aStep.x) * side) * 0.95) * aStep.y) + at; } vec2 at = vec2(0.0, ${HIP}) * on; return turned(p - at, go * 0.5) + at; }
        if (b > 6.5) { vec2 at = vec2(0.0, ${ELBOW}) * on; p = turned(p - at, 0.16 + (0.22 - go * 0.3) * aStep.y) + at; } vec2 at = vec2(0.0, ${SHOULDER}) * on; return turned(p - at, -go * 0.42) + at; }
      vec2 worn(vec2 p, float on) { return swung(p, skinIndex.x, on) * skinWeight.x + (skinWeight.y > 0.0 ? swung(p, skinIndex.y, on) * skinWeight.y : vec2(0.0)) + (skinWeight.z > 0.0 ? swung(p, skinIndex.z, on) * skinWeight.z : vec2(0.0)) + p * skinWeight.w; }
      vec3 pick(float n) { float k = fract(aLook * n); return vec3(k, fract(k * 7.3), fract(k * 13.7)); }\n${s.vertexShader}`
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${still ? "aLook = fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.17);" : ""}\nobjectNormal.xy = worn(objectNormal.xy, 0.0);`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        transformed.xy = worn(transformed.xy, 1.0); vec3 k = pick(3.17 + aCloth.x * 2.3); vec3 shirt = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          shirt = instanceColor.rgb;
        #endif
        vTint = aCloth.x < 0.5 ? vec3(1.0) : aCloth.x < 1.5 ? shirt * ${LIFT.toFixed(3)} : aCloth.x < 2.5 ? ${LIFT.toFixed(3)} * (k.x < 0.34 ? vec3(0.045, 0.075, 0.15) : k.x < 0.52 ? vec3(0.02, 0.022, 0.028) : k.x < 0.68 ? vec3(0.27, 0.2, 0.11) : k.x < 0.86 ? vec3(0.09, 0.09, 0.1) : vec3(0.12, 0.2, 0.32))
          : aCloth.x < 3.5 ? mix(vec3(0.5, 0.46, 0.43), vec3(1.2, 1.16, 1.12), k.x) : ${LIFT.toFixed(3)} * (k.x > 0.87 ? vec3(0.2, 0.19, 0.18) : vec3(0.013, 0.009, 0.007));`)
      .replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = vec3(1.0);\n#endif");
    s.fragmentShader = `varying vec3 vTint;\n${s.fragmentShader}`.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vTint;").replace("#include <opaque_fragment>", SOFT);
  };
  m.customProgramCacheKey = () => `dressed${still}`; return m;
}

// ---- People who move ------------------------------------------------------------------------------------------------
/** Arms and legs of somebody: left leg, right leg, left arm, right arm. Below each hangs a knee or an elbow. */
export type Limb = THREE.Bone & { low: THREE.Bone };
export type Person = { body: THREE.Group; limbs: Limb[]; mesh: THREE.SkinnedMesh; tints: Tints; /** Simpler when far away. */ far: (away: number) => void };
const tint = (c: string) => new THREE.Color(c);
export function person(look: Look, shirt: string, trousers: string, skin = 1): Person {
  const near = model(look, 0), away = model(look, 1), tints: Tints = { shirt: tint(shirt), trousers: tint(trousers), skin: new THREE.Color(skin, skin * 0.99, skin * 0.98), hair: tint(look === "aunty" ? "#3a3532" : HAIR) };
  const body = new THREE.Group(), bone = (y: number, z: number) => { const b = new THREE.Bone(); b.position.set(0, y, z); return b; }, root = bone(0, 0), limb = (y: number, low: number, z: number) => { const b = bone(y, z) as Limb; b.low = bone(low - y, 0); b.add(b.low); return b; };
  const limbs = [limb(HIP, KNEE, 0.06), limb(HIP, KNEE, -0.06), limb(SHOULDER, ELBOW, 0.13), limb(SHOULDER, ELBOW, -0.13)], mesh = new THREE.SkinnedMesh(near, clothed(tints)); body.add(mesh, root, ...limbs); body.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([root, ...limbs, ...limbs.map((l) => l.low)])); mesh.castShadow = true; mesh.receiveShadow = false; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.1);
  return { body, limbs, mesh, tints, far: (d) => { const g = d > 1 ? away : near; if (mesh.geometry !== g) mesh.geometry = g; } };
}

// ---- People who hold still ------------------------------------------------------------------------------------------
/** Angles of the legs, knees, arms and elbows, and how far the trunk leans. */
export type Pose = { legs: [number, number]; knees: [number, number]; arms: [number, number]; elbows: [number, number]; lean?: number; /** How far the hips are above their place when standing. */ up?: number; ahead?: number; /** Knees apart. */ wide?: number };
export const POSES = {
  bench: { legs: [1.5, 1.45], knees: [-1.45, -1.5], arms: [0.5, 0.42], elbows: [0.9, 1], up: -0.2, wide: 0.12 },
  handle: { legs: [0.03, -0.05], knees: [-0.04, -0.1], arms: [2.75, 0.05], elbows: [0.35, 0.2] },
  ride: { legs: [1.12, 1.12], knees: [-1.35, -1.35], arms: [0.98, 0.98], elbows: [0.35, 0.35], lean: -0.1, up: -0.16, wide: 0.42 },
  driver: { legs: [1.35, 1.35], knees: [-1.4, -1.4], arms: [0.85, 0.85], elbows: [0.75, 0.75], up: -0.2, wide: 0.35 },
  behind: { legs: [1.2, 1.2], knees: [-1.5, -1.5], arms: [0.7, 0.55], elbows: [0.8, 0.9], up: -0.12, wide: 0.5 },
  cheer: { legs: [0.08, -0.08], knees: [-0.1, -0.05], arms: [2.75, 2.6], elbows: [0.3, 0.5] },
} satisfies Record<string, Pose>;
/** Somebody in a pose, as numbers that no longer need bones. */
export function posed(look: Look, far: 0 | 1 | 2, pose: Pose) {
  const g = model(look, far), p = g.getAttribute("position"), n = g.getAttribute("normal"), bi = g.getAttribute("skinIndex"), bw = g.getAttribute("skinWeight"), P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3), M: THREE.Matrix4[] = [], m = (y: number, a: number, side = 0) => new THREE.Matrix4().makeTranslation(0, y, 0).multiply(new THREE.Matrix4().makeRotationY(side)).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeTranslation(0, -y, 0));
  const all = new THREE.Matrix4().makeTranslation(pose.ahead ?? 0, pose.up ?? 0, 0), trunk = all.clone().multiply(m(HIP, pose.lean ?? 0)), w = pose.wide ?? 0; M.push(trunk);
  const legs = [0, 1].map((i) => all.clone().multiply(m(HIP, pose.legs[i], (i ? 1 : -1) * w * 0.5))), arms = [0, 1].map((i) => trunk.clone().multiply(m(SHOULDER, pose.arms[i] - (pose.lean ?? 0)))); M.push(...legs, ...arms, ...legs.map((l, i) => l.clone().multiply(m(KNEE, pose.knees[i]))), ...arms.map((l, i) => l.clone().multiply(m(ELBOW, pose.elbows[i]))));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { a.set(0, 0, 0); b.set(0, 0, 0); for (let k = 0; k < 4; k++) { const s = bw.getComponent(i, k); if (!s) continue; const x = M[bi.getComponent(i, k)]; a.addScaledVector(c.fromBufferAttribute(p, i).applyMatrix4(x), s); b.addScaledVector(d.fromBufferAttribute(n as THREE.BufferAttribute, i).transformDirection(x), s); } a.toArray(P, i * 3); b.normalize().toArray(N, i * 3); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(p.count * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(Uint8Array.from({ length: p.count * 4 }, (_, i) => (i % 4 ? 0 : 255)), 4, true)); g.computeBoundingSphere(); return g;
}
/** Standing behind a counter. */
export const standing = (look: Look, far: 0 | 1 | 2) => posed(look, far, { legs: [0.02, -0.03], knees: [-0.05, -0.05], arms: [0.55, 0.75], elbows: [0.95, 0.7] });
/** Somebody on a saddle or a seat, to be put into a vehicle. */
export function seated(look: Look, shirt: string, trousers: string, pose: Pose, far: 0 | 1 | 2 = 0) { const who = person(look, shirt, trousers), m = new THREE.Mesh(posed(look, far, pose), who.mesh.material); m.castShadow = true; return m; }
/** Somebody made of plain colours, to be built into another model. White is what takes the colour of the copy. */
export function painted(look: Look, far: 1 | 2, pose: Pose, colours: { shirt: string; trousers: string }, put: THREE.Matrix4) {
  const g = posed(look, far, pose).toNonIndexed(), c = g.getAttribute("aCloth"), n = c.count, col = new Float32Array(n * 3), t = [null, colours.shirt, colours.trousers, "#e8dcd2", HAIR].map((x) => (x ? new THREE.Color(x) : null)), l = new THREE.Color();
  for (let i = 0; i < n; i++) { const part = c.getX(i), k = t[part]; l.setRGB(c.getY(i) / 255, c.getZ(i) / 255, c.getW(i) / 255, THREE.SRGBColorSpace); if (k) { const s = part === 3 ? 1 : LIFT; l.setRGB(l.r * k.r * s, l.g * k.g * s, l.b * k.b * s); if (part === 1 && colours.shirt === "#ffffff") l.set("#ffffff"); } l.toArray(col, i * 3); }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", g.getAttribute("position")); out.setAttribute("normal", g.getAttribute("normal")); out.setAttribute("color", new THREE.BufferAttribute(col, 3)); out.setAttribute("aPart", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return out.applyMatrix4(put);
}
/** A group of people in one pose, each with a look of their own. */
export function group(look: Look, n: number, far: 0 | 1 | 2, pose?: Pose) { const g = pose ? posed(look, far, pose) : model(look, far); g.setAttribute("aStep", new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("aLook", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 0.618034 + look.length * 0.21) % 1), 1)); return g; }
/** Which model somebody is, always the same one for the same name. */
export function lookOf(name: string, woman: boolean): Look { const fixed = WHO[name]; if (fixed) return fixed; if (/ aunty$/.test(name)) return "aunty"; if (/didi$/i.test(name)) return "girl"; if (/ (uncle|kaka|sir)$/.test(name)) return "uncle"; let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997; return woman ? (h % 2 ? "kurta" : "girl") : (["tee", "shirt", "cool"] as const)[h % 3]; }
const WHO: Record<string, Look> = { Guard: "uncle", Ani: "tee", Groom: "groom", Bot: "kurta", Mummy: "aunty", Krish: "cool", "Guard More": "uncle", "Guard Sawant": "uncle", "Sridhar sir": "uncle" };
