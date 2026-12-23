import type { City } from "./city";
import type { Closures, Leg, Scene, Totals } from "./simulation";

export type Person = { id: number; from: string; to: string; left: number; state: number; stuck: boolean; waited: number; place: string; at: [number, number]; train: number; legs: Leg[]; before: number; done: boolean };
export type Frame = { time: number; xz: Float32Array; angle: Float32Array; kind: Uint8Array; trains: Float32Array };

export type Spot = { x: number; z: number; r: number };
export type Around = { people: number; stuck: number; detours: number; flow: number };

export type ToWorker =
  | { type: "start"; city: City; at: number }
  | { type: "speed"; speed: number }
  | { type: "close"; closures: Closures }
  | { type: "jump"; run: number; to: number; closures: Closures }
  /** A person's number, or -1 to stop, or -2 for anyone with a long trip ahead. With a train, someone on it. */
  | { type: "follow"; id: number; train?: number; near?: Spot }
  /** Keep reporting on one place, or stop. */
  | { type: "watch"; spot: Spot | null }
  | { type: "frame"; frame: Frame };
export type FromWorker =
  | { type: "progress"; done: number; time: number }
  | { type: "ready"; areas: string[]; people: number; trainLines: number[]; roomLocal: number }
  /** run counts the jumps, so that a frame sent just before a jump can be told apart. */
  | { type: "frame"; run: number; frame: Frame; scenes: Scene[]; totals: Totals | null; queues: number[] | null; roads: Float32Array | null }
  | { type: "around"; around: Around }
  | { type: "mark"; totals: Totals }
  | { type: "person"; person: Person | null };
