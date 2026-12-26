import * as THREE from "three";
import { build, type Part } from "./models";
import { MIRROR, SKY } from "./shine";
import { reachOf, settle, shadowOf } from "./seen";

/** The models that are seen from close by, down on the street. The map from above uses the small ones in models.ts. */

/** Mirrors parts to the other side. */
const both = (parts: Part[]): Part[] => parts.flatMap((p) => [p, { ...p, at: [p.at[0], p.at[1], -p.at[2]] as [number, number, number], turn: p.turn ? -p.turn : undefined }]);
const DARK = "#17191c", GLASS = "#2a3a44", STEEL = "#a9b0b5", PLATE = "#f4f1e6";
/** A tyre with a rim, on both sides. */
const tyres = (xs: number[], z: number, r: number, wide = 0.075): Part[] => xs.flatMap((x) => both([{ size: [r, r, wide], at: [x, r / 2, z], colour: "#1b1b1d", shape: "tyre" }, { size: [r * 0.58, r * 0.58, wide * 1.06], at: [x, r / 2, z], colour: STEEL, shape: "tyre" }, { size: [r * 0.2, r * 0.2, wide * 1.12], at: [x, r / 2, z], colour: "#4a4f54", shape: "tyre" }]));
/** Somebody at the wheel, as far as one can see them. */
const driver = (x: number, y: number, z: number, shirt: string, s = 1): Part[] => [{ size: [0.1 * s, 0.17 * s, 0.17 * s], at: [x, y, z], colour: shirt, shape: "soft" }, { size: [0.085 * s, 0.105 * s, 0.085 * s], at: [x, y + 0.14 * s, z], colour: "#8a5a3c", shape: "orb" }, { size: [0.09 * s, 0.07 * s, 0.09 * s], at: [x - 0.008 * s, y + 0.17 * s, z], colour: "#17120f", shape: "orb" }];

/** A small Indian hatchback or saloon. White takes the paint of the instance. */
function car(body: string, roof: string, boot: boolean): Part[] {
  const tail = boot ? -0.5 : -0.46, w = 0.44, sill = 0.12;
  return [
    // Body with wheel arches, seen from the side.
    { side: [[tail, sill + 0.02], [-0.4, sill], [-0.395, 0.18], [-0.36, 0.235], [-0.29, 0.25], [-0.22, 0.235], [-0.185, 0.18], [-0.18, sill - 0.01], [0.18, sill - 0.01], [0.185, 0.18], [0.22, 0.235], [0.29, 0.25], [0.36, 0.235], [0.395, 0.18], [0.4, sill], [0.49, sill + 0.02], [0.5, 0.24], [0.475, 0.31], [0.22, 0.365], [-0.34, 0.375], [tail + 0.01, boot ? 0.36 : 0.37], [tail - 0.005, 0.26]], size: [1, 1, w], at: [0, 0, 0], colour: body },
    // Glass, narrower than the body, and the roof on its pillars.
    { side: [[boot ? -0.36 : -0.445, 0.365], [boot ? -0.24 : -0.38, 0.52], [0.06, 0.53], [0.235, 0.36]], size: [1, 1, w * 0.86], at: [0, 0, 0], colour: GLASS }, { side: [[boot ? -0.255 : -0.4, 0.505], [boot ? -0.225 : -0.36, 0.545], [0.03, 0.552], [0.085, 0.51]], size: [1, 1, w * 0.88], at: [0, 0, 0], colour: roof },
    ...both([{ size: [0.022, 0.18, 0.012], at: [-0.09, 0.44, w * 0.43], colour: roof }, { size: [0.2, 0.02, 0.012], at: [0.152, 0.44, w * 0.427], colour: roof, lean: -0.77 }, { size: [0.022, 0.18, 0.012], at: [boot ? -0.28 : -0.4, 0.44, w * 0.427], colour: roof, lean: -0.5 },
      // Doors, handles, mirrors, a black strip along the side.
      { size: [0.005, 0.2, 0.005], at: [-0.09, 0.26, w / 2], colour: "#5b6167" }, { size: [0.005, 0.2, 0.005], at: [0.17, 0.27, w / 2], colour: "#5b6167" }, { size: [0.045, 0.011, 0.012], at: [-0.04, 0.325, w / 2 + 0.002], colour: DARK }, { size: [0.045, 0.011, 0.012], at: [-0.27, 0.325, w / 2 + 0.002], colour: DARK }, { size: [0.34, 0.022, 0.01], at: [0, 0.2, w / 2 + 0.002], colour: DARK }, { size: [0.035, 0.045, 0.05], at: [0.17, 0.4, w / 2 + 0.02], colour: DARK, shape: "soft" },
      { size: [0.05, 0.055, 0.1], at: [0.478, 0.272, 0.155], colour: "#fff8df", shape: "soft", glow: 1 }, { size: [0.03, 0.075, 0.08], at: [tail + 0.005, 0.3, 0.17], colour: "#c4181f", shape: "soft", glow: 2 }]),
    { size: [0.05, 0.075, w * 0.98], at: [0.49, 0.165, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.05, 0.075, w * 0.98], at: [tail - 0.005, 0.175, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.02, 0.04, 0.17], at: [0.5, 0.255, 0], colour: DARK }, { size: [0.01, 0.036, 0.13], at: [0.516, 0.18, 0], colour: PLATE }, { size: [0.01, 0.036, 0.13], at: [tail - 0.03, 0.22, 0], colour: PLATE }, { size: [0.8, 0.06, 0.36], at: [0, 0.11, 0], colour: DARK },
    ...tyres([0.29, -0.29], w / 2 - 0.035, 0.2),
  ];
}
/** Kaali-peeli: black below, yellow on top, a rack on the roof. */
const taxi = (): Part[] => [...car("#1b1c1f", "#ffc20e", false), ...both([{ size: [0.3, 0.012, 0.012], at: [-0.17, 0.585, 0.13], colour: STEEL }]), ...[-0.31, -0.21, -0.12, -0.03].map((x): Part => ({ size: [0.012, 0.012, 0.27], at: [x, 0.583, 0], colour: STEEL })), { size: [0.05, 0.05, 0.13], at: [0.02, 0.575, 0], colour: "#fff3c4", shape: "soft", glow: 1 }];

