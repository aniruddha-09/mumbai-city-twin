import type { Tape } from "../game/recording";
import type { City } from "./city";
import type { Closures, Crowd, Leg, Plan, Point, Scene, Totals, Venue } from "./simulation";

export type Person = { id: number; from: string; to: string; left: number; state: number; stuck: boolean; waited: number; place: string; at: [number, number]; train: number; legs: Leg[]; before: number; done: boolean };
export type Frame = { time: number; xz: Float32Array; angle: Float32Array; kind: Uint8Array; trains: Float32Array };

export type Spot = { x: number; z: number; r: number };
export type Around = { people: number; stuck: number; detours: number; flow: number };

export type ToWorker =
  | { type: "start"; city: City; at: number }
  | { type: "speed"; speed: number }
  | { type: "close"; closures: Closures }
  | { type: "jump"; run: number; to: number; closures: Closures; /** Skip most of the day instead of playing through it. */ quick?: boolean; /** Keep a recording of the evening. It is sent as a tape once the clock is there. */ record?: boolean }
  /** A person's number, or -1 to stop, or -2 for anyone with a long trip ahead. With a train, someone on it. */
  | { type: "follow"; id: number; train?: number; near?: Spot }
  /** Keep reporting on one place, or stop. */
  | { type: "watch"; spot: Spot | null }
  /** A crowd comes to a place, or goes home from it. */
  | { type: "gather"; venue: Venue; way: "in" | "out" }
  /** Keep working out one trip, or the travel time to one place from everywhere, or stop. */
  | { type: "plan"; trip: { from: Point; to: Point } | null }
  | { type: "reach"; to: Point | null }
  | { type: "frame"; frame: Frame };
export type FromWorker =
  | { type: "progress"; done: number; time: number }
  | { type: "ready"; areas: string[]; people: number; trainLines: number[]; roomLocal: number }
  /** run counts the jumps, so that a frame sent just before a jump can be told apart. */
  | { type: "frame"; run: number; frame: Frame; scenes: Scene[]; totals: Totals | null; crowds: Crowd[] | null; queues: number[] | null; roads: Float32Array | null }
  | { type: "full" }
  | { type: "tape"; run: number; tape: Tape }
  | { type: "plan"; plan: Plan }
  | { type: "reach"; minutes: Float32Array }
  | { type: "around"; around: Around }
  | { type: "mark"; totals: Totals }
  | { type: "person"; person: Person | null };
