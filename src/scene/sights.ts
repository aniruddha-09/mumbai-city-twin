import * as THREE from "three";
import { PLACES } from "../data/my-life";
import { place } from "../sim/scenarios";
import type { Seat } from "../data/sights";
import { block, dome, solid, tube, type Solid } from "./landmarks";

const cream = "#f1e3c2", tile = "#b5523b", white = "#fbfaf5", gold = "#e3a91f", stone = "#c9a26b", grass = "#6fae52", glass = "#a9cbd6";
const lawn = (w: number, d: number, colour = grass): Solid => [block(w, 0.02, d), 0, 0, 0, colour];
const cone = (r: number, h: number, sides = 8) => new THREE.ConeGeometry(r, h, sides).translate(0, h / 2, 0);
const tree = (x: number, z: number): Solid[] => [[tube(0.02, 0.1, 0.02, 5), x, 0, z, "#6b4a2f"], [new THREE.IcosahedronGeometry(0.09, 0).translate(0, 0.16, 0), x, 0, z, "#3f8a3f"]];
const palm = (x: number, z: number): Solid[] => [[tube(0.015, 0.3, 0.012, 5), x, 0, z, "#8a6a45"], [cone(0.11, 0.06, 6), x, 0.28, z, "#3f8a3f"]];

/** All models look towards +z, where the road is. The front of a campus: two wings, a porch with columns and a clock tower. */
const campus = (roof: string, walls: string): Solid[] => [
  lawn(1.35, 1.1), [block(1.1, 0.34, 0.22), 0, 0.02, -0.28, walls], [block(1.14, 0.05, 0.26), 0, 0.36, -0.28, roof], ...[-0.45, 0.45].flatMap((x): Solid[] => [[block(0.22, 0.28, 0.5), x, 0.02, -0.02, walls], [block(0.26, 0.05, 0.54), x, 0.3, -0.02, roof]]),
  [block(0.24, 0.62, 0.24), 0, 0.02, -0.22, walls], [block(0.13, 0.13, 0.02), 0, 0.46, -0.1, white], [cone(0.2, 0.22, 4).rotateY(Math.PI / 4), 0, 0.64, -0.22, roof], [block(0.36, 0.03, 0.16), 0, 0.2, -0.04, roof], ...[-0.15, -0.05, 0.05, 0.15].map((x): Solid => [tube(0.014, 0.18, 0.014, 6), x, 0.02, 0.02, white]),
  [block(0.1, 0.01, 0.5), 0, 0.02, 0.3, "#e6d8b8"], ...tree(-0.58, 0.4), ...tree(0.58, 0.4), ...tree(-0.2, 0.42), ...tree(0.22, 0.38), [tube(0.008, 0.5, 0.008, 5), 0.28, 0.02, 0.32, "#eeeeee"], ...["#ff9933", "#ffffff", "#138808"].map((c, i): Solid => [block(0.14, 0.03, 0.01), 0.35, 0.48 - i * 0.03, 0.32, c]),
];
const temple = (top: string): Solid[] => [
  lawn(1, 0.9, "#e2d2b0"), [block(0.62, 0.24, 0.6), 0, 0.02, 0, white], [block(0.68, 0.03, 0.66), 0, 0.26, 0, top], ...[0, 1, 2, 3, 4].map((i): Solid => [block(0.36 - i * 0.06, 0.13, 0.36 - i * 0.06), 0, 0.29 + i * 0.13, -0.06, i % 2 ? cream : white]), [dome(0.08, 1.4), 0, 0.94, -0.06, top], [tube(0.008, 0.2, 0.004, 5), 0, 1.04, -0.06, top], [block(0.12, 0.07, 0.005), 0.06, 1.16, -0.06, "#ff7a1f"],
  ...[-0.24, 0.24].flatMap((x): Solid[] => [[dome(0.08, 1.5), x, 0.29, 0.2, top], [tube(0.02, 0.24, 0.02, 6), x, 0.02, 0.36, white]]), [block(0.56, 0.03, 0.14), 0, 0.24, 0.36, top],
];
const stadium = (): Solid[] => {
  const ring = (r0: number, r1: number, y0: number, y1: number, colour: string): Solid[] => [[new THREE.LatheGeometry([new THREE.Vector2(r1, y1), new THREE.Vector2(r0, y0)], 36), 0, 0, 0, colour], [new THREE.CylinderGeometry(r1, r1 + 0.03, y1, 36, 1, true).translate(0, y1 / 2, 0), 0, 0, 0, "#d9d3c6"]];
  return [[tube(0.78, 0.03, 0.78, 36), 0, 0, 0, "#5fa845"], [block(0.07, 0.004, 0.3), 0, 0.03, 0, "#d8c08a"], ...ring(0.76, 0.92, 0.04, 0.2, "#2f6fb0"), ...ring(0.95, 1.12, 0.24, 0.42, "#e8edf0"), ...Array.from({ length: 18 }, (_, i): Solid => { const a = (i / 18) * Math.PI * 2; return [new THREE.BoxGeometry(0.34, 0.015, 0.24).rotateX(-0.22).translate(0, 0.52, 0), Math.sin(a) * 1.04, 0, Math.cos(a) * 1.04, white, a]; }),
    ...[0.8, 2.35, 3.95, 5.5].flatMap((a): Solid[] => [[tube(0.02, 1, 0.015, 6), Math.sin(a) * 1.22, 0, Math.cos(a) * 1.22, "#d5d9db"], [block(0.24, 0.14, 0.04), Math.sin(a) * 1.22, 0.95, Math.cos(a) * 1.22, "#fff6cf", a]])];
};
const mall = (): Solid[] => [lawn(1.1, 0.9, "#d6d0c4"), [block(0.9, 0.34, 0.6), 0, 0.02, -0.08, glass], [block(0.94, 0.04, 0.64), 0, 0.36, -0.08, white], [tube(0.16, 0.44, 0.16, 16), 0.3, 0.02, 0.2, "#cfe3e8"], [block(0.4, 0.12, 0.03), -0.18, 0.2, 0.24, "#e0322f"], [block(0.5, 0.02, 0.14), -0.18, 0.13, 0.28, white]];
const beach = (): Solid[] => [...[-0.5, -0.2, 0.15, 0.45].flatMap((x, i): Solid[] => [[tube(0.008, 0.16, 0.008, 5), x, 0, (i % 2) * 0.24 - 0.1, "#ffffff"], [cone(0.12, 0.06, 8), x, 0.14, (i % 2) * 0.24 - 0.1, ["#e4572e", "#2e6fbb", "#ffc917", "#3a9d6e"][i]]]), [block(0.26, 0.14, 0.14), -0.05, 0, 0.36, "#ffc917"], [block(0.32, 0.02, 0.22), -0.05, 0.15, 0.38, "#d3222a"], [block(0.26, 0.14, 0.14), 0.35, 0, 0.36, "#5ab6c9"], [block(0.32, 0.02, 0.22), 0.35, 0.15, 0.38, white], ...palm(-0.65, 0.3), ...palm(0.7, 0.1), ...palm(0.62, 0.42)];
const clockHall = (roof: string): Solid[] => [[block(0.9, 0.28, 0.4), 0, 0, 0, stone], [new THREE.CylinderGeometry(0.24, 0.24, 0.94, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 6).scale(1, 0.5, 1).translate(0, 0.33, 0), 0, 0, 0, roof], [block(0.2, 0.62, 0.2), 0, 0, 0.16, stone], [block(0.12, 0.12, 0.02), 0, 0.44, 0.27, white], [cone(0.17, 0.22, 4).rotateY(Math.PI / 4), 0, 0.62, 0.16, roof]];