/** The Bajaj auto of Mumbai: black body, yellow hood, one wheel in front, open at the sides. */
const auto = (): Part[] => [
  // Floor, nose with the front mudguard, and the back with the engine.
  { size: [0.72, 0.045, 0.42], at: [-0.03, 0.17, 0], colour: "#1f2422" }, { side: [[0.2, 0.17], [0.24, 0.45], [0.31, 0.45], [0.42, 0.33], [0.45, 0.2], [0.36, 0.17]], size: [1, 1, 0.26], at: [0, 0, 0], colour: "#1f2422" }, { side: [[-0.42, 0.14], [-0.44, 0.4], [-0.3, 0.42], [-0.16, 0.36], [-0.14, 0.16]], size: [1, 1, 0.44], at: [0, 0, 0], colour: "#1f2422" }, { size: [0.03, 0.05, 0.445], at: [-0.42, 0.33, 0], colour: "#ffc20e" },
  { size: [0.18, 0.05, 0.13], at: [0.38, 0.2, 0], colour: "#ffc20e", shape: "soft" },
  // Seats, the driver in khaki, handlebar.
  { size: [0.13, 0.1, 0.36], at: [-0.17, 0.33, 0], colour: "#7a2a22", shape: "soft" }, { size: [0.05, 0.2, 0.36], at: [-0.28, 0.45, 0], colour: "#7a2a22", shape: "soft" }, { size: [0.12, 0.08, 0.2], at: [0.03, 0.3, 0], colour: "#3a2f2a", shape: "soft" }, ...driver(0.04, 0.42, 0, "#b99b62", 0.95), { size: [0.16, 0.045, 0.045], at: [0.13, 0.42, 0.07], colour: "#b99b62", lean: -0.15 }, { size: [0.16, 0.045, 0.045], at: [0.13, 0.42, -0.07], colour: "#b99b62", lean: -0.15 }, { size: [0.02, 0.02, 0.24], at: [0.21, 0.42, 0], colour: DARK },
  // Windscreen, posts and the hood.
  { size: [0.008, 0.2, 0.32], at: [0.235, 0.545, 0], colour: "#7f97a1", lean: 0.2 }, ...both([{ size: [0.014, 0.25, 0.014], at: [0.232, 0.545, 0.165], colour: DARK, lean: 0.2 }, { size: [0.014, 0.28, 0.014], at: [-0.1, 0.53, 0.2], colour: DARK }, { size: [0.17, 0.26, 0.012], at: [-0.36, 0.53, 0.205], colour: "#26302c" }, { size: [0.03, 0.035, 0.03], at: [0.24, 0.47, 0.2], colour: DARK, shape: "soft" }, { size: [0.035, 0.028, 0.028], at: [0.43, 0.26, 0.1], colour: "#ff9d2e", glow: 1, shape: "soft" }, { size: [0.012, 0.045, 0.05], at: [-0.44, 0.25, 0.16], colour: "#c4181f", glow: 2 }]),
  { side: [[-0.47, 0.62], [-0.45, 0.68], [-0.36, 0.72], [0.1, 0.725], [0.23, 0.69], [0.255, 0.645], [0.2, 0.64], [-0.3, 0.64]], size: [1, 1, 0.45], at: [0, 0, 0], colour: "#ffc20e" }, { size: [0.012, 0.23, 0.4], at: [-0.45, 0.53, 0], colour: "#26302c", lean: 0.05 }, { size: [0.014, 0.09, 0.2], at: [-0.458, 0.57, 0], colour: "#7f97a1", lean: 0.05 },
  { size: [0.05, 0.075, 0.075], at: [0.425, 0.33, 0], colour: "#fff8df", shape: "orb", glow: 1 }, { size: [0.01, 0.035, 0.12], at: [-0.448, 0.2, 0], colour: "#ffd23c" }, { size: [0.01, 0.03, 0.1], at: [0.46, 0.22, 0], colour: "#ffd23c" },
  { size: [0.17, 0.17, 0.055], at: [0.36, 0.085, 0], colour: "#1b1b1d", shape: "tyre" }, { size: [0.09, 0.09, 0.06], at: [0.36, 0.085, 0], colour: STEEL, shape: "tyre" }, ...tyres([-0.29], 0.19, 0.17, 0.055),
];

