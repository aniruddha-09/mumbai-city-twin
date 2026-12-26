import * as THREE from "three";
import type { City } from "../sim/city";
import { grainy } from "./grain";
import { Ribbons } from "./ribbon";

const shape = (ring: number[], holes: number[][] = []) => {
  const points = (r: number[]) => { const out: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], -r[i + 1])); return out; };
  const s = new THREE.Shape(points(ring)); s.holes.push(...holes.map((h) => new THREE.Path(points(h)))); return s;
};
const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
const ROAD = new THREE.Color("#b7b4ad"), BIG_ROAD = new THREE.Color("#8b8a89"), SLOW = new THREE.Color("#f0931e"), JAMMED = new THREE.Color("#d3202b"), CLOSED = new THREE.Color("#33363b"), WATER = new THREE.Color("#4b93a8");

export class Ground {
  readonly group = new THREE.Group();
  readonly sea: THREE.Mesh;
  /** Pale paper on the map, dusty earth on the street. */ private readonly soil = grainy(new THREE.MeshLambertMaterial({ color: "#f1ebdc" }), "earth") as THREE.MeshLambertMaterial;
  private readonly wards: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly glow: number[]; private readonly goal: number[];
  /** On the street a road is grey, however full it is, and areas do not glow. */
  private street = false; private tracks: THREE.Mesh | null = null;
  get plain() { return this.street; }
  /** The coloured line on the tracks goes under the rails that are laid on the street. */
  set plain(on: boolean) { this.street = on; this.soil.color.set(on ? "#cdbd9c" : "#f1ebdc"); const m = this.tracks?.material as THREE.Material | undefined; if (m) { m.polygonOffset = !on; m.needsUpdate = true; } }
  private reach = false; private readonly dashes: THREE.LineSegments; private readonly roads: THREE.Mesh; private readonly city: City;