/** Places with a look of their own. Anything else gets the model for its kind; null means nothing is drawn. */
const OWN: Record<string, (() => Solid[]) | null> = {
  "Gateway of India": null, "Haji Ali Dargah": null, "Marine Drive": () => [-1.2, -0.6, 0, 0.6, 1.2].flatMap((x) => palm(x, 0.3)),
  "Global Vipassana Pagoda": () => [[tube(0.8, 0.08, 0.8, 24), 0, 0, 0, white], [tube(0.62, 0.12, 0.58, 24), 0, 0.08, 0, gold], [dome(0.52, 1.05), 0, 0.2, 0, gold], [cone(0.16, 0.75, 16), 0, 0.7, 0, gold], [tube(0.012, 0.25, 0.004, 5), 0, 1.4, 0, "#fff3c0"], ...[0.8, 2.4, 3.9, 5.5].flatMap((a): Solid[] => [[dome(0.1, 1.1), Math.sin(a) * 0.68, 0.08, Math.cos(a) * 0.68, gold], [cone(0.04, 0.2, 8), Math.sin(a) * 0.68, 0.17, Math.cos(a) * 0.68, gold]])],
  "Shivaji Park": () => [lawn(1.5, 1.2), [block(0.08, 0.004, 0.32), 0, 0.02, 0, "#d8c08a"], ...[-0.7, -0.35, 0, 0.35, 0.7].flatMap((x) => [...tree(x, 0.55), ...tree(x, -0.55)])],
  "Mount Mary Church": () => [lawn(1, 0.9), [block(0.34, 0.3, 0.7), 0, 0, -0.05, "#cbb79a"], [new THREE.CylinderGeometry(0.24, 0.24, 0.72, 3).rotateX(Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.38, -0.05), 0, 0, 0, tile], ...[-0.2, 0.2].flatMap((x): Solid[] => [[block(0.16, 0.6, 0.16), x, 0, 0.32, "#cbb79a"], [cone(0.12, 0.36, 4).rotateY(Math.PI / 4), x, 0.6, 0.32, "#7d8b8f"]]), [block(0.02, 0.14, 0.02), 0, 0.5, 0.3, white], [block(0.09, 0.02, 0.02), 0, 0.58, 0.3, white]],
  "Bandra Fort": () => [lawn(1, 0.8, "#93a86a"), [block(0.9, 0.16, 0.08), 0, 0, 0.3, "#8b7a63"], [block(0.08, 0.22, 0.6), -0.42, 0, 0, "#8b7a63"], [block(0.08, 0.12, 0.4), 0.42, 0, 0.1, "#8b7a63"], [tube(0.12, 0.26, 0.1, 8), -0.42, 0, 0.3, "#9c8a70"], ...palm(0.1, -0.1), ...palm(0.25, 0.05)],
  "Shivaji Maharaj Museum": () => [lawn(1.2, 1), [block(0.8, 0.24, 0.34), 0, 0, 0, "#8d7a68"], [block(0.3, 0.34, 0.4), 0, 0, 0, "#9b8672"], [tube(0.16, 0.08, 0.16, 16), 0, 0.34, 0, white], [dome(0.17, 1.1), 0, 0.42, 0, white], ...[-0.36, 0.36].flatMap((x): Solid[] => [[tube(0.05, 0.36, 0.05, 8), x, 0, 0.15, "#9b8672"], [dome(0.06, 1.2), x, 0.36, 0.15, white]]), ...tree(-0.45, 0.38), ...tree(0.45, 0.38)],
  "Crawford Market": () => clockHall(tile),
  "Mumbai University, Fort": () => [...clockHall("#6f7f86"), [block(0.17, 1.15, 0.17), 0.55, 0, 0, stone], [tube(0.1, 0.2, 0.09, 8), 0.55, 1.15, 0, stone], [cone(0.11, 0.26, 8), 0.55, 1.35, 0, "#8d9a86"], [block(0.1, 0.1, 0.02), 0.55, 0.95, 0.09, white]],
  "Nehru Planetarium": () => [lawn(1, 0.9), [tube(0.34, 0.2, 0.34, 28), 0, 0, 0, white], [tube(0.4, 0.03, 0.4, 28), 0, 0.2, 0, "#d9dee0"], [dome(0.3, 0.9), 0, 0.23, 0, "#e9eef0"]],
  "Film City": () => [lawn(1.2, 1, "#bfae8a"), ...[-0.3, 0.25].map((x): Solid => [block(0.44, 0.34, 0.5), x, 0, -0.1, "#8e9aa0"]), [block(0.5, 0.3, 0.03), 0, 0.12, 0.36, "#17181a"], ...[-0.18, -0.06, 0.06, 0.18].map((x): Solid => [block(0.06, 0.06, 0.035), x, 0.4, 0.36, white])],
  "Byculla Zoo": () => [lawn(1.3, 1), [block(0.12, 0.4, 0.1), -0.22, 0, 0.42, stone], [block(0.12, 0.4, 0.1), 0.22, 0, 0.42, stone], [block(0.62, 0.08, 0.12), 0, 0.4, 0.42, tile], ...[-0.5, -0.25, 0.05, 0.3, 0.52].flatMap((x, i) => [...tree(x, -0.3 + (i % 2) * 0.2), ...tree(x * 0.8, 0.12 - (i % 2) * 0.1)])],
  "IIT Bombay": () => [...campus("#4d6470", "#e8e4da"), [block(0.3, 0.7, 0.2), -0.95, 0, -0.2, "#d8d2c6"], [block(0.3, 0.5, 0.2), 0.95, 0, -0.2, "#d8d2c6"], ...tree(-0.9, 0.2), ...tree(0.9, 0.2)],
};
const KIND = { college: null, temple: () => temple(gold), stadium, mall, beach, sight: null };

/** Room without other buildings around each model. */
/** The sand for the visarjan, and the view of the sea from there. */
const sand = () => { const [x, z] = place(PLACES.beach.lon, PLACES.beach.lat); return [[x + 0.1, z, 1.3], [x - 3.2, z, 3]] as const; };
export const clearings = (seats: Seat[]) => [...seats.map((s) => [s.x, s.z, s.kind === "stadium" ? 1.3 : s.name === "IIT Bombay" ? 1.15 : 0.75] as const), ...sand()];

export function makeSights(seats: Seat[]) {
  const group = new THREE.Group(), material = new THREE.MeshLambertMaterial({ vertexColors: true }), looks = [[tile, cream], ["#4d6470", "#efe9dc"], ["#7a4a35", "#e9c9a0"]].map(([a, b]) => solid(campus(a, b)));
  seats.forEach((s, i) => {
    const own = s.name in OWN ? OWN[s.name] : KIND[s.kind]; if (own === null && s.kind !== "college") return;
    const m = new THREE.Mesh(own ? solid(own()) : looks[i % looks.length], material); m.name = s.name; m.position.set(s.x, 0.01, s.z); m.rotation.y = s.turn; m.castShadow = m.receiveShadow = true; group.add(m);
  });
  return group;
}