/** A red BEST bus with a door, seats full of people and a lit board. */
const bus = (): Part[] => {
  const p: Part[] = [
    { size: [1.9, 0.33, 0.5], at: [0, 0.32, 0], colour: "#c9141d", shape: "soft" }, { size: [1.88, 0.035, 0.507], at: [0, 0.45, 0], colour: "#f7efdc" }, { size: [1.87, 0.27, 0.46], at: [0, 0.58, 0], colour: "#202a31" }, { size: [1.9, 0.12, 0.5], at: [0, 0.76, 0], colour: "#c9141d", shape: "soft" }, { size: [1.8, 0.03, 0.42], at: [0, 0.83, 0], colour: "#e9e4da", shape: "soft" }, { size: [0.36, 0.06, 0.28], at: [-0.45, 0.86, 0], colour: "#d8d3c8", shape: "soft" },
    // Front: windscreen with a post, the board, lamps, bumper.
    { size: [0.012, 0.27, 0.45], at: [0.945, 0.585, 0], colour: "#31424d" }, { size: [0.02, 0.27, 0.016], at: [0.947, 0.585, 0], colour: "#c9141d" }, { size: [0.012, 0.085, 0.4], at: [0.952, 0.765, 0], colour: "#ffb02e", glow: 1 }, { size: [0.03, 0.09, 0.49], at: [0.955, 0.2, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.03, 0.09, 0.49], at: [-0.955, 0.2, 0], colour: "#2b2e32", shape: "soft" }, { size: [0.012, 0.2, 0.36], at: [-0.947, 0.6, 0], colour: "#31424d" }, { size: [0.01, 0.04, 0.15], at: [0.973, 0.2, 0], colour: "#ffd23c" }, { size: [0.01, 0.04, 0.15], at: [-0.973, 0.2, 0], colour: "#ffd23c" },
    ...both([{ size: [0.014, 0.07, 0.09], at: [0.953, 0.3, 0.17], colour: "#fff8df", glow: 1 }, { size: [0.014, 0.12, 0.05], at: [-0.953, 0.33, 0.2], colour: "#c4181f", glow: 2 }, { size: [0.05, 0.09, 0.02], at: [0.93, 0.62, 0.29], colour: DARK }, { size: [1.86, 0.018, 0.5 - 0.496 + 0.01], at: [0, 0.525, 0.234], colour: "#8d9499" }]),
    { size: [1.7, 0.08, 0.4], at: [0, 0.14, 0], colour: DARK }, ...tyres([0.58, -0.55], 0.2, 0.24, 0.09), ...both([{ size: [0.32, 0.14, 0.012], at: [0.58, 0.21, 0.248], colour: DARK, shape: "soft" }, { size: [0.32, 0.14, 0.012], at: [-0.55, 0.21, 0.248], colour: DARK, shape: "soft" }]),
    // The door is on the left, where the footpath is.
    { size: [0.2, 0.5, 0.012], at: [0.79, 0.43, -0.249], colour: "#141a1e" }, { size: [0.012, 0.5, 0.016], at: [0.79, 0.43, -0.251], colour: "#f7efdc" }, { size: [0.17, 0.5, 0.012], at: [-0.8, 0.43, -0.249], colour: "#141a1e" },
  ];
  for (let x = -0.92; x <= 0.7; x += 0.18) p.push(...both([{ size: [0.022, 0.27, 0.02], at: [x, 0.585, 0.236], colour: "#c9141d" }]));
  const S = ["#e4572e", "#2e6fbb", "#f2b134", "#3a9d6e", "#e8e4da", "#8e4a8b", "#5ab6c9", "#c2457a"]; for (let i = 0; i < 8; i++) for (const k of [1, -1]) if ((i * 5 + k) % 4 !== 1) p.push({ size: [0.07, 0.12, 0.09], at: [-0.83 + i * 0.18, 0.52, k * 0.185], colour: S[(i * 3 + k + 1) % 8], shape: "soft" }, { size: [0.06, 0.08, 0.065], at: [-0.83 + i * 0.18, 0.62, k * 0.185], colour: i % 3 ? "#8a5a3c" : "#5c3a26", shape: "orb" }, { size: [0.066, 0.05, 0.07], at: [-0.835 + i * 0.18, 0.65, k * 0.185], colour: "#17120f", shape: "orb" });
  return p;
};