  constructor(city: City) {
    this.city = city;
    const layer = (mesh: THREE.Mesh, order: number) => { mesh.renderOrder = order; this.group.add(mesh); return mesh; };
    const painted = (colour: string, order: number) => new THREE.MeshLambertMaterial({ color: colour, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order });

    this.sea = new THREE.Mesh(flat(new THREE.PlaneGeometry(4000, 4000)), new THREE.MeshLambertMaterial({ color: "#8ccfd2" }));
    this.sea.position.set((city.box.x0 + city.box.x1) / 2, -0.32, (city.box.z0 + city.box.z1) / 2); this.group.add(this.sea);

    // Land is a thick slab, so the coast reads as the edge of a model.
    const slab = new THREE.ExtrudeGeometry(city.land.map(([outer, ...holes]) => shape(outer, holes)), { depth: 0.55, bevelEnabled: false }); flat(slab); slab.translate(0, -0.55, 0);
    const land = new THREE.Mesh(slab, [this.soil, new THREE.MeshLambertMaterial({ color: "#c9b793" })]); land.receiveShadow = true; layer(land, 0);

    // Tidal flats and mangroves in the far corners would look bare, so parks get a second, darker tone.
    const green = layer(new THREE.Mesh(flat(new THREE.ShapeGeometry(city.green.map((g) => shape(g.ring)))), painted("#b3cf8e", 1)), 1); green.receiveShadow = true;
    layer(new THREE.Mesh(flat(new THREE.ShapeGeometry(shape(city.airport))), painted("#c9ccc4", 1)), 1);
    layer(new THREE.Mesh(flat(new THREE.ShapeGeometry(city.lakes.map((l) => shape(l.ring)))), painted("#6fafb9", 2)), 2);
    const runways = new Ribbons(); for (const r of city.runways) { runways.add(r, 0.5, new THREE.Color("#6f7275"), 0); runways.add(r, 0.03, new THREE.Color("#ffffff"), 0); }
    layer(runways.mesh({ depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, }), 3);

    // One sheet per area. It turns red as people there get stuck.
    for (const w of city.wards) this.wards.push(this.sheet(new THREE.ShapeGeometry(w.rings.map((r) => shape(r)))));
    for (const z of city.zones) if (z[1] < 0) { const c = new THREE.CircleGeometry(10, 40); c.translate(city.roadNodes[z[0] * 2], -city.roadNodes[z[0] * 2 + 1], 0); this.wards.push(this.sheet(c)); }
    // Towns outside the city have no border of their own here, so in the gang war they get the land around them.
    for (const o of OUTSIDE) for (const [ring] of city.land) { const r = clip(ring, o); if (r.length > 6) { const m = this.sheet(new THREE.ShapeGeometry(shape(r))); this.outside.push({ m, i: city.wards.length + city.zones.filter((z) => z[1] < 0).findIndex((z) => z[4] === o.name) }); } }
    this.glow = this.wards.map(() => 0); this.goal = this.wards.map(() => 0);

    const roads = new Ribbons();
    city.roads.forEach(([a, b, , lanes, , name]) => roads.add([city.roadNodes[a * 2], city.roadNodes[a * 2 + 1], city.roadNodes[b * 2], city.roadNodes[b * 2 + 1]], 0.05 + lanes * 0.05, name >= 0 ? BIG_ROAD : ROAD, 0.0, 0.05));
    this.roads = layer(roads.mesh({ depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, limit: 3 }), 5); this.roads.receiveShadow = true; grainy(this.roads.material as THREE.Material, "asphalt");

    // White dashes down the middle of the road, for when you are close enough to see them.
    const marks: number[] = [], n = city.roadNodes;
    for (const [a, b, , lanes] of city.roads) { if (lanes < 2) continue; const x = n[a * 2], z = n[a * 2 + 1], dx = n[b * 2] - x, dz = n[b * 2 + 1] - z, l = Math.hypot(dx, dz) || 1; for (let d = 0.12; d < l - 0.12; d += 0.24) marks.push(x + (dx / l) * d, 0.012, z + (dz / l) * d, x + (dx / l) * (d + 0.1), 0.012, z + (dz / l) * (d + 0.1)); }
    const lines = new THREE.BufferGeometry(); lines.setAttribute("position", new THREE.Float32BufferAttribute(marks, 3));
    this.dashes = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 })); this.dashes.renderOrder = 7; this.dashes.visible = false; this.group.add(this.dashes);

    const rails = new Ribbons(), bed = new THREE.Color("#857b70"), pale = new THREE.Color("#ffffff");
    for (const line of city.lines) {
      const colour = new THREE.Color(line.colour), y = trackHeight(line);
      if (line.kind === "local") { rails.add(line.path, 0.3, bed, y); }
      rails.add(line.path, line.kind === "local" ? 0.07 : 0.1, line.underground ? colour.clone().lerp(pale, 0.45) : colour, y + 0.004);
    }
    this.tracks = layer(rails.mesh({ polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, limit: 4.5 }), 6);
  }

  private sheet(g: THREE.BufferGeometry) {
    const m = new THREE.Mesh(flat(g), new THREE.MeshBasicMaterial({ color: "#e0202c", transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.renderOrder = 4; m.visible = false; this.group.add(m); return m;
  }

  /** share: how full of stuck people each area is, from 0 to 1. */
  setStuck(share: number[]) { share.forEach((s, i) => { this.goal[i] = Math.min(1, s) * 0.62; }); }

  /** The areas in the colours of whoever holds them, until it is given null. One colour per area, or null for none. */
  setOwners(colours: (string | null)[] | null) { this.owners = colours?.map((c) => (c ? new THREE.Color(c) : null)) ?? null; if (!colours) this.wards.forEach((w) => w.material.color.copy(STUCK)); }
  private readonly outside: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; i: number }[] = [];
  private owners: (THREE.Color | null)[] | null = null;

  /** 1 is moving freely, 0 is standing still, -1 is flooded and -2 is closed. */
  /** Colours the roads by minutes of travel instead of by traffic, until it is given null. */
  setReach(minutes: Float32Array | null) {
    this.reach = !!minutes; if (!minutes) return;
    const colour = this.roads.geometry.getAttribute("color") as THREE.BufferAttribute;
    minutes.forEach((m, r) => { const c = REACH[m < 30 ? 0 : m < 60 ? 1 : m < 90 ? 2 : 3]; for (let v = 0; v < 4; v++) colour.setXYZ(r * 4 + v, c.r, c.g, c.b); });
    colour.needsUpdate = true;
  }
  private even = false;
  setRoads(speeds: Float32Array) {
    if (this.reach || (this.plain && this.even)) return; this.even = this.plain; // on the street the roads keep their colour
    const colour = this.roads.geometry.getAttribute("color") as THREE.BufferAttribute, c = new THREE.Color();
    for (let r = 0; r < speeds.length; r++) {
      const s = speeds[r], own = this.city.roads[r][5] >= 0 ? BIG_ROAD : ROAD;
      if (this.plain) c.set("#7c7d81"); else if (s < 0) c.copy(s < -1.5 ? CLOSED : WATER); else if (s > 0.6) c.copy(own); else if (s > 0.3) c.copy(SLOW).lerp(own, (s - 0.3) / 0.3); else c.copy(JAMMED).lerp(SLOW, Math.max(0, (s - 0.1) / 0.2));
      for (let v = 0; v < 4; v++) colour.setXYZ(r * 4 + v, c.r, c.g, c.b);
    }
    colour.needsUpdate = true;
  }

  /** Street lights come on with the dark. */
  update(dt: number, night: number, distance: number) {
    this.dashes.visible = distance < 24 && !this.plain;
    (this.roads.material as THREE.MeshLambertMaterial).emissive.set(this.plain ? "#a08e78" : "#c98a3c").multiplyScalar(night * (this.plain ? 0.13 : 0.55));
    this.wards.forEach((w, i) => { const held = i < this.city.wards.length ? this.owners?.[i] : null; if (held) { if (this.glow[i] < 0.02) w.material.color.copy(held); else w.material.color.lerp(held, Math.min(1, dt * 2.2)); } const goal = this.owners ? (held ? 0.66 : 0) : this.goal[i]; this.glow[i] += (goal - this.glow[i]) * Math.min(1, dt * 2.5); w.material.opacity = this.glow[i]; w.visible = this.glow[i] > 0.01 && !this.plain; });
    for (const { m, i } of this.outside) { const c = this.owners?.[i], k = m.material; if (c) { if (k.opacity < 0.02) k.color.copy(c); else k.color.lerp(c, Math.min(1, dt * 2.2)); } k.opacity += ((c ? 0.66 : 0) - k.opacity) * Math.min(1, dt * 2.5); m.visible = k.opacity > 0.01 && !this.plain; }
  }
}

/** The land around the towns outside the city, for the gang war. */
export const OUTSIDE = [{ name: "Virar", x0: -200, x1: -4, z0: -420, z1: -191 }, { name: "Thane", x0: 88, x1: 128, z0: -138, z1: -58 }, { name: "Vashi", x0: 98, x1: 140, z0: 5, z1: 82 }];
/** The part of a ring of [x, z, …] that is inside a box. */
function clip(ring: number[], b: { x0: number; x1: number; z0: number; z1: number }) {
  let r = ring; for (const [k, at, sign] of [[0, b.x0, 1], [0, b.x1, -1], [1, b.z0, 1], [1, b.z1, -1]]) { const out: number[] = [], n = r.length; for (let i = 0; i < n; i += 2) { const p = [r[i], r[i + 1]], q = [r[(i + 2) % n], r[(i + 3) % n]], a = (p[k] - at) * sign, c = (q[k] - at) * sign; if (a >= 0) out.push(...p); if (a >= 0 !== c >= 0) { const t = a / (a - c); out.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); } } r = out; } return r;
}
const STUCK = new THREE.Color("#e0202c");
/** The metro runs on a viaduct, except Metro 3, which is underground and drawn flat. */
export const trackHeight = (line: { kind: string; underground: boolean }) => (line.kind === "metro" && !line.underground ? 0.42 : 0.012);
/** Under 30 minutes, under an hour, under an hour and a half, longer. The same colours are in the legend. */
const REACH = ["#12805c", "#7cbf3f", "#f0a81c", "#c0392b"].map((c) => new THREE.Color(c));
