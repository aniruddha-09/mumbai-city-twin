import * as THREE from "three";
import { FRIENDS } from "../data/my-life";
import type { Kind } from "../data/garage";
import { build, type Part } from "./models";
import { paint } from "./real";
import { CAR, PERSON } from "./street";

const DARK = "#17191c", GLASS = "#1c262d", STEEL = "#b9c0c5", RUBBER = "#1b1b1d", LAMP = "#fff8df", RED = "#c4181f";
const both = (parts: Part[]): Part[] => parts.flatMap((p) => [p, { ...p, at: [p.at[0], p.at[1], -p.at[2]] as [number, number, number], turn: p.turn ? -p.turn : undefined }]);
/** A wheel with five spokes. */
const wheel = (x: number, z: number, r: number, wide: number, rim: string, hub = 0.7): Part[] => [{ size: [r, r, wide], at: [x, r / 2, z], colour: RUBBER, shape: "tyre" }, { size: [r * hub, r * hub, wide * 1.03], at: [x, r / 2, z], colour: "#2a2d31", shape: "tyre" }, ...[0, 1.257, 2.513, 3.77, 5.027].map((a): Part => ({ size: [r * hub * 0.5, r * 0.09, wide * 1.09], at: [x + Math.cos(a) * r * hub * 0.23, r / 2 + Math.sin(a) * r * hub * 0.23, z], colour: rim, lean: a })), { size: [r * 0.16, r * 0.16, wide * 1.14], at: [x, r / 2, z], colour: rim, shape: "tyre" }];