/** A motorbike with its rider. The shirt takes the colour of the instance. */
const bike = (): Part[] => [
  ...[0.34, -0.32].flatMap((x): Part[] => [{ size: [0.3, 0.3, 0.05], at: [x, 0.15, 0], colour: "#1b1b1d", shape: "tyre" }, { size: [0.2, 0.2, 0.054], at: [x, 0.15, 0], colour: "#6a7076", shape: "tyre" }, { size: [0.06, 0.06, 0.08], at: [x, 0.15, 0], colour: STEEL, shape: "tyre" }]),
  { size: [0.24, 0.17, 0.14], at: [0, 0.2, 0], colour: "#3b3f44", shape: "soft" }, { size: [0.26, 0.13, 0.13], at: [0.1, 0.4, 0], colour: "#a3262b", shape: "soft" }, { size: [0.42, 0.06, 0.14], at: [-0.2, 0.42, 0], colour: "#17191c", shape: "soft" }, { size: [0.16, 0.08, 0.11], at: [-0.38, 0.4, 0], colour: "#a3262b", shape: "soft" }, { size: [0.035, 0.42, 0.09], at: [0.29, 0.34, 0], colour: STEEL, lean: 0.35 }, { size: [0.02, 0.02, 0.42], at: [0.2, 0.55, 0], colour: DARK }, { size: [0.07, 0.1, 0.11], at: [0.29, 0.49, 0], colour: "#fff8df", shape: "orb", glow: 1 }, { size: [0.03, 0.05, 0.08], at: [-0.47, 0.41, 0], colour: "#c4181f", glow: 2 }, { size: [0.34, 0.045, 0.045], at: [-0.24, 0.16, 0.1], colour: STEEL, lean: 0.12 },
  ...both([{ size: [0.03, 0.05, 0.05], at: [0.2, 0.63, 0.16], colour: DARK, shape: "soft" }, { size: [0.32, 0.12, 0.11], at: [0, 0.47, 0.11], colour: "#2c4160", shape: "pill", lean: 0 }, { size: [0.1, 0.32, 0.1], at: [0.1, 0.3, 0.12], colour: "#2c4160", shape: "tube" }, { size: [0.18, 0.07, 0.08], at: [0.13, 0.13, 0.12], colour: "#2a211c", shape: "soft" }, { size: [0.3, 0.075, 0.075], at: [0.05, 0.66, 0.17], colour: "#ffffff", shape: "soft", lean: -0.5 }, { size: [0.07, 0.06, 0.06], at: [0.18, 0.575, 0.17], colour: "#8a5a3c", shape: "orb" }]),
  { size: [0.17, 0.36, 0.3], at: [-0.09, 0.68, 0], colour: "#ffffff", shape: "soft", lean: -0.14 }, { size: [0.19, 0.21, 0.19], at: [-0.04, 0.95, 0], colour: "#1c1e22", shape: "orb" }, { size: [0.05, 0.08, 0.14], at: [0.045, 0.94, 0], colour: "#5b7683", shape: "soft" },
];

