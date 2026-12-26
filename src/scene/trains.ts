import * as THREE from "three";
import { Track, type City } from "../sim/city";
import { trackHeight } from "./ground";
import { MODELS } from "./models";
import { paint, REAL } from "./real";
import { reachOf, settle, shadowOf } from "./seen";

/** Trains bend along their track one coach at a time. */
export class Trains {
  readonly group = new THREE.Group(); /** The train whose middle coaches are drawn from the inside instead. */ hollow = -1; /** No other train is drawn right here, where it would stand in front of the camera. */ clear: { x: number; z: number } | null = null;
  private readonly tracks: Track[]; private readonly height: number[]; readonly lines: number[]; private readonly coaches: number[];
  /** Where the player is. Trains near them have doors, windows and wheels. */ street: { x: number; z: number } | null = null;
  /** Coaches and cabs: as on the map, close by, and further down the line. */ private readonly rakes: [THREE.InstancedMesh, THREE.InstancedMesh][];
  private last: Float32Array; private now: Float32Array;
  private readonly at = [0, 0, 0]; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();

  constructor(city: City, lines: number[]) {
    this.tracks = city.lines.map((l) => new Track(l.path)); this.height = city.lines.map(trackHeight); this.lines = lines;
    this.coaches = lines.map((l) => (city.lines[l].kind === "local" ? 7 : 4));
    this.last = new Float32Array(lines.length * 3).fill(-1); this.now = this.last.slice();
    const make = (g: THREE.BufferGeometry, n: number, m: THREE.Material = new THREE.MeshLambertMaterial({ vertexColors: true })) => { const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, new THREE.Color()); this.group.add(mesh); return mesh; };
    this.rakes = [[make(MODELS.coach(), lines.length * 5), make(MODELS.cab(), lines.length * 2)], [make(REAL.coach(), 60, paint()), make(REAL.cab(), 30, paint())], [make(REAL.coach(true), lines.length * 5, paint()), make(REAL.cab(true), lines.length * 2, paint())]];
    this.group.add(shadowOf(this.rakes[1][0], REAL.coach(true)), shadowOf(this.rakes[1][1], REAL.cab(true)));
    this.colours = city.lines.map((l) => new THREE.Color(l.colour).lerp(new THREE.Color("#ffffff"), 0.1));
  }
  private readonly colours: THREE.Color[];

  show(trains: Float32Array) { const old = this.last; this.last = this.now; this.now = old.length === trains.length ? old : new Float32Array(trains.length); this.now.set(trains); }

  private distance(t: number, mix: number) {
    const b = this.now[t * 3], a = this.last[t * 3];
    return b < 0 ? -1 : a < 0 || this.last[t * 3 + 1] !== this.now[t * 3 + 1] || Math.abs(a - b) > 30 ? b : a + (b - a) * mix;
  }
  /** Position of a train, for the camera to follow. */
  place(t: number, mix: number) { const d = this.distance(t, mix); this.tracks[this.lines[t]].point(Math.max(0, d), this.at); return this.at; }

  update(mix: number, size: number) {
    const count = this.rakes.map(() => [0, 0]), up = new THREE.Vector3(0, 1, 0);
    for (let t = 0; t < this.lines.length; t++) {
      const d = this.distance(t, mix); if (d < 0) continue;
      const l = this.lines[t], way = this.now[t * 3 + 1] ? -1 : 1, n = this.coaches[t], long = size * (n > 4 ? 1 : 0.8);
      for (let k = 0; k < n; k++) {
        if (t === this.hollow && k > 1 && k < 5) continue;
        const along = d - way * (k - (n - 1) / 2) * long * 1.03; if (along < 0 || along > this.tracks[l].length) continue;
        this.tracks[l].point(along, this.at); if (this.clear && t !== this.hollow && Math.hypot(this.at[0] - this.clear.x, this.at[1] - this.clear.z) < 0.75) continue;
        const end = k === 0 || k === n - 1, facing = (way > 0 ? 0 : Math.PI) + (k === n - 1 ? Math.PI : 0), side = size * 0.2 * way;
        this.p.set(this.at[0] + Math.sin(this.at[2]) * side, this.height[l], this.at[1] - Math.cos(this.at[2]) * side);
        this.q.setFromAxisAngle(up, -this.at[2] + facing); this.s.setScalar(long); this.s.y = this.s.z = size; this.m.compose(this.p, this.q, this.s);
        const away = this.street ? Math.hypot(this.at[0] - this.street.x, this.at[1] - this.street.z) : 0; if (away > 40) continue;
        const set = !this.street ? 0 : away < 2.6 ? 1 : away < 9 ? 2 : 0, kind = end ? 1 : 0, mesh = this.rakes[set][kind]; if (count[set][kind] >= mesh.instanceMatrix.count) continue; const i = count[set][kind]++;
        mesh.setMatrixAt(i, this.m); mesh.setColorAt(i, this.colours[l]);
      }
    }
    this.rakes.forEach((pair, set) => pair.forEach((m, kind) => settle(m, count[set][kind], reachOf(m.geometry))));
  }
}
