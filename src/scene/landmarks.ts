import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Track, type City } from "../sim/city";
import { place } from "../sim/scenarios";
import { trackHeight } from "./ground";
import { MODELS } from "./models";

export type Solid = [geometry: THREE.BufferGeometry, x: number, y: number, z: number, colour: string, turn?: number];
export const block = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
export const tube = (r: number, h: number, top = r, sides = 12) => new THREE.CylinderGeometry(top, r, h, sides).translate(0, h / 2, 0);
export const dome = (r: number, tall = 1) => new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1);

export function solid(parts: Solid[]) {
  return mergeGeometries(parts.map(([g, x, y, z, colour, turn = 0]) => {
    const n = g.index ? g.toNonIndexed() : g; n.rotateY(turn); n.translate(x, y, z); n.deleteAttribute("uv");
    const c = new THREE.Color(colour), count = n.getAttribute("position").count, a = new Float32Array(count * 3); for (let i = 0; i < count; i++) a.set([c.r, c.g, c.b], i * 3);
    n.setAttribute("color", new THREE.BufferAttribute(a, 3)); return n;
  }));
}

export const LANDMARKS: [name: string, lon: number, lat: number][] = [
  ["Bandra-Worli Sea Link", 72.818, 19.031], ["Airport", 72.869, 19.09], ["Sanjay Gandhi National Park", 72.91, 19.225], ["Powai Lake", 72.905, 19.1275], ["Mahalaxmi Racecourse", 72.8208, 18.9865],
];