const SKIN = "#8a5a3c", HAIR = "#17120f", W = "#ffffff";
/** The face looks along x. */
export const head = (hair: string, long: boolean): Part[] => [
  { size: [0.09, 0.09, 0.09], at: [0, 0.965, 0], colour: SKIN, shape: "tube", dress: 3 }, { size: [0.168, 0.21, 0.156], at: [0.012, 1.085, 0], colour: SKIN, shape: "orb", dress: 3 }, { size: [0.045, 0.04, 0.032], at: [0.098, 1.075, 0], colour: SKIN, shape: "orb", dress: 3 }, { size: [0.182, 0.15, 0.176], at: [-0.014, 1.14, 0], colour: hair, shape: "orb", dress: 4 }, { size: [0.11, 0.15, 0.17], at: [-0.045, 1.085, 0], colour: hair, shape: "orb", dress: 4 },
  ...both([{ size: [0.014, 0.018, 0.024], at: [0.088, 1.098, 0.034], colour: "#17120f", shape: "orb" }, { size: [0.012, 0.007, 0.036], at: [0.09, 1.122, 0.034], colour: "#17120f" }, { size: [0.03, 0.05, 0.02], at: [0.005, 1.08, 0.08], colour: SKIN, shape: "orb", dress: 3 }]), { size: [0.012, 0.009, 0.04], at: [0.087, 1.035, 0], colour: "#6b2f28" },
  ...(long ? [{ size: [0.09, 0.3, 0.13], at: [-0.085, 0.99, 0], colour: hair, shape: "pill", dress: 4 } as Part, { size: [0.01, 0.014, 0.014], at: [0.096, 1.135, 0], colour: "#c4181f", shape: "orb" } as Part] : []),
];
/** Arms and legs hang from here. */
export const HIP = 0.52, KNEE = 0.29, SHOULDER = 0.9;
const leg = (z: number, l: number, bare = false): Part[] => [{ size: [0.125, 0.29, 0.125], at: [0, 0.4, z], colour: "#2c3a52", shape: "pill", dress: 2, limb: l }, { size: [0.1, 0.28, 0.1], at: [0, 0.18, z], colour: bare ? SKIN : "#2c3a52", shape: "pill", dress: bare ? 3 : 2, limb: l + 4 }, { size: [0.19, 0.065, 0.095], at: [0.035, 0.033, z], colour: bare ? "#5a3a24" : "#25211f", shape: "soft", limb: l + 4 }];
const arm = (z: number, l: number, sleeve: number): Part[] => [{ size: [0.1, sleeve, 0.1], at: [0, 0.905 - sleeve / 2, z], colour: W, shape: "pill", dress: 1, limb: l }, { size: [0.07, 0.42, 0.07], at: [0.004, 0.7, z * 1.03], colour: SKIN, shape: "pill", dress: 3, limb: l }, { size: [0.062, 0.09, 0.05], at: [0.008, 0.475, z * 1.03], colour: SKIN, shape: "orb", dress: 3, limb: l }];
/** Somebody in a shirt and trousers. */
const man = (): Part[] => [...head(HAIR, false), { size: [0.19, 0.44, 0.35], at: [0, 0.72, 0], colour: W, shape: "soft", taper: [0.98, 1.06], dress: 1 }, { size: [0.14, 0.05, 0.16], at: [0, 0.93, 0], colour: W, shape: "soft", dress: 1 }, { size: [0.172, 0.12, 0.31], at: [0, 0.505, 0], colour: "#2c3a52", shape: "soft", dress: 2 }, { size: [0.195, 0.026, 0.335], at: [0, 0.535, 0], colour: "#2a1c14" }, ...leg(0.082, 1), ...leg(-0.082, 2), ...arm(0.215, 3, 0.2), ...arm(-0.215, 4, 0.2)];
/** Somebody in a long kurta with a dupatta. */
const woman = (): Part[] => [...head(HAIR, true), { size: [0.18, 0.36, 0.31], at: [0, 0.75, 0], colour: W, shape: "soft", taper: [0.98, 1.05], dress: 1 }, { size: [0.23, 0.34, 0.35], at: [0, 0.47, 0], colour: W, shape: "tube", taper: [0.78, 0.84], dress: 1 }, { size: [0.205, 0.4, 0.07], at: [0.004, 0.76, 0.1], colour: "#f2e3c2", shape: "soft" }, { size: [0.05, 0.42, 0.09], at: [-0.1, 0.72, 0.12], colour: "#f2e3c2", shape: "soft" }, { size: [0.1, 0.14, 0.05], at: [0, 0.5, -0.235], colour: "#7a3b2a", shape: "soft" }, ...leg(0.07, 1), ...leg(-0.07, 2), ...arm(0.19, 3, 0.28), ...arm(-0.19, 4, 0.28)];

