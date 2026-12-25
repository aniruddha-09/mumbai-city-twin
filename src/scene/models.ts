import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Part = { size: [number, number, number]; at: [number, number, number]; colour: string; taper?: [number, number]; shape?: "ball" | "wheel" | "orb" | "pill" | "tube" | "tyre" | "soft"; /** A side view as x, y pairs. size is then the width in z, and at moves it. */ side?: [number, number][]; /** Leans, seen from the side. */ lean?: number; /** Shines at night. */ glow?: number; /** What it is on a person: 1 shirt, 2 trousers, 3 skin, 4 hair. */ dress?: number; /** The limb it belongs to: 1 and 2 legs, 3 and 4 arms, 5 and 6 below the knee. */ limb?: number; /** Turned around its own middle, seen from above. */ turn?: number };

const smooth = new Set(["orb", "pill", "tube", "tyre", "soft"]);
function form({ size, shape, side }: Part, coarse: boolean): THREE.BufferGeometry {
  if (coarse && side) return new THREE.ExtrudeGeometry(new THREE.Shape(side.map(([x, y]) => new THREE.Vector2(x, y))), { depth: size[2], bevelEnabled: false }).translate(0, 0, -size[2] / 2);
  if (coarse) switch (shape) { case "orb": return new THREE.SphereGeometry(0.5, 6, 4); case "pill": case "tube": return new THREE.CylinderGeometry(0.45, 0.45, 1, 5); case "tyre": return new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateX(Math.PI / 2); case "soft": return new THREE.BoxGeometry(1, 1, 1); }
  if (side) { const s = new THREE.Shape(side.map(([x, y]) => new THREE.Vector2(x, y))), edge = Math.min(0.018, size[2] * 0.08); return new THREE.ExtrudeGeometry(s, { depth: size[2] - edge * 2, bevelEnabled: true, bevelSize: edge * 0.7, bevelThickness: edge, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, edge - size[2] / 2); }
  switch (shape) {
    case "ball": return new THREE.IcosahedronGeometry(0.5, 1);
    case "wheel": return new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2);
    case "tyre": return new THREE.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2);
    case "orb": return new THREE.SphereGeometry(0.5, 12, 9);
    case "pill": return new THREE.CapsuleGeometry(0.25, 0.5, 3, 8).scale(2, 1, 2);
    case "tube": return new THREE.CylinderGeometry(0.5, 0.5, 1, 9);
    case "soft": { const least = Math.min(...size), g = new RoundedBoxGeometry(...size, 2, least * 0.24); return g.scale(1 / size[0], 1 / size[1], 1 / size[2]); }
    default: return new THREE.BoxGeometry(1, 1, 1);
  }
}
/** Builds a small model out of simple shapes. x points forward and the longest side is about 1. White parts take the instance colour. */
export function build(parts: Part[], /** For things further away: fewer corners. */ coarse = false) {
  const extra = parts.some((p) => p.glow || p.dress || p.limb);
  return mergeGeometries(parts.map((part) => {
    const { size, at, colour, taper, shape, side, turn, lean } = part; let g = form(part, coarse);
    if (taper) { const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (shape && shape !== "ball" && shape !== "wheel") { const k = p.getY(i) + 0.5; p.setXYZ(i, p.getX(i) * (1 + (taper[0] - 1) * k), p.getY(i), p.getZ(i) * (1 + (taper[1] - 1) * k)); } else if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * taper[0], p.getY(i), p.getZ(i) * taper[1]); }
    if (!side) g.scale(...size); if (lean) g.rotateZ(lean); if (turn) g.rotateY(turn); g.translate(...at);
    // Round shapes keep the normals of their surface. scale() has already turned those the right way.
    if (g.index) g = g.toNonIndexed(); if (!shape || !smooth.has(shape)) g.computeVertexNormals(); g.deleteAttribute("uv");
    const c = new THREE.Color(colour), n = g.getAttribute("position").count, colours = new Float32Array(n * 3); for (let i = 0; i < n; i++) colours.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    if (extra) { const e = new Float32Array(n * 3); for (let i = 0; i < n; i++) e.set([part.glow ?? 0, part.dress ?? 0, part.limb ?? 0], i * 3); g.setAttribute("aPart", new THREE.BufferAttribute(e, 3)); }
    return g;
  }));
}
export const wheels = (x: number, z: number, r: number): Part[] => [[x, z], [x, -z], [-x, z], [-x, -z]].map(([a, b]) => ({ size: [r, r, 0.07], at: [a, r / 2, b], colour: "#1c1c1e", shape: "wheel" }));
const lamps = (x: number, y: number, z: number): Part[] => [z, -z].flatMap((s) => [{ size: [0.02, 0.05, 0.08], at: [x, y, s], colour: "#fff6cf" }, { size: [0.02, 0.05, 0.08], at: [-x, y, s], colour: "#c4181f" }] as Part[]);

