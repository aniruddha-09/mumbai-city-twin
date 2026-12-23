import { speed, type City } from "./city";

/**
 * The whole city as one graph for people without a car. Every road junction appears twice, once on foot
 * and once riding a bus or auto, so that changing between them has a cost. Every line has a platform
 * and two "on board" nodes per stop, one per direction.
 */
export const WALK = 0, RIDE = 1, GET_ON = 2, GET_OFF = 3, HUB = 4, ENTER = 5, EXIT = 6, BOARD = 7, RAIL = 8, ALIGHT = 9;

export type Graph = {
  nodes: number; edges: number;
  from: Int32Array; to: Int32Array; kind: Uint8Array; length: Float32Array; cost: Float32Array;
  /** For road edges: road * 2 + direction. For BOARD: queue id. For RAIL: queue id of the stop it leaves. ENTER, EXIT and ALIGHT: queue id >> 1. */
  ref: Int32Array;
  /** Edges that arrive at node n are incoming[inStart[n] … inStart[n + 1]]. */
  inStart: Int32Array; incoming: Int32Array;
  x: Float32Array; z: Float32Array;
  roadCount: number; hubBase: number; platformBase: number; boardBase: number;
  /** Line index and stop index of every platform, and the station it belongs to. */
  platformLine: Int32Array; platformStop: Int32Array; platformHub: Int32Array; lineBase: Int32Array;
  /** Drivers use their own small graph: road nodes joined by road edges (road * 2 + direction). */
  driveFrom: Int32Array; driveTo: Int32Array; driveCost: Float32Array; driveInStart: Int32Array; driveIncoming: Int32Array;
};

export const WALK_SPEED = speed(4.8);

function index(nodes: number, to: ArrayLike<number>) {
  const start = new Int32Array(nodes + 1), list = new Int32Array(to.length);
  for (let e = 0; e < to.length; e++) start[to[e] + 1]++;
  for (let n = 0; n < nodes; n++) start[n + 1] += start[n];
  const next = start.slice();
  for (let e = 0; e < to.length; e++) list[next[to[e]]++] = e;
  return { start, list };
}

export function buildGraph(city: City): Graph {
  const N = city.roadNodes.length / 2, S = city.stations.length;
  const platformLine: number[] = [], platformStop: number[] = [], platformHub: number[] = [], lineBase: number[] = [];
  const hubIndex = new Map(city.stations.map((s, i) => [s.name, i]));
  city.lines.forEach((line, l) => { lineBase.push(platformLine.length); line.stops.forEach((s, k) => { platformLine.push(l); platformStop.push(k); platformHub.push(hubIndex.get(s.hub)!); }); });
  const P = platformLine.length, hubBase = N * 2, platformBase = hubBase + S, boardBase = platformBase + P, nodes = boardBase + P * 2;

  const x = new Float32Array(nodes), z = new Float32Array(nodes);
  for (let i = 0; i < N; i++) { x[i] = x[N + i] = city.roadNodes[i * 2]; z[i] = z[N + i] = city.roadNodes[i * 2 + 1]; }
  city.stations.forEach((s, i) => { x[hubBase + i] = s.x; z[hubBase + i] = s.z; });
  for (let p = 0; p < P; p++) for (const n of [platformBase + p, boardBase + p * 2, boardBase + p * 2 + 1]) { x[n] = x[hubBase + platformHub[p]]; z[n] = z[hubBase + platformHub[p]]; }

  const from: number[] = [], to: number[] = [], kind: number[] = [], length: number[] = [], ref: number[] = [];
  const add = (a: number, b: number, k: number, l: number, r: number) => { from.push(a); to.push(b); kind.push(k); length.push(l); ref.push(r); };
  const gap = (a: number, b: number) => Math.max(0.05, Math.hypot(x[a] - x[b], z[a] - z[b]));

  const driveFrom: number[] = [], driveTo: number[] = [];
  city.roads.forEach(([a, b], r) => {
    const l = gap(a, b);
    add(a, b, WALK, l, r * 2); add(b, a, WALK, l, r * 2 + 1);
    add(N + a, N + b, RIDE, l, r * 2); add(N + b, N + a, RIDE, l, r * 2 + 1);
    driveFrom.push(a, b); driveTo.push(b, a);
  });
  for (let i = 0; i < N; i++) { add(i, N + i, GET_ON, 0, i); add(N + i, i, GET_OFF, 0, i); }
  for (let h = 0; h < S; h++) {
    const near = Array.from({ length: N }, (_, i) => i).map((i) => [gap(hubBase + h, i), i]).sort((p, q) => p[0] - q[0]).slice(0, 5).filter(([d], i) => i < 2 || d < 4);
    for (const [d, i] of near) { add(i, hubBase + h, HUB, d, h); add(hubBase + h, i, HUB, d, h); }
  }
  for (let p = 0; p < P; p++) {
    const hub = hubBase + platformHub[p], platform = platformBase + p;
    add(hub, platform, ENTER, 0, p); add(platform, hub, EXIT, 0, p);
    const last = p + 1 === P || platformLine[p + 1] !== platformLine[p], first = p === 0 || platformLine[p - 1] !== platformLine[p];
    for (const dir of [0, 1]) {
      const on = boardBase + p * 2 + dir;
      add(on, platform, ALIGHT, 0, p);
      if (dir ? first : last) continue;
      add(platform, on, BOARD, 0, p * 2 + dir);
      const q = dir ? p - 1 : p + 1, line = city.lines[platformLine[p]];
      add(on, boardBase + q * 2 + dir, RAIL, Math.abs(line.stops[platformStop[q]].at - line.stops[platformStop[p]].at), p * 2 + dir);
    }
  }
  const all = index(nodes, to), drive = index(N, driveTo);
  return {
    nodes, edges: from.length, from: Int32Array.from(from), to: Int32Array.from(to), kind: Uint8Array.from(kind), length: Float32Array.from(length), cost: new Float32Array(from.length), ref: Int32Array.from(ref),
    inStart: all.start, incoming: all.list, x, z, roadCount: N, hubBase, platformBase, boardBase,
    platformLine: Int32Array.from(platformLine), platformStop: Int32Array.from(platformStop), platformHub: Int32Array.from(platformHub), lineBase: Int32Array.from(lineBase),
    driveFrom: Int32Array.from(driveFrom), driveTo: Int32Array.from(driveTo), driveCost: new Float32Array(driveFrom.length), driveInStart: drive.start, driveIncoming: drive.list,
  };
}