/** A coach of a Mumbai local: cream above, the colour of the line below, open doors with people standing in them. */
const coach = (cab: boolean): Part[] => {
  const x1 = cab ? 0.36 : 0.5, p: Part[] = [
    { size: [0.96, 0.035, 0.24], at: [0, 0.09, 0], colour: "#2b2e32" }, { size: [x1 + 0.5, 0.15, 0.35], at: [(x1 - 0.5) / 2, 0.18, 0], colour: "#ffffff" }, { size: [x1 + 0.5, 0.03, 0.354], at: [(x1 - 0.5) / 2, 0.262, 0], colour: "#5b2a7a" }, { size: [x1 + 0.5, 0.16, 0.345], at: [(x1 - 0.5) / 2, 0.35, 0], colour: "#efe8da" },
    { side: [[-0.165, 0], [-0.15, 0.035], [-0.09, 0.058], [0.09, 0.058], [0.15, 0.035], [0.165, 0]], size: [1, 1, x1 + 0.5], at: [0, 0, 0], colour: "#c9ccca", turn: Math.PI / 2 },
  ];
  p[4].at = [(x1 - 0.5) / 2, 0.43, 0];
  for (const x of cab ? [-0.38, -0.05] : [-0.36, 0, 0.36]) {
    p.push(...both([{ size: [0.105, 0.27, 0.012], at: [x, 0.265, 0.17], colour: "#1a1512" }, { size: [0.008, 0.25, 0.008], at: [x, 0.265, 0.18], colour: "#c9d0d3" }, { size: [0.03, 0.27, 0.014], at: [x + 0.066, 0.265, 0.172], colour: "#b9b2a4" }]));
    // People at the open door.
    for (const [k, dx, c] of [[1, -0.025, "#e4572e"], [1, 0.028, "#2e6fbb"], [-1, 0.02, "#3a9d6e"], [-1, -0.03, "#e8e4da"]] as const) p.push({ size: [0.03, 0.07, 0.04], at: [x + dx, 0.265, k * 0.165], colour: c, shape: "soft" }, { size: [0.028, 0.085, 0.034], at: [x + dx, 0.19, k * 0.163], colour: "#2c3a52", shape: "soft" }, { size: [0.028, 0.036, 0.027], at: [x + dx, 0.32, k * 0.167], colour: SKIN, shape: "orb" }, { size: [0.03, 0.022, 0.03], at: [x + dx, 0.334, k * 0.164], colour: HAIR, shape: "orb" });
  }
  for (const x of cab ? [-0.29, -0.215, -0.14, 0.04, 0.12] : [-0.27, -0.18, -0.09, 0.09, 0.18, 0.27, -0.455, 0.455]) p.push(...both([{ size: [0.062, 0.075, 0.01], at: [x, 0.335, 0.172], colour: "#26323a", glow: 3 }, ...[0.318, 0.335, 0.352].map((y): Part => ({ size: [0.062, 0.004, 0.006], at: [x, y, 0.179], colour: "#9aa3a8" }))]));
  for (const x of [-0.3, 0.3]) p.push({ size: [0.2, 0.05, 0.22], at: [x, 0.055, 0], colour: "#3a3d42", shape: "soft" }, ...both([{ size: [0.075, 0.075, 0.02], at: [x - 0.065, 0.04, 0.1], colour: "#7b8187", shape: "tyre" }, { size: [0.075, 0.075, 0.02], at: [x + 0.065, 0.04, 0.1], colour: "#7b8187", shape: "tyre" }]));
  for (const x of [-0.32, -0.1, 0.12, 0.32]) if (!cab || x < 0.3) p.push({ size: [0.07, 0.022, 0.09], at: [x, 0.492, 0], colour: "#a7aaa7", shape: "soft" });
  if (!cab) p.push(...both([{ size: [0.13, 0.008, 0.008], at: [0.17, 0.52, 0.05], colour: "#4a4f54", lean: 0.7 }, { size: [0.13, 0.008, 0.008], at: [0.17, 0.6, 0.05], colour: "#4a4f54", lean: -0.7 }]), { size: [0.02, 0.01, 0.26], at: [0.12, 0.64, 0], colour: "#2b2e32" }, { size: [0.03, 0.26, 0.2], at: [0.505, 0.28, 0], colour: "#2b2e32" });
  else p.push(
    // The face of the train.
    { side: [[0.34, 0.1], [0.34, 0.47], [0.4, 0.465], [0.47, 0.37], [0.5, 0.24], [0.5, 0.1]], size: [1, 1, 0.35], at: [0, 0, 0], colour: "#ffffff" }, { size: [0.012, 0.115, 0.29], at: [0.451, 0.424, 0], colour: "#182026", lean: 0.62 }, { size: [0.014, 0.115, 0.012], at: [0.454, 0.424, 0], colour: "#efe8da", lean: 0.62 }, { size: [0.03, 0.04, 0.2], at: [0.385, 0.48, 0], colour: "#ff9d2e", glow: 1, lean: 0.1 }, { size: [0.012, 0.035, 0.352], at: [0.508, 0.27, 0], colour: "#5b2a7a" }, { size: [0.03, 0.08, 0.3], at: [0.505, 0.085, 0], colour: "#ffc20e" }, { size: [0.05, 0.04, 0.05], at: [0.52, 0.12, 0], colour: "#2b2e32" },
    ...both([{ size: [0.016, 0.045, 0.055], at: [0.512, 0.2, 0.115], colour: "#fffbe0", glow: 1, shape: "soft" }, { size: [0.05, 0.08, 0.008], at: [0.385, 0.36, 0.174], colour: "#182026" }]), { size: [0.03, 0.26, 0.2], at: [-0.505, 0.28, 0], colour: "#2b2e32" });
  return p;
};

