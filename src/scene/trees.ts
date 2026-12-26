import * as THREE from "three";
import { grainy } from "./grain";

const GREENS = ["#6f9a4c", "#83ab57", "#5c8a4b", "#94b565", "#73a05e"].map((c) => new THREE.Color(c));

/** Round, low trees, split into tiles like the buildings. */
export function makeTrees(data: Int32Array, share: number, clear: (readonly [number, number, number])[] = [], inTheWay: (x: number, z: number, r: number) => boolean = () => false) {
  const group = new THREE.Group(), tile = 60, tiles = new Map<string, number[]>();
  for (let i = 0; i < (data.length / 3) * share; i++) { if (clear.some(([x, z, r]) => Math.hypot(data[i * 3] / 100 - x, data[i * 3 + 1] / 100 - z) < r + 0.2) || inTheWay(data[i * 3] / 100, data[i * 3 + 1] / 100, data[i * 3 + 2] / 200)) continue; const k = `${Math.floor(data[i * 3] / 100 / tile)},${Math.floor(data[i * 3 + 1] / 100 / tile)}`; const list = tiles.get(k); if (list) list.push(i); else tiles.set(k, [i]); }
  const ball = new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.85, 1).translate(0, 0.38, 0), material = grainy(new THREE.MeshLambertMaterial({ flatShading: true }), "leaf"), o = new THREE.Object3D();
  for (const list of tiles.values()) {
    const mesh = new THREE.InstancedMesh(ball, material, list.length);
    list.forEach((i, n) => { const s = data[i * 3 + 2] / 100; o.position.set(data[i * 3] / 100, 0, data[i * 3 + 1] / 100); o.rotation.y = i; o.scale.set(s, s * (0.8 + (i % 5) * 0.12), s); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, GREENS[i % GREENS.length]); });
    mesh.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }
  return group;
}
