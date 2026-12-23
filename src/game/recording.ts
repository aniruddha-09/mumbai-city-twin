import type { City } from "../sim/city";
import type { Frame } from "../sim/messages";

/** The evening that can be rewound, in seconds after midnight, with one picture of the whole city every minute. */
export const EVENING = { from: 19 * 3600, to: 23 * 3600, every: 60 };
/** One moment of the city, small enough to keep hundreds of them. */
export type Moment = { xz: Int16Array; angle: Int8Array; kind: Uint8Array; trains: Float32Array };
export type Tape = { moments: Moment[]; /** Home of every person, as an area. */ homes: Uint8Array };
const FINE = 64;

export function pack(f: Pick<Frame, "xz" | "angle" | "kind" | "trains">): Moment {
  const xz = new Int16Array(f.xz.length), angle = new Int8Array(f.angle.length); for (let i = 0; i < xz.length; i++) xz[i] = Math.round(f.xz[i] * FINE); for (let i = 0; i < angle.length; i++) angle[i] = Math.round((Math.atan2(Math.sin(f.angle[i]), Math.cos(f.angle[i])) / Math.PI) * 127);
  return { xz, angle, kind: f.kind.slice(), trains: f.trains.slice() };
}

/** One train going one way along its line, and when it was at each station. */
export type Run = { train: number; line: number; dir: number; /** The last stop of the line in this direction. */ toward: string; calls: { hub: string; at: number }[] };

/** What the whole city did this evening. */
export class Recording {
  readonly runs: Run[];
  constructor(private readonly city: City, private readonly trainLines: number[], private readonly tape: Tape, readonly from = EVENING.from, readonly every = EVENING.every) { this.runs = this.findRuns(); }
  get people() { return this.tape.homes.length; }
  home(person: number) { return this.tape.homes[person]; }
  index(time: number) { return Math.max(0, Math.min(this.tape.moments.length - 1, Math.round((time - this.from) / this.every))); }

  /** Fills a frame with one moment. */
  read(time: number, f: Frame) { const i = this.index(time), m = this.tape.moments[i]; for (let k = 0; k < m.xz.length; k++) f.xz[k] = m.xz[k] / FINE; for (let k = 0; k < m.angle.length; k++) f.angle[k] = (m.angle[k] / 127) * Math.PI; f.kind.set(m.kind); f.trains.set(m.trains); f.time = this.from + i * this.every; return f; }
  frame(): Frame { const n = this.people; return { time: 0, xz: new Float32Array(n * 2), angle: new Float32Array(n), kind: new Uint8Array(n), trains: new Float32Array(this.trainLines.length * 3) }; }

  /** Everyone who was outside within r of a point. */
  near(x: number, z: number, r: number, time: number) {
    const m = this.tape.moments[this.index(time)], out: number[] = [], X = x * FINE, Z = z * FINE, R = r * FINE;
    for (let i = 0; i < m.kind.length; i++) if (m.kind[i] & 15) { const dx = m.xz[i * 2] - X, dz = m.xz[i * 2 + 1] - Z; if (dx * dx + dz * dz < R * R) out.push(i); }
    return out;
  }

  private findRuns() {
    const runs: Run[] = [], { moments } = this.tape;
    for (let t = 0; t < this.trainLines.length; t++) {
      const line = this.trainLines[t], { stops } = this.city.lines[line]; let run: Run | null = null, last = -1;
      for (let i = 0; i < moments.length; i++) {
        const at = moments[i].trains[t * 3], dir = moments[i].trains[t * 3 + 1]; if (at < 0) { run = null; continue; }
        if (!run || run.dir !== dir) { run = { train: t, line, dir, toward: stops[dir ? 0 : stops.length - 1].hub, calls: [] }; runs.push(run); last = -1; }
        const prev = i ? moments[i - 1].trains[t * 3] : -1, was = prev >= 0 && moments[i - 1].trains[t * 3 + 1] === dir ? prev : at, lo = Math.min(was, at) - 0.01, hi = Math.max(was, at) + 0.01;
        const passed = stops.map((s, k) => ({ s, k })).filter(({ s, k }) => s.at >= lo && s.at <= hi && k !== last && !run!.calls.some((c) => c.hub === s.hub)); if (dir) passed.reverse();
        for (const { s, k } of passed) { const share = Math.abs(at - was) > 0.02 ? Math.abs(s.at - was) / Math.abs(at - was) : 1; run.calls.push({ hub: s.hub, at: this.from + (i - 1 + share) * this.every }); last = k; }
      }
    }
    return runs.filter((r) => r.calls.length > 1);
  }
  /** The trains that stop at a station between two times. */
  trainsAt(hub: string, from: number, to: number) { return this.runs.flatMap((run) => { const call = run.calls.findIndex((c) => c.hub === hub && c.at >= from && c.at < to); return call < 0 ? [] : [{ run, call, at: run.calls[call].at }]; }).sort((a, b) => a.at - b.at); }
}