/** Holding on to a handle above, and sitting on a bench. These do not move their limbs. */
const still = (p: Part[]) => p.map(({ limb, ...x }) => { void limb; return x; });
const holding = (): Part[] => [...still(man().filter((p) => p.limb !== 3)), { size: [0.09, 0.24, 0.09], at: [0.02, 0.99, 0.2], colour: W, shape: "pill", dress: 1 }, { size: [0.068, 0.26, 0.068], at: [0.03, 1.17, 0.19], colour: SKIN, shape: "pill", dress: 3 }];
const sitting = (): Part[] => [...head(HAIR, false).map((p) => ({ ...p, at: [p.at[0], p.at[1] - 0.09, p.at[2]] as [number, number, number] })), { size: [0.19, 0.42, 0.35], at: [0, 0.63, 0], colour: W, shape: "soft", dress: 1 }, ...both([{ size: [0.34, 0.125, 0.125], at: [0.13, 0.43, 0.082], colour: "#2c3a52", shape: "soft", dress: 2 }, { size: [0.1, 0.38, 0.1], at: [0.27, 0.22, 0.082], colour: "#2c3a52", shape: "pill", dress: 2 }, { size: [0.19, 0.06, 0.095], at: [0.3, 0.03, 0.082], colour: "#25211f", shape: "soft" }, { size: [0.1, 0.24, 0.1], at: [0.02, 0.7, 0.21], colour: W, shape: "pill", dress: 1 }, { size: [0.24, 0.07, 0.07], at: [0.13, 0.55, 0.19], colour: SKIN, shape: "soft", dress: 3 }])];
const PARTS = { auto, taxi, car: () => car(W, W, false), saloon: () => car(W, W, true), bus, bike, man, woman, holding, sitting, coach: () => coach(false), cab: () => coach(true) };
type Name = keyof typeof PARTS;
export const REAL = Object.fromEntries(Object.entries(PARTS).map(([k, f]) => [k, (coarse = false) => build(f(), coarse)])) as Record<Name, (coarse?: boolean) => THREE.BufferGeometry>;

/** Shared by everything that shines at night. */
export const NIGHT = { value: 0 };
/** Paint and glass: a little shiny, with lamps that come on in the dark. aBrake lights up the red ones. */
export function paint(brakes = false) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: "#8a9096" });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = NIGHT; Object.assign(s.uniforms, SKY); s.vertexShader = `attribute vec3 aPart; ${brakes ? "attribute float aBrake;" : ""} varying float vGlow; varying float vBrake;\n${s.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\nvGlow = aPart.x; vBrake = ${brakes ? "aBrake" : "0.0"};`)
      .replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = min(color.r, min(color.g, color.b)) > 0.97 ? instanceColor.rgb : color.rgb; // only white parts take the paint\n#endif");
    s.fragmentShader = `${MIRROR}uniform float uNight; varying float vGlow; varying float vBrake;\n${s.fragmentShader}`.replace("#include <opaque_fragment>", "float lamp = vGlow < 0.5 ? 0.0 : vGlow < 1.5 ? 0.15 + uNight * 1.3 : vGlow < 2.5 ? uNight * 0.5 + vBrake * 1.1 : uNight * 0.9;\noutgoingLight += (vGlow > 2.5 ? vec3(1.0, 0.82, 0.5) : diffuseColor.rgb) * lamp * 1.6;\n{ vec3 eye = normalize(vViewPosition), way = inverseTransformDirection(reflect(-eye, normal), viewMatrix); float edge = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 4.0), pane = smoothstep(0.02, 0.0, abs(diffuseColor.b - 0.058) + abs(diffuseColor.r - 0.023)); float much = min(1.0, 0.05 + edge * 0.5 + pane * 0.32); outgoingLight = mix(outgoingLight, mirrored(way), much * step(vGlow, 0.5)); }\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `paint${brakes}`; return m;
}
/** People who walk: aStep is how far they are in their step and how big it is, aLook picks trousers, skin and hair. The shirt is the instance colour. */
export function dressed() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec3 aPart; attribute vec2 aStep; attribute float aLook;
      vec2 turned(vec2 p, float a) { float c = cos(a), k = sin(a); return vec2(p.x * c - p.y * k, p.x * k + p.y * c); }
      float limbAngle(float l) { float side = (l < 1.5 || (l > 3.5 && l < 5.5)) ? 1.0 : -1.0; return sin(aStep.x) * side * aStep.y * (l > 2.5 && l < 4.5 ? 0.42 : 0.5); }
      float kneeAngle(float l) { float side = l < 5.5 ? 1.0 : -1.0; return -(0.08 + max(0.0, cos(aStep.x) * side) * 0.95) * aStep.y; }
      vec3 pick(float n) { float k = fract(aLook * n); return vec3(k, fract(k * 7.3), fract(k * 13.7)); }\n${s.vertexShader}`
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float limb = aPart.z; if (limb > 0.5) { if (limb > 4.5) objectNormal.xy = turned(objectNormal.xy, kneeAngle(limb)); objectNormal.xy = turned(objectNormal.xy, limbAngle(limb)); }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        if (aPart.z > 0.5) { if (aPart.z > 4.5) transformed.xy = turned(transformed.xy - vec2(0.0, ${KNEE}), kneeAngle(aPart.z)) + vec2(0.0, ${KNEE}); float top = aPart.z > 2.5 && aPart.z < 4.5 ? ${SHOULDER} : ${HIP}; transformed.xy = turned(transformed.xy - vec2(0.0, top), limbAngle(aPart.z)) + vec2(0.0, top); }`)
      .replace("#include <color_vertex>", `#include <color_vertex>
        if (aPart.y > 0.5) { vec3 k = pick(aPart.y * 3.17); vec3 shirt = instanceColor.rgb;
          if (aPart.y < 1.5) vColor.rgb = color.rgb * shirt;
          else if (aPart.y < 2.5) vColor.rgb = k.x < 0.3 ? vec3(0.035, 0.06, 0.13) : k.x < 0.5 ? vec3(0.02, 0.022, 0.028) : k.x < 0.68 ? vec3(0.27, 0.2, 0.11) : k.x < 0.85 ? vec3(0.1, 0.1, 0.11) : vec3(0.5, 0.47, 0.4);
          else if (aPart.y < 3.5) vColor.rgb = mix(vec3(0.13, 0.055, 0.03), vec3(0.42, 0.21, 0.12), k.x);
          else vColor.rgb = k.x > 0.86 ? vec3(0.3, 0.29, 0.28) : vec3(0.009, 0.006, 0.005); } else vColor.rgb = color.rgb;`);
  };
  m.customProgramCacheKey = () => "dressed"; return m;
}