/** A tall black off-roader. */
function suv(): Part[] {
  const black = "#101215", w = 0.5;
  return [
    { side: [[-0.56, 0.17], [-0.49, 0.15], [-0.48, 0.24], [-0.43, 0.3], [-0.35, 0.315], [-0.27, 0.3], [-0.22, 0.24], [-0.21, 0.13], [0.21, 0.13], [0.22, 0.24], [0.27, 0.3], [0.35, 0.315], [0.43, 0.3], [0.48, 0.24], [0.49, 0.15], [0.56, 0.17], [0.565, 0.38], [0.54, 0.43], [0.24, 0.45], [-0.56, 0.45]], size: [1, 1, w], at: [0, 0, 0], colour: black },
    { side: [[-0.545, 0.44], [-0.51, 0.64], [0.03, 0.65], [0.22, 0.44]], size: [1, 1, w * 0.9], at: [0, 0, 0], colour: GLASS }, { side: [[-0.555, 0.62], [-0.54, 0.665], [0.02, 0.675], [0.075, 0.625]], size: [1, 1, w * 0.92], at: [0, 0, 0], colour: black },
    ...both([{ size: [0.026, 0.2, 0.012], at: [-0.12, 0.54, w * 0.448], colour: black }, { size: [0.05, 0.2, 0.012], at: [-0.35, 0.54, w * 0.448], colour: black }, { size: [0.27, 0.024, 0.012], at: [0.128, 0.54, w * 0.448], colour: black, lean: -0.83 }, { size: [0.5, 0.012, 0.018], at: [-0.26, 0.695, 0.17], colour: STEEL },
      { size: [0.005, 0.28, 0.005], at: [-0.12, 0.29, w / 2], colour: "#3b3f44" }, { size: [0.005, 0.28, 0.005], at: [0.2, 0.29, w / 2], colour: "#3b3f44" }, { size: [0.06, 0.012, 0.012], at: [-0.05, 0.4, w / 2 + 0.003], colour: STEEL }, { size: [0.06, 0.012, 0.012], at: [-0.3, 0.4, w / 2 + 0.003], colour: STEEL }, { size: [0.4, 0.028, 0.03], at: [0, 0.13, w / 2 + 0.006], colour: STEEL, shape: "soft" }, { size: [0.1, 0.012, 0.006], at: [0.235, 0.36, w / 2 + 0.003], colour: STEEL }, { size: [0.04, 0.06, 0.06], at: [0.17, 0.475, w / 2 + 0.025], colour: black, shape: "soft" },
      { size: [0.03, 0.05, 0.12], at: [0.557, 0.375, 0.17], colour: LAMP, shape: "soft", glow: 1 }, { size: [0.02, 0.1, 0.05], at: [-0.56, 0.38, 0.215], colour: RED, glow: 2 }]),
    { size: [0.02, 0.07, 0.2], at: [0.562, 0.365, 0], colour: "#4a4f54" }, ...[-0.022, 0, 0.022].map((y): Part => ({ size: [0.024, 0.006, 0.2], at: [0.563, 0.365 + y, 0], colour: STEEL })), { size: [0.06, 0.1, w * 0.98], at: [0.55, 0.21, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.06, 0.1, w * 0.98], at: [-0.55, 0.21, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.01, 0.04, 0.15], at: [0.584, 0.24, 0], colour: "#f4f1e6" }, { size: [0.01, 0.04, 0.15], at: [-0.584, 0.27, 0], colour: "#f4f1e6" }, { size: [0.01, 0.018, 0.22], at: [0.556, 0.425, 0], colour: STEEL }, { size: [0.9, 0.08, 0.4], at: [0, 0.15, 0], colour: DARK },
    ...both([0.35, -0.35].flatMap((x) => wheel(x, w / 2 - 0.045, 0.27, 0.085, "#9aa1a6"))),
  ];
}
/** A low orange wedge with a wing. */
function supercar(): Part[] {
  const c = "#f08a00", w = 0.52;
  return [
    { side: [[-0.53, 0.13], [-0.46, 0.09], [-0.45, 0.17], [-0.4, 0.22], [-0.33, 0.235], [-0.26, 0.22], [-0.21, 0.17], [-0.2, 0.07], [0.22, 0.07], [0.23, 0.16], [0.28, 0.205], [0.34, 0.215], [0.4, 0.2], [0.45, 0.14], [0.46, 0.07], [0.57, 0.07], [0.575, 0.1], [0.42, 0.215], [0.2, 0.265], [-0.36, 0.31], [-0.53, 0.3]], size: [1, 1, w], at: [0, 0, 0], colour: c },
    { side: [[-0.34, 0.295], [-0.14, 0.38], [0.02, 0.385], [0.29, 0.25]], size: [1, 1, w * 0.74], at: [0, 0, 0], colour: GLASS }, { side: [[-0.4, 0.3], [-0.14, 0.375], [-0.12, 0.392], [0.02, 0.395], [0.04, 0.38], [-0.1, 0.372], [-0.3, 0.3]], size: [1, 1, w * 0.77], at: [0, 0, 0], colour: c }, ...[0, 1, 2, 3].map((i): Part => ({ size: [0.03, 0.008, 0.26], at: [-0.21 - i * 0.05, 0.352 - i * 0.017, 0], colour: DARK, lean: 0.3 })),
    ...both([{ side: [[-0.24, 0.13], [-0.13, 0.12], [-0.09, 0.24], [-0.22, 0.27]], size: [1, 1, 0.012], at: [0, 0, w / 2], colour: DARK }, { size: [0.3, 0.018, 0.03], at: [0.02, 0.066, w / 2 - 0.004], colour: DARK }, { size: [0.005, 0.15, 0.005], at: [0.2, 0.18, w / 2 + 0.001], colour: "#a85f00" }, { size: [0.045, 0.028, 0.055], at: [0.16, 0.3, w / 2 - 0.02], colour: DARK, shape: "soft" }, { size: [0.1, 0.016, 0.03], at: [0.465, 0.185, 0.19], colour: LAMP, lean: -0.55, glow: 1 }, { size: [0.05, 0.016, 0.012], at: [0.45, 0.19, 0.155], colour: LAMP, lean: 0.4, glow: 1 }, { side: [[0.5, 0.075], [0.575, 0.08], [0.53, 0.125]], size: [1, 1, 0.13], at: [0, 0, 0.17], colour: DARK },
      { size: [0.016, 0.022, 0.13], at: [-0.533, 0.265, 0.165], colour: RED, glow: 2 }, { size: [0.03, 0.07, 0.014], at: [-0.47, 0.345, 0.17], colour: DARK }, { size: [0.05, 0.05, 0.05], at: [-0.525, 0.15, 0.05], colour: STEEL, shape: "wheel", turn: Math.PI / 2 }]),
    { size: [0.1, 0.014, 0.5], at: [-0.48, 0.385, 0], colour: c, lean: 0.08 }, { size: [0.03, 0.09, 0.46], at: [-0.525, 0.175, 0], colour: DARK }, { size: [0.008, 0.034, 0.12], at: [-0.543, 0.215, 0], colour: "#f4f1e6" }, { size: [0.8, 0.05, 0.42], at: [0, 0.09, 0], colour: DARK },
    ...both([...wheel(0.34, w / 2 - 0.045, 0.21, 0.085, "#e8b45a", 0.78), ...wheel(-0.33, w / 2 - 0.05, 0.23, 0.1, "#e8b45a", 0.78)]),
  ];
}
const spokes = (x: number, r: number, wide: number, rim: string): Part[] => [{ size: [r, r, wide], at: [x, r / 2, 0], colour: RUBBER, shape: "tyre" }, { size: [r * 0.74, r * 0.74, wide * 1.04], at: [x, r / 2, 0], colour: "#34383d", shape: "tyre" }, ...[0, 0.785, 1.57, 2.356].map((a): Part => ({ size: [r * 0.74, 0.012, wide * 1.1], at: [x, r / 2, 0], colour: rim, lean: a })), { size: [r * 0.2, r * 0.2, wide * 1.3], at: [x, r / 2, 0], colour: rim, shape: "tyre" }];
/** Round lamp, long tank, two seats, a loud pipe. */
const bullet = (): Part[] => [
  ...spokes(0.44, 0.34, 0.07, STEEL), ...spokes(-0.42, 0.33, 0.085, STEEL), { size: [0.4, 0.05, 0.1], at: [0.44, 0.35, 0], colour: "#0f1012", shape: "soft" }, { size: [0.44, 0.06, 0.12], at: [-0.42, 0.36, 0], colour: "#0f1012", shape: "soft" },
  { size: [0.2, 0.26, 0.17], at: [0.04, 0.27, 0], colour: STEEL, shape: "soft" }, ...[0.32, 0.35, 0.38].map((y): Part => ({ size: [0.17, 0.013, 0.2], at: [0.08, y, 0], colour: "#6a7076" })), { size: [0.2, 0.16, 0.15], at: [-0.14, 0.25, 0], colour: "#3b3f44", shape: "soft" }, { size: [0.38, 0.18, 0.19], at: [0.1, 0.52, 0], colour: "#5a0f16", shape: "orb" }, ...both([{ size: [0.17, 0.06, 0.01], at: [0.12, 0.52, 0.09], colour: "#e3b04b", shape: "soft" }, { size: [0.03, 0.44, 0.03], at: [0.38, 0.4, 0.06], colour: STEEL, lean: 0.35, shape: "tube" }, { size: [0.025, 0.2, 0.04], at: [-0.34, 0.34, 0.08], colour: STEEL, lean: -0.2 }]),
  { size: [0.24, 0.07, 0.2], at: [-0.12, 0.5, 0], colour: "#4a2a1a", shape: "soft" }, { size: [0.24, 0.08, 0.18], at: [-0.36, 0.52, 0], colour: "#4a2a1a", shape: "soft" }, { size: [0.7, 0.055, 0.055], at: [-0.2, 0.17, 0.12], colour: "#d5dade", shape: "soft", lean: -0.06 }, { size: [0.03, 0.03, 0.52], at: [0.24, 0.7, 0], colour: DARK }, { size: [0.12, 0.15, 0.15], at: [0.34, 0.63, 0], colour: "#0f1012", shape: "orb" }, { size: [0.03, 0.12, 0.12], at: [0.4, 0.63, 0], colour: LAMP, shape: "orb", glow: 1 }, { size: [0.04, 0.07, 0.09], at: [-0.63, 0.46, 0], colour: RED, glow: 2, shape: "soft" }, ...[0.24, -0.24].map((z): Part => ({ size: [0.02, 0.07, 0.09], at: [0.26, 0.8, z], colour: STEEL, shape: "soft" })),
];
/** Low, sharp, all fairing. */
const racer = (): Part[] => [
  ...spokes(0.46, 0.3, 0.07, "#e3262b"), ...spokes(-0.42, 0.31, 0.11, "#e3262b"), { side: [[0.02, 0.14], [0.3, 0.2], [0.44, 0.42], [0.56, 0.5], [0.42, 0.62], [0.26, 0.6], [0.1, 0.44], [-0.1, 0.4], [-0.12, 0.2]], size: [1, 1, 0.19], at: [0, 0, 0], colour: "#1463d8" }, { side: [[0.02, 0.3], [0.36, 0.4], [0.42, 0.5], [0.08, 0.38]], size: [1, 1, 0.2], at: [0, 0, 0], colour: "#ffffff" }, { side: [[0.4, 0.6], [0.3, 0.72], [0.25, 0.7], [0.29, 0.59]], size: [1, 1, 0.13], at: [0, 0, 0], colour: "#5b7683" }, { size: [0.32, 0.17, 0.2], at: [0.08, 0.52, 0], colour: "#1463d8", shape: "orb" },
  { size: [0.2, 0.05, 0.17], at: [-0.13, 0.47, 0], colour: "#1c1c1e", shape: "soft" }, { side: [[-0.22, 0.42], [-0.6, 0.62], [-0.58, 0.67], [-0.2, 0.52]], size: [1, 1, 0.13], at: [0, 0, 0], colour: "#1463d8" }, { size: [0.18, 0.05, 0.13], at: [-0.37, 0.59, 0], colour: "#1c1c1e", shape: "soft", lean: -0.4 }, { size: [0.36, 0.05, 0.06], at: [-0.24, 0.27, 0], colour: STEEL, lean: 0.2 }, { size: [0.28, 0.08, 0.08], at: [-0.34, 0.33, 0.12], colour: "#3b3f44", shape: "soft", lean: -0.35 }, { size: [0.36, 0.05, 0.09], at: [0.46, 0.31, 0], colour: "#1463d8", shape: "soft" }, ...both([{ size: [0.03, 0.4, 0.03], at: [0.41, 0.34, 0.055], colour: "#e3b04b", lean: 0.35, shape: "tube" }, { size: [0.03, 0.03, 0.07], at: [0.54, 0.5, 0.05], colour: LAMP, glow: 1 }, { size: [0.03, 0.04, 0.07], at: [0.34, 0.68, 0.15], colour: "#1463d8", shape: "soft" }, { size: [0.03, 0.03, 0.12], at: [0.27, 0.6, 0.15], colour: DARK }]), { size: [0.02, 0.03, 0.1], at: [-0.6, 0.64, 0], colour: RED, glow: 2 },
];
/** Tall and thin, with a high mudguard. */
const dirt = (): Part[] => [
  ...[[0.47, 0.36], [-0.45, 0.34]].flatMap(([x, r]) => [...spokes(x, r, 0.075, STEEL), ...Array.from({ length: 14 }, (_, i): Part => { const a = (i / 14) * Math.PI * 2; return { size: [0.03, 0.03, 0.085], at: [x + Math.cos(a) * r * 0.5, r / 2 + Math.sin(a) * r * 0.5, 0], colour: "#0f1012", lean: a }; })]), { size: [0.4, 0.03, 0.12], at: [0.5, 0.48, 0], colour: "#ff6a13", shape: "soft", lean: 0.16 }, { size: [0.4, 0.03, 0.12], at: [-0.46, 0.6, 0], colour: "#ff6a13", shape: "soft", lean: -0.18 }, { size: [0.2, 0.24, 0.15], at: [0, 0.29, 0], colour: "#4a4f54", shape: "soft" }, { side: [[0.3, 0.42], [0.26, 0.62], [0.02, 0.6], [-0.1, 0.44], [0.1, 0.38]], size: [1, 1, 0.17], at: [0, 0, 0], colour: "#ff6a13" }, { side: [[0.24, 0.45], [0.2, 0.55], [0.06, 0.55], [0.02, 0.47]], size: [1, 1, 0.18], at: [0, 0, 0], colour: "#ffffff" },
  { size: [0.6, 0.06, 0.13], at: [-0.16, 0.61, 0], colour: "#1c1c1e", shape: "soft" }, { size: [0.3, 0.07, 0.06], at: [-0.34, 0.46, 0.1], colour: STEEL, shape: "soft", lean: -0.2 }, { size: [0.36, 0.045, 0.05], at: [-0.26, 0.22, 0], colour: "#34383d", lean: 0.08 }, ...both([{ size: [0.035, 0.5, 0.035], at: [0.385, 0.42, 0.055], colour: "#e3b04b", lean: 0.32, shape: "tube" }]), { size: [0.05, 0.15, 0.13], at: [0.37, 0.62, 0], colour: "#ffffff", shape: "soft", lean: 0.2 }, { size: [0.03, 0.07, 0.07], at: [0.4, 0.61, 0], colour: LAMP, shape: "orb", glow: 1 }, { size: [0.03, 0.03, 0.54], at: [0.26, 0.77, 0], colour: DARK }, { size: [0.03, 0.03, 0.07], at: [-0.63, 0.6, 0], colour: RED, glow: 2 },
];
const BIKES = { bullet, racer, dirt };
/** Lifts a rider to the seat and leans them forward: how high, how far. */
const POSE = { bullet: [0.05, 0.02], racer: [0.05, 0.34], dirt: [0.14, 0.1] } as const;
type Rider = (shirt: string, trousers: string, x: number, holds: boolean, bag: string | null) => Part[];

/** One of the vehicles of the garage with whoever sits on it. An empty name is the player. */
export function vehicle(kind: Exclude<Kind, "scooty">, on: string[], rider: Rider) {
  let parts: Part[]; if (kind === "suv" || kind === "super") parts = kind === "suv" ? suv() : supercar();
  else { const [up, lean] = POSE[kind]; parts = [...BIKES[kind](), ...on.flatMap((n, i) => { const f = FRIENDS.find((x) => x.name === n); return rider(f?.shirt ?? "#ffc917", f?.trousers ?? "#2c4f7c", i ? -0.42 : -0.1, i === 0, f ? null : "#a3262b").map((p) => ({ ...p, at: [p.at[0] + Math.max(0, p.at[1] - 0.5) * lean * (i ? 0.5 : 1), p.at[1] + (p.at[1] > 0.2 ? up : up * 0.6), p.at[2]] as [number, number, number] })); })]; }
  const m = new THREE.Mesh(build(parts), paint()); m.castShadow = true; m.scale.setScalar(kind === "suv" ? CAR * 1.04 : kind === "super" ? CAR * 1.02 : PERSON * 1.02); return m;
}