/** Hand-made models, drawn larger than life so that they can be found from high up. */
/** The name of what is hidden while somebody walks in the street. */
export const MAP_ONLY = "station houses";
export function makeLandmarks(city: City) {
  const group = new THREE.Group(), material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const put = (parts: Solid[], x: number, z: number, turn = 0, size = 1) => { const m = new THREE.Mesh(solid(parts), material); m.position.set(x, 0, z); m.rotation.y = turn; m.scale.setScalar(size); m.castShadow = true; group.add(m); return m; };

  // Sea Link: two pylons shaped like an upside-down Y, with fans of cables along the real road.
  const link = city.roads.filter((r) => r[5] >= 0 && city.roadNames[r[5]] === "Bandra-Worli Sea Link").map((r) => [city.roadNodes[r[0] * 2], city.roadNodes[r[0] * 2 + 1], city.roadNodes[r[1] * 2], city.roadNodes[r[1] * 2 + 1]]);
  const span = link.sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1])).slice(0, 2);
  const cables: number[] = [];
  for (const [ax, az, bx, bz] of span) {
    const x = (ax + bx) / 2, z = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, tall = 3.4;
    const leg = (s: number): Solid => [new THREE.BoxGeometry(0.16, 2.1, 0.16).rotateX(s * 0.24).translate(0, 1, s * 0.27), 0, -0.05, 0, "#f3efe4"];
    put([leg(1), leg(-1), [tube(0.1, 1.5, 0.05, 6), 0, 1.95, 0, "#f3efe4"]], x, z, -Math.atan2(uz, ux));
    for (let k = 1; k <= 9; k++) for (const s of [-1, 1]) for (const side of [-0.26, 0.26]) cables.push(x, tall - k * 0.1, z, x + ux * s * k * (l / 21) - uz * side, 0.03, z + uz * s * k * (l / 21) + ux * side);
  }
  const lines = new THREE.BufferGeometry(); lines.setAttribute("position", new THREE.Float32BufferAttribute(cables, 3));
  group.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: "#fbf8ef", transparent: true, opacity: 0.85 })));

  const stone = "#d9b27c", dark = "#a67c4c";
  put([[block(0.42, 0.62, 0.5), 0, 0, -0.62, stone], [block(0.42, 0.62, 0.5), 0, 0, 0.62, stone], [block(0.42, 0.34, 1.75), 0, 0.62, 0, stone], [block(0.46, 0.06, 1.85), 0, 0.96, 0, dark], [dome(0.3, 0.8), 0, 1.02, 0, dark], ...[-0.24, 0.24].flatMap((x) => [-0.86, -0.36, 0.36, 0.86].map((z): Solid => [tube(0.06, 1.2, 0.045, 8), x, 0, z, dark]))], ...place(72.8347, 18.9219), 0.35);
  put([[block(0.7, 0.5, 2.8), 0, 0, 0, stone], [block(1.3, 0.48, 0.55), -0.5, 0, -1.15, stone], [block(1.3, 0.48, 0.55), -0.5, 0, 1.15, stone], [block(0.75, 0.9, 0.75), 0, 0, 0, dark], [tube(0.32, 0.3, 0.3, 8), 0, 0.9, 0, stone], [dome(0.34, 1.35), 0, 1.2, 0, "#8d9a86"], [tube(0.03, 0.4, 0.01, 6), 0, 1.6, 0, dark],
    ...[-1.38, -0.6, 0.6, 1.38].flatMap((z): Solid[] => [[tube(0.13, 0.85, 0.11, 8), -0.32, 0, z, stone], [new THREE.ConeGeometry(0.15, 0.36, 8).translate(0, 0.18, 0), -0.32, 0.85, z, "#8d9a86"]])], ...place(72.8362, 18.9402), 0.15);
  put([[tube(1.1, 0.14, 1), 0, -0.1, 0, "#cdbf9f"], [block(0.75, 0.42, 0.75), 0, 0.04, 0, "#ffffff"], [dome(0.3, 1.25), 0, 0.46, 0, "#ffffff"], [tube(0.09, 1.05, 0.06, 8), 0.65, 0.04, 0.4, "#ffffff"], [dome(0.1, 1.5), 0.65, 1.09, 0.4, "#ffffff"], [block(3.6, 0.05, 0.12), 2.4, -0.02, 0, "#cdbf9f"]], ...place(72.809, 18.9828));
  put([[block(3.6, 0.32, 1.1), 0, 0, 0, "#f4f4f0"], [block(3.9, 0.06, 1.5), 0, 0.32, 0, "#ffffff"], [block(0.24, 1.1, 0.24), 2.4, 0, 0.8, "#e8e6de"], [block(0.42, 0.22, 0.42), 2.4, 1.1, 0.8, "#4d6470"]], ...place(72.8745, 19.0975));

  // Station buildings: a long roof over the platforms, lined up with the track. Only for the map, down on the street there are real platforms.
  const roofs: Solid[] = [], piers: Solid[] = [];
  for (const line of city.lines) {
    if (line.underground) continue;
    const track = new Track(line.path), out = [0, 0, 0], y = trackHeight(line), local = line.kind === "local";
    for (const s of line.stops) {
      track.point(s.at, out); const side = local ? 0.44 : 0.3, nx = -Math.sin(out[2]), nz = Math.cos(out[2]);
      for (const k of [-1, 1]) roofs.push([block(local ? 2.4 : 1.4, 0.05, 0.22), out[0] + nx * side * k, y, out[1] + nz * side * k, "#d9d2c4", -out[2]], [block(local ? 2 : 1.3, 0.035, 0.26), out[0] + nx * side * k, y + 0.24, out[1] + nz * side * k, local ? "#93a7ab" : "#dfe5e4", -out[2]]);
    }
    if (!local) for (let d = 0.6; d < track.length; d += 1.1) { track.point(d, out); piers.push([block(0.07, y, 0.07), out[0], 0, out[1], "#c9c3b6", -out[2]]); }
  }
  const stations = new THREE.Mesh(solid(roofs), material), under = new THREE.Mesh(solid(piers), material); stations.name = MAP_ONLY; stations.castShadow = under.castShadow = true; group.add(stations, under);
  return group;
}

/** Planes that come in from the east, land, and climb out over the sea. */
export class Planes {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh; private readonly m = new THREE.Object3D();
  constructor(private readonly runway: number[]) { this.mesh = new THREE.InstancedMesh(MODELS.plane(), new THREE.MeshLambertMaterial({ vertexColors: true }), 4); this.mesh.frustumCulled = false; this.group.add(this.mesh); }
  update(clock: number, size: number) {
    const [x0, z0, x1, z1] = this.runway;
    for (let i = 0; i < 4; i++) {
      const t = (clock / 60 + i / 4) % 1, far = (t - 0.5) * 2, ground = 0.09, off = Math.max(0, Math.abs(far) - ground), x = (x0 + x1) / 2 - far * 210;
      this.m.position.set(x, 0.05 + off ** 1.15 * (far < 0 ? 26 : 38), (z0 + z1) / 2); this.m.rotation.set(0, Math.PI, off > 0 ? (far < 0 ? 0.05 : -0.16) * Math.min(1, off * 8) : 0); this.m.scale.setScalar(size); this.m.updateMatrix(); this.mesh.setMatrixAt(i, this.m.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