/** Many people at once, men and women. Those close by have rounder shapes. */
export class Folk {
  readonly group = new THREE.Group(); private readonly pools: { mesh: THREE.InstancedMesh; step: THREE.InstancedBufferAttribute; look: THREE.InstancedBufferAttribute; n: number }[]; private readonly o = new THREE.Object3D();
  /** What is drawn: a man and a woman, or one kind of figure for both. */
  constructor(private readonly most: number, kinds: [Name, Name] = ["man", "woman"], private readonly near = 1.1) {
    this.pools = [false, true].flatMap((coarse) => kinds.map((k) => {
      const g = REAL[k](coarse), mesh = new THREE.InstancedMesh(g, dressed(), most), step = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2), look = new THREE.InstancedBufferAttribute(new Float32Array(most), 1); step.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aStep", step); g.setAttribute("aLook", look);
      mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; mesh.setColorAt(0, new THREE.Color("#fff")); this.group.add(mesh); if (!coarse) this.group.add(shadowOf(mesh, REAL[k](true))); return { mesh, step, look, n: 0 };
    }));
  }
  clear() { for (const p of this.pools) p.n = 0; }
  /** id decides how somebody looks, so that they keep their face. */
  add(id: number, x: number, y: number, z: number, turn: number, size: number, shirt: THREE.Color, phase: number, swing: number, away: number) {
    const look = (id * 0.6180339) % 1, p = this.pools[(away > this.near ? 2 : 0) + ((id * 0.7548776) % 1 < 0.42 ? 1 : 0)]; if (p.n >= this.most) return;
    const { o } = this; o.position.set(x, y, z); o.rotation.set(0, -turn, 0); o.scale.setScalar(size); o.updateMatrix(); p.mesh.setMatrixAt(p.n, o.matrix); p.mesh.setColorAt(p.n, shirt); p.step.setXY(p.n, phase, swing); p.look.setX(p.n++, look + 0.013);
  }
  done() { for (const p of this.pools) settle(p.mesh, p.n, reachOf(p.mesh.geometry), [p.step, p.look]); }
}
/** Vehicles, each kind close by and further away. */
export class Fleet {
  readonly group = new THREE.Group(); private readonly pools: { mesh: THREE.InstancedMesh; brake: THREE.InstancedBufferAttribute; n: number }[]; private readonly o = new THREE.Object3D();
  constructor(private readonly kinds: Name[], private readonly most: number) {
    this.pools = [false, true].flatMap((coarse) => kinds.map((k) => { const g = REAL[k](coarse), mesh = new THREE.InstancedMesh(g, paint(true), most), brake = new THREE.InstancedBufferAttribute(new Float32Array(most), 1); g.setAttribute("aBrake", brake); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; mesh.setColorAt(0, new THREE.Color("#fff")); this.group.add(mesh); if (!coarse) this.group.add(shadowOf(mesh, REAL[k](true))); return { mesh, brake, n: 0 }; }));
  }
  clear() { for (const p of this.pools) p.n = 0; }
  add(kind: number, x: number, y: number, z: number, turn: number, pitch: number, size: number, colour: THREE.Color, brake: boolean, away: number) {
    const p = this.pools[(away > 1.9 ? this.kinds.length : 0) + kind]; if (p.n >= this.most) return; const { o } = this; o.position.set(x, y, z); o.rotation.set(0, -turn, 0); o.rotateZ(pitch); o.scale.setScalar(size); o.updateMatrix(); p.mesh.setMatrixAt(p.n, o.matrix); p.mesh.setColorAt(p.n, colour); p.brake.setX(p.n++, brake ? 1 : 0);
  }
  done() { for (const p of this.pools) settle(p.mesh, p.n, reachOf(p.mesh.geometry), [p.brake]); }
}
/** A geometry for people in one group, each with a look of their own. */
export function lookalikes(name: Name, n: number, coarse = false) { const g = REAL[name](coarse); g.setAttribute("aStep", new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute("aLook", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 0.618034) % 1), 1)); return g; }
