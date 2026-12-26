/** What stands in the player's garage, and the scooty of the building. The names are made up. */
export type Kind = "scooty" | "suv" | "super" | "bullet" | "racer" | "dirt";
/** top and fast are the usual speed and the one with Fast held down, pull how quickly it gets there, turn how sharply it steers, off what is left of the speed away from the road. long and wide are half its size. */
export type Spec = { name: string; note: string; top: number; fast: number; pull: number; turn: number; off: number; long: number; wide: number; car: boolean };
export const SPECS: Record<Kind, Spec> = {
  scooty: { name: "scooty", note: "The scooty of the building", top: 0.85, fast: 1.1, pull: 1.1, turn: 2.3, off: 0.42, long: 0.03, wide: 0.01, car: false },
  suv: { name: "black SUV", note: "Big, calm, goes over anything", top: 1.05, fast: 1.4, pull: 1, turn: 2, off: 0.75, long: 0.06, wide: 0.027, car: true },
  super: { name: "Lambu Gini", note: "The fastest. Hates potholes", top: 1.35, fast: 1.95, pull: 1.6, turn: 2.2, off: 0.25, long: 0.058, wide: 0.027, car: true },
  bullet: { name: "Bullet", note: "Dug dug dug dug", top: 0.95, fast: 1.25, pull: 0.9, turn: 2.2, off: 0.5, long: 0.033, wide: 0.011, car: false },
  racer: { name: "racing bike", note: "Quick, and very loud", top: 1.25, fast: 1.75, pull: 1.7, turn: 2.6, off: 0.25, long: 0.032, wide: 0.01, car: false },
  dirt: { name: "off-road bike", note: "As fast on mud as on the road", top: 1.0, fast: 1.28, pull: 1.4, turn: 2.8, off: 1, long: 0.032, wide: 0.01, car: false },
};
/** In the order they are parked, from the wall on the left. */
export const GARAGE: Kind[] = ["suv", "super", "bullet", "racer", "dirt"];
