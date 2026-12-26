import * as THREE from "three";

/** What the camera sees, and how far shadows reach. Whatever is in neither is not sent to the graphics card. */
class Seen {
  /** Off while the map is shown from above. */ on = false; x = 0; z = 0; /** Things nearer than this throw a shadow that can be seen. */ cast = 4;
  private readonly frustum = new THREE.Frustum(); private readonly m = new THREE.Matrix4();
  look(camera: THREE.PerspectiveCamera, at: { x: number; z: number }, cast: number) { camera.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.x = at.x; this.z = at.z; this.cast = cast; this.on = true; }
  sees(x: number, y: number, z: number, r: number) { for (const p of this.frustum.planes) { const n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; }
  shades(x: number, z: number, r: number) { const a = x - this.x, b = z - this.z, c = this.cast + r; return a * a + b * b < c * c; }
}
export const SEEN = new Seen();

/** How far a model reaches from its own middle. */
export const reachOf = (g: THREE.BufferGeometry) => { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!; return s.center.length() + s.radius; };

type Many = THREE.InstancedMesh & { userData: { all?: number; near?: number; /** A simpler model throws the shadow. */ stand?: boolean } };
const move = (a: { array: ArrayLike<number>; itemSize: number }, from: number, to: number) => { const l = a.array as Float32Array, n = a.itemSize; for (let i = 0; i < n; i++) l[to * n + i] = l[from * n + i]; };
const swap = (a: { array: ArrayLike<number>; itemSize: number }, p: number, q: number) => { const l = a.array as Float32Array, n = a.itemSize; for (let i = 0; i < n; i++) { const k = l[p * n + i]; l[p * n + i] = l[q * n + i]; l[q * n + i] = k; } };

/** Of the first n copies, keeps those that matter, with the ones that throw a shadow first. more are other values each copy has. */
export function settle(mesh: THREE.InstancedMesh, n: number, reach: number, more: THREE.InstancedBufferAttribute[] = []) {
  const all = mesh.instanceColor ? [mesh.instanceMatrix, mesh.instanceColor, ...more] : [mesh.instanceMatrix, ...more], m = mesh.instanceMatrix.array, u = (mesh as Many).userData; let near = 0;
  if (!SEEN.on) near = n;
  else for (let i = 0; i < n; ) {
    const o = i * 16, x = m[o + 12], z = m[o + 14], r = reach * Math.sqrt(Math.max(m[o] ** 2 + m[o + 1] ** 2 + m[o + 2] ** 2, m[o + 4] ** 2 + m[o + 5] ** 2 + m[o + 6] ** 2, m[o + 8] ** 2 + m[o + 9] ** 2 + m[o + 10] ** 2)), shade = (mesh.castShadow || u.stand) && SEEN.shades(x, z, r);
    if (!shade && !SEEN.sees(x, m[o + 13], z, r)) { n--; if (i < n) for (const a of all) move(a, n, i); continue; }
    if (shade) { if (near !== i) for (const a of all) swap(a, near, i); near++; } i++;
  }
  if (u.all === undefined) { mesh.onBeforeShadow = () => { mesh.count = u.near!; }; mesh.onBeforeRender = () => { mesh.count = u.all!; }; }
  u.all = n; u.near = near; mesh.count = n; mesh.visible = n > 0; if (n) for (const a of all) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}

/** A simpler model that throws the shadows of another one. Nobody can tell from the ground. */
export function shadowOf(mesh: THREE.InstancedMesh, simple: THREE.BufferGeometry) {
  const s = new THREE.InstancedMesh(simple, new THREE.MeshBasicMaterial(), 0), u = (mesh as Many).userData; s.instanceMatrix = mesh.instanceMatrix; s.frustumCulled = false; s.castShadow = true; mesh.castShadow = false; u.stand = true;
  s.onBeforeShadow = () => { s.count = mesh.visible ? (u.near ?? 0) : 0; }; s.onBeforeRender = () => { s.count = 0; }; return s;
}

/** Something hidden does not work out where its parts are. */
export function idle<T extends THREE.Object3D>(o: T) { o.updateMatrixWorld = function (force?: boolean) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force); }; return o; }

/** Moves the face of some water. wave gives the height, and how steep it is along x and along z. */
export function ripple(g: THREE.BufferGeometry, wave: (x: number, z: number, out: number[]) => void) {
  const p = g.getAttribute("position") as THREE.BufferAttribute, q = g.getAttribute("normal") as THREE.BufferAttribute, a = p.array as Float32Array, b = q.array as Float32Array, w = [0, 0, 0];
  for (let i = 0; i < a.length; i += 3) { wave(a[i], a[i + 2], w); const l = 1 / Math.sqrt(1 + w[1] * w[1] + w[2] * w[2]); a[i + 1] = w[0]; b[i] = -w[1] * l; b[i + 1] = l; b[i + 2] = -w[2] * l; } p.needsUpdate = q.needsUpdate = true;
}
