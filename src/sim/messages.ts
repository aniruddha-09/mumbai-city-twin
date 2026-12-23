import type { City } from "./city";
import type { Closures, Leg, Totals } from "./simulation";

export type Person = { id: number; from: string; to: string; left: number; state: number; stuck: boolean; waited: number; place: string; at: [number, number]; train: number; legs: Leg[]; before: number; done: boolean };
export type Frame = { time: number; xz: Float32Array; angle: Float32Array; kind: Uint8Array; trains: Float32Array };

export type ToWorker =
  | { type: "start"; city: City; at: number }
  | { type: "speed"; speed: number }
  | { type: "close"; closures: Closures }
  | { type: "jump"; to: number; closures: Closures }
  | { type: "follow"; id: number }
  | { type: "frame"; frame: Frame };
export type FromWorker =
  | { type: "progress"; done: number; time: number }
  | { type: "ready"; areas: string[]; people: number; trainLines: number[]; roomLocal: number }
  | { type: "frame"; frame: Frame; totals: Totals | null; queues: number[] | null; roads: Float32Array | null }
  | { type: "person"; person: Person | null };