const car = (body: string, roof: string): Part[] => [
  { size: [1, 0.2, 0.44], at: [0, 0.2, 0], colour: body }, { size: [0.94, 0.06, 0.42], at: [0, 0.32, 0], colour: body },
  { size: [0.6, 0.18, 0.4], at: [-0.04, 0.43, 0], colour: "#27323a", taper: [0.74, 0.84] }, { size: [0.43, 0.035, 0.34], at: [-0.04, 0.53, 0], colour: roof },
  ...wheels(0.3, 0.2, 0.19), ...lamps(0.5, 0.24, 0.15),
];

export const MODELS = {
  car: () => build(car("#ffffff", "#ffffff")),
  // Kaali-peeli: the black and yellow Mumbai taxi, with its roof rack.
  taxi: () => build([...car("#1d1d1f", "#ffc814"), { size: [0.3, 0.05, 0.26], at: [-0.04, 0.58, 0], colour: "#8d9499" }]),
  auto: () => build([
    { size: [0.56, 0.24, 0.42], at: [-0.12, 0.27, 0], colour: "#1f2a24" }, { size: [0.26, 0.24, 0.3], at: [0.26, 0.25, 0], colour: "#ffc814", taper: [0.6, 0.7] },
    { size: [0.5, 0.24, 0.38], at: [-0.1, 0.5, 0], colour: "#2c3b3f" }, { size: [0.68, 0.1, 0.44], at: [-0.06, 0.66, 0], colour: "#ffc814", taper: [0.86, 0.84] },
    { size: [0.17, 0.17, 0.06], at: [0.33, 0.085, 0], colour: "#1c1c1e", shape: "wheel" }, { size: [0.17, 0.17, 0.06], at: [-0.28, 0.085, 0.19], colour: "#1c1c1e", shape: "wheel" }, { size: [0.17, 0.17, 0.06], at: [-0.28, 0.085, -0.19], colour: "#1c1c1e", shape: "wheel" },
  ]),
  // BEST bus: red, one long window band.
  bus: () => build([
    { size: [1.9, 0.34, 0.5], at: [0, 0.32, 0], colour: "#d3222a" }, { size: [1.84, 0.24, 0.505], at: [0, 0.59, 0], colour: "#26323a" }, { size: [1.9, 0.12, 0.5], at: [0, 0.76, 0], colour: "#d3222a", taper: [0.98, 0.92] },
    { size: [1.91, 0.05, 0.51], at: [0, 0.44, 0], colour: "#fff3d6" }, { size: [0.7, 0.08, 0.3], at: [-0.3, 0.85, 0], colour: "#e9e4da" }, { size: [0.02, 0.09, 0.36], at: [0.951, 0.77, 0], colour: "#ffb52e" },
    ...wheels(0.6, 0.22, 0.24), ...lamps(0.955, 0.24, 0.18),
  ]),
  person: () => build([
    { size: [0.13, 0.42, 0.13], at: [0, 0.21, 0.08], colour: "#2f3540" }, { size: [0.13, 0.42, 0.13], at: [0, 0.21, -0.08], colour: "#2f3540" },
    { size: [0.2, 0.42, 0.38], at: [0, 0.6, 0], colour: "#ffffff", taper: [0.9, 1.05] }, { size: [0.21, 0.24, 0.21], at: [0, 0.95, 0], colour: "#7a4b32", shape: "ball" }, { size: [0.22, 0.14, 0.23], at: [-0.02, 1.03, 0], colour: "#17120f", shape: "ball" },
  ]),
  // Someone with both arms out, pushing.
  fighter: () => build([
    { size: [0.13, 0.42, 0.13], at: [-0.05, 0.21, 0.1], colour: "#2f3540" }, { size: [0.13, 0.42, 0.13], at: [0.08, 0.21, -0.1], colour: "#2f3540" },
    { size: [0.2, 0.42, 0.38], at: [0, 0.6, 0], colour: "#ffffff", taper: [0.9, 1.05] }, { size: [0.4, 0.1, 0.1], at: [0.24, 0.74, 0.17], colour: "#7a4b32" }, { size: [0.4, 0.1, 0.1], at: [0.24, 0.7, -0.17], colour: "#7a4b32" },
    { size: [0.21, 0.24, 0.21], at: [0.03, 0.95, 0], colour: "#7a4b32", shape: "ball" }, { size: [0.22, 0.14, 0.23], at: [0.01, 1.03, 0], colour: "#17120f", shape: "ball" },
  ]),
  // Train cars take the line colour on their white band.
  coach: () => build([
    { size: [1, 0.1, 0.32], at: [0, 0.09, 0], colour: "#3b3b3f" }, { size: [1, 0.12, 0.35], at: [0, 0.18, 0], colour: "#ffffff" }, { size: [1, 0.16, 0.35], at: [0, 0.32, 0], colour: "#ffffff" },
    { size: [0.86, 0.075, 0.355], at: [0, 0.33, 0], colour: "#222b33" }, { size: [1, 0.07, 0.35], at: [0, 0.435, 0], colour: "#f3f1ea", taper: [1, 0.78] },
    ...[-0.32, 0, 0.32].map((x): Part => ({ size: [0.08, 0.2, 0.362], at: [x, 0.27, 0], colour: "#11161b" })),
    { size: [0.3, 0.05, 0.16], at: [0.1, 0.49, 0], colour: "#9b9a94" },
  ]),
  cab: () => build([
    { size: [0.92, 0.1, 0.32], at: [-0.04, 0.09, 0], colour: "#3b3b3f" }, { size: [1, 0.12, 0.35], at: [0, 0.18, 0], colour: "#ffffff" }, { size: [1, 0.2, 0.35], at: [0, 0.34, 0], colour: "#ffffff", taper: [0.88, 0.9] },
    { size: [0.05, 0.13, 0.28], at: [0.465, 0.35, 0], colour: "#1a2228" }, { size: [0.8, 0.1, 0.356], at: [-0.06, 0.33, 0], colour: "#222b33" }, { size: [0.86, 0.06, 0.32], at: [-0.03, 0.46, 0], colour: "#f3f1ea" },
    { size: [0.02, 0.05, 0.06], at: [0.505, 0.19, 0.12], colour: "#fffbe0" }, { size: [0.02, 0.05, 0.06], at: [0.505, 0.19, -0.12], colour: "#fffbe0" },
  ]),
  plane: () => build([
    { size: [1, 0.13, 0.13], at: [0, 0.12, 0], colour: "#ffffff", taper: [0.9, 0.7] }, { size: [0.24, 0.02, 1.05], at: [-0.03, 0.1, 0], colour: "#e4e6e8", taper: [0.6, 1] },
    { size: [0.13, 0.02, 0.4], at: [-0.45, 0.16, 0], colour: "#e4e6e8" }, { size: [0.17, 0.26, 0.02], at: [-0.44, 0.28, 0], colour: "#d3222a", taper: [0.5, 1] }, { size: [0.14, 0.06, 0.06], at: [0.03, 0.06, 0.24], colour: "#5b6167" }, { size: [0.14, 0.06, 0.06], at: [0.03, 0.06, -0.24], colour: "#5b6167" },
  ]),
};
