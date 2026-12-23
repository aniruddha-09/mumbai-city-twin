import { randomFrom, speed, Track, type City } from "./city";
import { ALIGHT, BOARD, buildGraph, ENTER, EXIT, GET_OFF, GET_ON, HUB, RAIL, RIDE, WALK, WALK_SPEED, type Graph } from "./graph";
import { HOUR, makePeople, type People } from "./people";
import { ShortestPaths } from "./shortest";

export const STEP = 4; // seconds of city time per step
export const PEOPLE = 30000;
export const START = 5 * HOUR;
export const IDLE = 0, WALKING = 1, RIDING = 2, DRIVING = 3, QUEUEING = 4, ON_TRAIN = 5, PAUSED = 6;
/** A closed road empties at a normal pace. In a flooded one people wade and vehicles crawl. */
const FLOODED = 1, CLOSED = 2, SQUEEZE = 3; // SQUEEZE: an accident leaves room to pass, slowly
const MOVING = 0, AT_STOP = 1, PARKED = 2;

/** After this many seconds without getting anywhere, a person counts as stuck. */
export const STUCK_AFTER = 12 * 60;
/** Minutes until help sets off, and minutes it needs once there. */
const HELP: Partial<Record<IncidentKind, [call: number, work: number]>> = { fight: [4, 9], accident: [5, 18], fire: [2, 35] };
const CREW_WORK = 9 * 60; // to restart a train or move a march along
const LASTS = { breakdown: 35 * 60, march: 2 }; // seconds for a breakdown, km/h for a march
const MARCH_LENGTH = 22;
const TRAIN_GAP = 4;           // trains keep 400 m apart
const DWELL = 28;
const CLIMB_DOWN = 10 * 60;    // after this long at a standstill people climb down and walk along the tracks
const ROOM = { local: 32, metro: 14 };
const ROAD_ROOM = 1.5;         // simulated cars per lane per 100 m before traffic stops
const CAR = 4, SEAT = 1;       // a bus passenger takes a quarter of the road that a driver does
const BUS_DISLIKE = 1.45;      // a minute in traffic feels longer than a minute on a train
const REFRESH_EVERY = 900;     // seconds between route updates on a quiet day

export type Flood = { id: number; x: number; z: number; r: number };
/** Things that happen on a street or a track and, mostly, end by themselves. */
export type IncidentKind = "fight" | "accident" | "fire" | "march" | "roadworks" | "breakdown";
export type Incident = { id: number; kind: IncidentKind; x: number; z: number; road: number; name?: string; /** Nobody comes to help until dispatch() is called. */ wait?: boolean };
export type Closures = { stations: number[]; lines: number[]; floods: Flood[]; roads: number[]; incidents: Incident[] };
export const isOpen = (c: Closures) => c.stations.length + c.lines.length + c.floods.length + c.roads.length + c.incidents.length === 0;
/** How an incident looks right now. help is the police van, ambulance or fire engine. minutes counts down to the next change. */
export type Scene = { id: number; kind: IncidentKind; phase: "called" | "coming" | "working" | "over"; x: number; z: number; angle: number; minutes: number; age: number; help: [number, number, number] | null; line: number };
export type Totals = { time: number; travelling: number; stuck: number; detours: number; trip: number; areas: number[] };
export type Point = { x: number; z: number };
/** Somewhere a crowd can go. */
export type Venue = Point & { name: string; crowd: number; /** People stand at least this far from the middle, around the building. */ clear?: number };
export type Crowd = Point & { name: string; coming: number; inside: number; leaving: number };
export type Plan = Record<"transit" | "drive", { minutes: number; legs: Leg[] } | null>;
export type Leg = { mode: "walk" | "ride" | "drive" | "train"; line: number; from: string; to: string; minutes: number; path: number[] };

type Live = Incident & { phase: Scene["phase"]; begun: number; until: number; path: number[]; leg: number; along: number; roads: number[]; train: number; hop: number };

const VENUES = 8;
const peak = (t: number, from: number, to: number) => { const h = (t / HOUR) % 24; return Math.max(0, Math.min(1, (h - from + 0.7) / 0.7, (to + 0.7 - h) / 0.7)); };
export const rush = (t: number) => Math.max(peak(t, 8, 11), peak(t, 17.3, 20.7));

export class Simulation {
  readonly graph: Graph; readonly people: People; readonly tracks: Track[];
  time = START;
  closures: Closures = { stations: [], lines: [], floods: [], roads: [], incidents: [] };

  // People
  readonly state: Uint8Array; readonly pos: Float32Array; readonly at: Int32Array; readonly goal: Int16Array;
  /** 1 for people who had to change their route on this trip. */
  readonly detour: Uint8Array;
  readonly since: Float64Array; readonly started: Float64Array;
  private readonly due: Float64Array; private readonly out: Uint8Array; private readonly link: Int32Array; private readonly pace: Float32Array;

  // Visitors: extra people after the first people.count, who only travel when a crowd is called together.
  private readonly inside: Int16Array; private readonly slot: Int16Array; private readonly venues: (Venue | null)[] = Array(VENUES).fill(null); private readonly visitorRandom = randomFrom(23);
  /** The node to reach for each destination: first the zones, then the places where a crowd goes. */
  readonly goalNode: Int32Array;

  /** 1 for people who were picked up at a station by an extra bus. */
  private readonly onBus: Uint8Array;
  /** Extra trains run on a line until this time. */
  readonly boost: Float64Array; private readonly spareFrom: number;

  // Platforms: one queue per platform and direction
  readonly queueCount: Int32Array; private readonly queueHead: Int32Array; private readonly queueTail: Int32Array;
  private readonly served: Float32Array; private readonly crowding: Float32Array; private readonly boardEdge: Int32Array; private readonly load: Float32Array;

  // Trains
  readonly trainLine: Int32Array; readonly trainDir: Uint8Array; readonly trainPos: Float32Array; readonly trainState: Uint8Array; readonly trainLoad: Int32Array;
  readonly trainMoved: Float64Array; private readonly trainHeld: Uint8Array; private live: Live[] = [];
  private readonly trainStop: Int32Array; private readonly trainUntil: Float64Array; private readonly trainHead: Int32Array; private readonly lastDepart: Float64Array;

  // Roads: road * 2 + direction
  readonly roadSpeed: Float32Array; readonly roadLoad: Int32Array; readonly roadShut: Uint8Array; private readonly roadRoom: Float32Array;
  readonly hopFlooded: Uint8Array; readonly hopBroken: Uint8Array; readonly stationShut: Uint8Array; readonly lineShut: Uint8Array;

  readonly areaOf: Int16Array; readonly areas: string[];
  /** next[zone][node] is the edge to take from a node towards a zone. */
  readonly next: Int32Array[] = []; private readonly nextDrive: Int32Array[] = [];
  private readonly paths: ShortestPaths; private readonly drivePaths: ShortestPaths;
  private cursor = 0; private urgent = 0; private news = 0; private steps = 0;
  private readonly random = randomFrom(5);
  private readonly trips: [number, number][] = [];

  constructor(readonly city: City, regulars = PEOPLE, visitors = 0, reserves = 0) {
    const g = (this.graph = buildGraph(city)), Q = g.platformLine.length * 2;
    const count = regulars + visitors, p = makePeople(city, regulars), more = <T extends Int16Array | Uint8Array | Float64Array>(a: T, fill: number) => { const b = new (a.constructor as new (n: number) => T)(count).fill(fill) as T; b.set(a); return b; };
    this.people = { count: regulars, home: more(p.home, 0), work: more(p.work, 0), drives: more(p.drives, 0), leave: more(p.leave, Infinity), back: more(p.back, Infinity) };
    this.inside = new Int16Array(count).fill(-1); this.slot = new Int16Array(count).fill(-1); this.goalNode = new Int32Array(city.zones.length + VENUES); city.zones.forEach((z, i) => { this.goalNode[i] = z[0]; });
    this.tracks = city.lines.map((l) => new Track(l.path));
    this.state = new Uint8Array(count); this.pos = new Float32Array(count); this.at = new Int32Array(count); this.goal = new Int16Array(count);
    this.since = new Float64Array(count); this.detour = new Uint8Array(count); this.started = new Float64Array(count); this.due = Float64Array.from(this.people.leave); this.out = new Uint8Array(count);
    this.link = new Int32Array(count).fill(-1); this.pace = Float32Array.from({ length: count }, (_, i) => 0.88 + (i < regulars ? this.random() : this.visitorRandom()) * 0.24);

    this.queueCount = new Int32Array(Q); this.queueHead = new Int32Array(Q).fill(-1); this.queueTail = new Int32Array(Q).fill(-1);
    this.served = new Float32Array(Q); this.crowding = new Float32Array(Q); this.load = new Float32Array(Q); this.boardEdge = new Int32Array(Q).fill(-1);
    for (let e = 0; e < g.edges; e++) if (g.kind[e] === BOARD) this.boardEdge[g.ref[e]] = e;
    for (let q = 0; q < Q; q++) this.served[q] = this.room(g.platformLine[q >> 1]) * 0.4;

    const fleet: number[][] = [];
    city.lines.forEach((line, l) => {
      const round = (2 * this.tracks[l].length) / speed(line.kmh) + line.stops.length * 2 * DWELL;
      const n = Math.ceil(round / (line.headway[0] * 60)) + 3;
      for (let i = 0; i < n; i++) fleet.push([l, i % 2]);
    });
    // Spare trains on the suburban lines, which only run when extra trains are asked for.
    const regularTrains = fleet.length; city.lines.forEach((line, l) => { if (line.kind === "local") for (let i = 0; i < reserves; i++) fleet.push([l, i % 2]); });
    const T = fleet.length; this.spareFrom = regularTrains; this.boost = new Float64Array(city.lines.length); this.onBus = new Uint8Array(count);
    this.trainLine = Int32Array.from(fleet, (f) => f[0]); this.trainDir = Uint8Array.from(fleet, (f) => f[1]);
    this.trainPos = Float32Array.from(fleet, ([l, d]) => (d ? city.lines[l].stops.at(-1)!.at : city.lines[l].stops[0].at));
    this.trainStop = Int32Array.from(fleet, ([l, d]) => (d ? city.lines[l].stops.length - 1 : 0));
    this.trainState = new Uint8Array(T).fill(PARKED); this.trainLoad = new Int32Array(T); this.trainUntil = new Float64Array(T); this.trainHead = new Int32Array(T).fill(-1);
    this.trainMoved = new Float64Array(T).fill(START); this.lastDepart = new Float64Array(city.lines.length * 2).fill(-1e9);

    const R = city.roads.length;
    this.roadSpeed = new Float32Array(R * 2); this.roadLoad = new Int32Array(R * 2); this.roadShut = new Uint8Array(R); this.roadRoom = new Float32Array(R);
    city.roads.forEach((r, i) => { const l = g.length[i * 4]; this.roadRoom[i] = Math.max(5, l * r[3] * ROAD_ROOM) * CAR; this.roadSpeed[i * 2] = this.roadSpeed[i * 2 + 1] = speed(r[2]); });
    this.hopFlooded = new Uint8Array(Q); this.hopBroken = new Uint8Array(Q); this.trainHeld = new Uint8Array(T); this.stationShut = new Uint8Array(city.stations.length); this.lineShut = new Uint8Array(city.lines.length);

    // Areas are the 24 wards plus the three places outside the city that people come from.
    const outside = city.zones.filter((z) => z[1] < 0);
    this.areas = [...city.wards.map((w) => w.name), ...outside.map((z) => z[4]!)];
    const area = (x: number, z: number) => {
      let best = Infinity, found = 0;
      outside.forEach((o, i) => { const d = Math.hypot(g.x[o[0]] - x, g.z[o[0]] - z); if (d < best) { best = d; found = city.wards.length + i; } });
      return found;
    };
    this.areaOf = new Int16Array(g.nodes);
    for (let i = 0; i < g.roadCount; i++) this.areaOf[i] = this.areaOf[g.roadCount + i] = city.roadWard[i] >= 0 ? city.roadWard[i] : area(g.x[i], g.z[i]);
    for (let n = g.hubBase; n < g.nodes; n++) { let best = Infinity; for (let i = 0; i < g.roadCount; i++) { const d = (g.x[i] - g.x[n]) ** 2 + (g.z[i] - g.z[n]) ** 2; if (d < best) { best = d; this.areaOf[n] = this.areaOf[i]; } } }

    this.paths = new ShortestPaths(g.nodes); this.drivePaths = new ShortestPaths(g.roadCount);
    this.price();
    for (let z = 0; z < city.zones.length; z++) { this.next.push(new Int32Array(g.nodes)); this.nextDrive.push(new Int32Array(g.roadCount)); this.route(z); }
  }

  room(line: number) { return ROOM[this.city.lines[line].kind]; }

  // ---- What people think each step of a trip costs, in seconds ------------------------------------

  private price() {
    const g = this.graph, { cost, kind, length, ref } = g;
    // Smoothed, so that one full platform does not send everyone the other way at once.
    for (let q = 0; q < this.crowding.length; q++) this.crowding[q] += (this.queueCount[q] - this.crowding[q]) * 0.2;
    for (let e = 0; e < g.edges; e++) {
      const r = ref[e];
      switch (kind[e]) {
        case WALK: cost[e] = (length[e] / WALK_SPEED) * (this.blocked(r >> 1) ? 5 : 1.5); break;
        case RIDE: cost[e] = this.blocked(r >> 1) ? Infinity : (length[e] / (this.roadSpeed[r] * 0.8)) * BUS_DISLIKE; break;
        case GET_ON: cost[e] = 330; break;
        case GET_OFF: cost[e] = 15; break;
        case HUB: cost[e] = (length[e] / WALK_SPEED) * 1.3; break;
        case ENTER: cost[e] = this.stationShut[g.platformHub[r]] ? Infinity : 70; break;
        case EXIT: cost[e] = 40; break;
        case ALIGHT: cost[e] = this.stationShut[g.platformHub[r]] ? Infinity : 5; break;
        case BOARD: {
          const l = g.platformLine[r >> 1];
          cost[e] = this.stationShut[g.platformHub[r >> 1]] || this.lineShut[l] ? Infinity : this.headway(l) * (0.5 + Math.min(12, this.crowding[r] / Math.max(2, this.served[r])));
          break;
        }
        case RAIL: {
          const l = g.platformLine[r >> 1];
          cost[e] = this.lineShut[l] ? Infinity : ((length[e] / speed(this.city.lines[l].kmh)) * (this.hopFlooded[r] ? 5 : 1) + DWELL) * (1 + 0.4 * this.load[r]) + (this.hopBroken[r] ? 1500 : 0);
        }
      }
    }
    for (let e = 0; e < g.driveCost.length; e++) g.driveCost[e] = (g.length[(e >> 1) * 4] / this.roadSpeed[e]) * (this.blocked(e >> 1) ? 25 : 1);
  }

  private blocked(road: number) { return this.roadShut[road] === FLOODED || this.roadShut[road] === CLOSED; }

  private route(z: number) {
    const g = this.graph, goal = this.goalNode[z];
    this.paths.run(goal, g.from, g.cost, g.inStart, g.incoming, this.next[z]);
    this.drivePaths.run(goal, g.driveFrom, g.driveCost, g.driveInStart, g.driveIncoming, this.nextDrive[z]);
  }

  private routeVenues() { this.venues.forEach((v, s) => { if (v) this.route(this.city.zones.length + s); }); }

  headway(line: number) { const [busy, quiet] = this.city.lines[line].headway; return (quiet + (busy - quiet) * rush(this.time)) * (this.boost[line] > this.time ? 30 : 60); }

  // ---- Closing and opening ----------------------------------------------------------------------------

  close(c: Closures) {
    if (isOpen(this.closures)) this.detour.fill(0);
    this.closures = c;
    for (const l of this.live) if (l.train >= 0 && !c.incidents.some((i) => i.id === l.id)) this.trainHeld[l.train] = 0;
    this.live = c.incidents.map((i) => this.live.find((l) => l.id === i.id) ?? this.begin(i));
    this.apply();
  }

  /** Works out from everything that is going on which roads, tracks and stations can be used. */
  private apply() {
    const g = this.graph, { city } = this, c = this.closures;
    this.stationShut.fill(0); this.lineShut.fill(0); this.roadShut.fill(0); this.hopFlooded.fill(0); this.hopBroken.fill(0);
    for (const s of c.stations) this.stationShut[s] = 1;
    for (const l of c.lines) this.lineShut[l] = 1;
    for (const r of c.roads) this.roadShut[r] = CLOSED;
    for (const l of this.live) if (l.phase !== "over") { for (const r of l.roads) this.roadShut[r] = l.kind === "accident" ? SQUEEZE : CLOSED; if (l.hop >= 0) this.hopBroken[l.hop] = 1; }
    for (const f of c.floods) {
      city.roads.forEach(([a, b], r) => { if (nearSegment(f.x, f.z, g.x[a], g.z[a], g.x[b], g.z[b]) < f.r) this.roadShut[r] = FLOODED; });
      // Water on the tracks slows local trains. The metro runs above or below it.
      const p = [0, 0, 0];
      for (let q = 0; q < this.hopFlooded.length; q++) {
        const e = this.boardEdge[q], l = g.platformLine[q >> 1]; if (e < 0 || city.lines[l].kind === "metro") continue;
        const k = g.platformStop[q >> 1], a = city.lines[l].stops[k].at, b = city.lines[l].stops[q & 1 ? k - 1 : k + 1].at;
        for (let i = 0; i <= 12; i++) { this.tracks[l].point(a + ((b - a) * i) / 12, p); if (Math.hypot(p[0] - f.x, p[1] - f.z) < f.r) { this.hopFlooded[q] = 1; break; } }
      }
    }
    this.countDetours();
    // Vehicles that had only just entered a shut road turn round.
    for (let i = 0; i < this.state.length; i++) {
      if (this.state[i] !== DRIVING && this.state[i] !== RIDING) continue;
      const e = this.at[i], r = this.state[i] === DRIVING ? e : g.ref[e]; if (!this.blocked(r >> 1)) continue;
      const l = g.length[(r >> 1) * 4]; if (this.pos[i] > l * 0.5) continue;
      const size = this.state[i] === DRIVING ? this.size(i) : SEAT;
      this.roadLoad[r] -= size; this.roadLoad[r ^ 1] += size; this.pos[i] = l - this.pos[i]; this.at[i] = e ^ 1;
    }
    this.news++; this.urgent = city.zones.length; this.price(); this.routeVenues();
  }

  // ---- Incidents ------------------------------------------------------------------------------------------

  private begin(i: Incident): Live {
    const g = this.graph, l: Live = { ...i, phase: "called", begun: this.time, until: Infinity, path: [], leg: 0, along: 0, roads: i.road >= 0 ? [i.road] : [], train: -1, hop: -1 };
    if (i.kind === "breakdown") {
      let best = Infinity; const p = [0, 0, 0];
      this.trainLine.forEach((line, t) => { if (this.trainState[t] === PARKED || this.trainHeld[t]) return; this.tracks[line].point(this.trainPos[t], p); const d = Math.hypot(p[0] - i.x, p[1] - i.z); if (d < best) { best = d; l.train = t; l.x = p[0]; l.z = p[1]; } });
      if (l.train < 0) { l.phase = "over"; return l; }
      const t = l.train, d = this.trainDir[t], way = d ? -1 : 1, q = (g.lineBase[this.trainLine[t]] + this.trainStop[t] - (this.trainState[t] === MOVING ? way : 0)) * 2 + d;
      this.trainHeld[t] = 1; l.hop = this.boardEdge[q] >= 0 ? q : -1; l.phase = "working"; l.until = this.time + LASTS.breakdown * (i.wait ? 2 : 1);
    } else if (i.kind === "march") {
      // A march keeps going as straight as the streets allow.
      let longest = 0;
      for (const start of [i.road * 2, i.road * 2 + 1]) {
        let e = start, length = 0; const seen = new Set<number>(), path: number[] = [];
        while (length < MARCH_LENGTH && !seen.has(e >> 1)) {
          path.push(e); seen.add(e >> 1); length += this.roadLength(e >> 1);
          const at = g.driveTo[e], from = g.driveFrom[e], dx = g.x[at] - g.x[from], dz = g.z[at] - g.z[from]; let straight = -0.2, next = -1;
          for (let k = g.driveInStart[at]; k < g.driveInStart[at + 1]; k++) { const o = g.driveIncoming[k] ^ 1, n = g.driveTo[o], ex = g.x[n] - g.x[at], ez = g.z[n] - g.z[at], c = (dx * ex + dz * ez) / (Math.hypot(dx, dz) * Math.hypot(ex, ez) || 1); if (!seen.has(o >> 1) && c > straight) { straight = c; next = o; } }
          if (next < 0) break; e = next;
        }
        if (length > longest) { longest = length; l.path = path; }
      }
      l.phase = "working"; l.roads = l.path.slice(0, 2).map((x) => x >> 1);
      const from = g.driveFrom[l.path[0]]; l.along = Math.min(this.roadLength(i.road), Math.hypot(g.x[from] - i.x, g.z[from] - i.z));
    } else if (HELP[i.kind]) l.until = i.wait ? Infinity : this.time + HELP[i.kind]![0] * 60;
    else l.phase = "working";
    return l;
  }
  private roadLength(road: number) { return this.graph.length[road * 4]; }

  /** Help sets off from about a kilometre or more away and has to get through the same traffic as everyone else. */
  private sendHelp(l: Live) {
    const g = this.graph, [a, b] = this.city.roads[l.road], next = new Int32Array(g.roadCount); let base = -1, best = Infinity;
    for (const z of this.city.zones) { const d = Math.hypot(g.x[z[0]] - l.x, g.z[z[0]] - l.z); if (d > 12 && d < best) { best = d; base = z[0]; } }
    const cost = this.drivePaths.run(a, g.driveFrom, g.driveCost, g.driveInStart, g.driveIncoming, next)[base], other = new Int32Array(g.roadCount);
    const way = this.drivePaths.run(b, g.driveFrom, g.driveCost, g.driveInStart, g.driveIncoming, other)[base] < cost ? other : next, goal = way === other ? b : a;
    l.path = []; for (let n = base; n !== goal && way[n] >= 0; n = g.driveTo[way[n]]) l.path.push(way[n]);
    l.phase = "coming"; l.leg = 0; l.along = 0;
  }
  private helpSpeed(e: number) { return Math.max(speed(9), this.roadSpeed[e] * 1.35); }

  private moveIncidents() {
    let changed = false;
    for (const l of this.live) {
      if (l.phase === "over") continue;
      if (l.phase === "called" && this.time >= l.until) this.sendHelp(l);
      if (l.phase === "coming") {
        while (l.leg < l.path.length) { const e = l.path[l.leg]; l.along += this.helpSpeed(e) * STEP; if (l.along < this.roadLength(e >> 1)) break; l.along = 0; l.leg++; }
        if (l.leg >= l.path.length) { l.phase = "working"; l.until = this.time + HELP[l.kind]![1] * 60; }
      } else if (l.kind === "march") {
        if (this.time >= l.until) { l.phase = "over"; changed = true; continue; }
        l.along += speed(LASTS.march) * STEP;
        if (l.along >= this.roadLength(l.path[l.leg] >> 1)) { l.along = 0; l.leg++; l.roads = l.path.slice(l.leg, l.leg + 2).map((x) => x >> 1); changed = true; if (l.leg >= l.path.length) { l.phase = "over"; l.leg = l.path.length - 1; } }
      } else if (l.phase === "working" && this.time >= l.until) { l.phase = "over"; if (l.train >= 0) this.trainHeld[l.train] = 0; changed = true; }
    }
    if (changed) this.apply();
  }

  scenes(): Scene[] {
    const g = this.graph, on = (e: number, along: number): [number, number, number] => { const a = g.driveFrom[e], b = g.driveTo[e], t = Math.min(1, along / this.roadLength(e >> 1)); return [g.x[a] + (g.x[b] - g.x[a]) * t, g.z[a] + (g.z[b] - g.z[a]) * t, Math.atan2(g.z[b] - g.z[a], g.x[b] - g.x[a])]; };
    return this.live.map((l) => {
      let { x, z } = l, angle = 0, left = l.until - this.time, help: Scene["help"] = null, line = -1;
      if (l.road >= 0) angle = on(l.road * 2, 0)[2];
      if (l.kind === "march") { [x, z, angle] = on(l.path[l.leg], l.along); left = 0; for (let k = l.leg; k < l.path.length; k++) left += this.roadLength(l.path[k] >> 1); left = (left - l.along) / speed(LASTS.march); }
      if (l.phase === "coming") { help = on(l.path[l.leg], l.along); left = 0; for (let k = l.leg; k < l.path.length; k++) left += (this.roadLength(l.path[k] >> 1) - (k === l.leg ? l.along : 0)) / this.helpSpeed(l.path[k]); }
      if (l.phase === "working" && HELP[l.kind]) help = [x + Math.cos(angle) * 0.75, z + Math.sin(angle) * 0.75, angle];
      if (l.train >= 0) line = this.trainLine[l.train];
      return { id: l.id, kind: l.kind, phase: l.phase, x, z, angle, minutes: Number.isFinite(left) ? Math.max(0, left / 60) : -1, age: (this.time - l.begun) / 60, help, line };
    });
  }

  /** Marks everyone on the move whose planned route uses something that is now shut. */
  private countDetours() {
    const g = this.graph;
    for (let i = 0; i < this.state.length; i++) {
      if (this.state[i] === IDLE || this.detour[i]) continue;
      const z = this.goal[i], goal = this.goalNode[z], driving = this.state[i] === DRIVING, next = driving ? this.nextDrive[z] : this.next[z];
      for (let n = this.nodeOf(i), hops = 0; n !== goal && hops < 3000; hops++) {
        const e = next[n]; if (e < 0) break;
        if (driving ? this.blocked(e >> 1) : this.isShut(e)) { this.detour[i] = 1; break; }
        n = driving ? g.driveTo[e] : g.to[e];
      }
    }
  }
  private isShut(e: number) {
    const g = this.graph, r = g.ref[e];
    switch (g.kind[e]) {
      case WALK: case RIDE: return this.blocked(r >> 1);
      case ENTER: case ALIGHT: return this.stationShut[g.platformHub[r]] === 1;
      case BOARD: return this.lineShut[g.platformLine[r >> 1]] === 1;
      case RAIL: return this.lineShut[g.platformLine[r >> 1]] === 1 || this.hopBroken[r] === 1;
      default: return false;
    }
  }

  // ---- One step ------------------------------------------------------------------------------------------

  step() {
    this.time += STEP; this.steps++;
    if (this.steps % 5 === 0) this.updateRoads();
    // Routes are refreshed a few destinations at a time. After a closure the news spreads in about three minutes.
    if (this.steps % 12 === 0) this.price();
    const Z = this.city.zones.length;
    let n = this.urgent > 0 ? 4 : Math.floor((this.steps * Z * STEP) / REFRESH_EVERY) - Math.floor(((this.steps - 1) * Z * STEP) / REFRESH_EVERY);
    while (n-- > 0) { this.route(this.cursor); this.cursor = (this.cursor + 1) % Z; if (this.urgent > 0) this.urgent--; }
    if (this.steps % 60 === 0) this.routeVenues();
    if (this.live.length) this.moveIncidents();
    this.movePeople();
    this.moveTrains();
    if (this.steps % 20 === 0) this.rethinkQueues();
  }

  private updateRoads() {
    const roads = this.city.roads, other = 0.06 + 0.3 * rush(this.time) + (this.time % (24 * HOUR) > 11 * HOUR && this.time % (24 * HOUR) < 17.5 * HOUR ? 0.14 : 0);
    for (let r = 0; r < roads.length; r++) for (let d = 0; d < 2; d++) {
      const k = r * 2 + d, full = Math.min(1, other + this.roadLoad[k] / this.roadRoom[r]);
      const target = speed(roads[r][2]) * (this.roadShut[r] === FLOODED ? 0.05 : this.roadShut[r] === CLOSED ? 0.6 : this.roadShut[r] === SQUEEZE ? 0.13 : Math.max(0.07, 1 - full * full));
      this.roadSpeed[k] += (target - this.roadSpeed[k]) * 0.35;
    }
  }

  private movePeople() {
    const { state, pos, at, due, pace, time, graph: g } = this;
    for (let i = 0; i < state.length; i++) {
      switch (state[i]) {
        case IDLE: if (time >= due[i]) this.setOff(i); break;
        case WALKING: {
          const e = at[i];
          pos[i] += WALK_SPEED * pace[i] * STEP * (g.kind[e] === WALK && this.roadShut[g.ref[e] >> 1] === FLOODED ? 0.35 : 1);
          if (pos[i] >= g.length[e]) this.advance(i, g.to[e]);
          break;
        }
        case RIDING: {
          const e = at[i], r = g.ref[e];
          pos[i] += this.roadSpeed[r] * 0.8 * pace[i] * STEP;
          if (pos[i] >= g.length[e]) { this.roadLoad[r] -= SEAT; this.advance(i, g.to[e]); }
          break;
        }
        case DRIVING: {
          const e = at[i];
          pos[i] += this.roadSpeed[e] * pace[i] * STEP;
          if (pos[i] >= g.length[(e >> 1) * 4]) { this.roadLoad[e] -= this.size(i); this.drive(i, g.driveTo[e]); }
          break;
        }
        case PAUSED: if (time >= due[i]) this.advance(i, at[i]); break;
      }
    }
  }

  private setOff(i: number) {
    if (i >= this.people.count) {
      const back = this.out[i] === 1, venue = this.city.zones.length + this.slot[i], from = back ? this.goalNode[venue] : this.city.zones[this.people.home[i]][0];
      this.goal[i] = back ? this.people.home[i] : venue; this.started[i] = this.since[i] = this.time; this.inside[i] = -1; this.due[i] = Infinity;
      if (this.people.drives[i]) this.drive(i, from); else this.advance(i, from);
      return;
    }
    const p = this.people, home = this.out[i] === 0;
    this.goal[i] = home ? p.work[i] : p.home[i]; this.started[i] = this.time; this.since[i] = this.time;
    const from = this.city.zones[home ? p.home[i] : p.work[i]][0];
    if (p.drives[i]) this.drive(i, from); else this.advance(i, from);
  }

  private arrive(i: number) {
    this.onBus[i] = 0;
    if (i >= this.people.count) { this.state[i] = IDLE; this.detour[i] = 0; this.due[i] = Infinity; this.inside[i] = this.out[i] ? -1 : this.slot[i]; return; }
    const p = this.people, day = Math.floor(this.time / (24 * HOUR)) * 24 * HOUR;
    this.trips.push([this.time, this.time - this.started[i]]);
    this.state[i] = IDLE; this.detour[i] = 0;
    if (this.out[i] === 0) { this.out[i] = 1; this.due[i] = Math.max(this.time + HOUR, (p.leave[i] > this.time ? 0 : day) + p.back[i]); }
    else { this.out[i] = 0; const morning = day + p.leave[i]; this.due[i] = morning > this.time ? morning : morning + 24 * HOUR; }
  }

  /** Room that someone takes up on the road. */
  private size(i: number) { return this.onBus[i] ? SEAT : CAR; }

  /** Extra buses pick up the people who have waited longest at a station and drive them all the way. Returns how many got on. */
  sendBuses(station: number, seats: number) {
    const g = this.graph, waiting: number[] = [], node = this.nearestNode(this.city.stations[station].x, this.city.stations[station].z);
    for (let q = 0; q < this.queueCount.length; q++) if (g.platformHub[q >> 1] === station) for (let i = this.queueHead[q]; i >= 0; i = this.link[i]) waiting.push(i);
    const lucky = new Set(waiting.sort((a, b) => this.since[a] - this.since[b]).slice(0, seats));
    for (let q = 0; q < this.queueCount.length; q++) {
      if (g.platformHub[q >> 1] !== station) continue; let i = this.queueHead[q]; this.queueHead[q] = this.queueTail[q] = -1; this.queueCount[q] = 0;
      while (i >= 0) { const after = this.link[i]; this.link[i] = -1; if (!lucky.has(i)) { if (this.queueTail[q] < 0) this.queueHead[q] = i; else this.link[this.queueTail[q]] = i; this.queueTail[q] = i; this.queueCount[q]++; } i = after; }
    }
    for (const i of lucky) { this.onBus[i] = 1; this.drive(i, node); }
    return lucky.size;
  }

  /** Sends a crew to something that is waiting for one. */
  dispatch(id: number) {
    const l = this.live.find((x) => x.id === id); if (!l || l.phase === "over") return false;
    if (HELP[l.kind]) { if (l.phase !== "called") return false; this.sendHelp(l); } else l.until = Math.min(l.until, this.time + CREW_WORK);
    return true;
  }

  private drive(i: number, node: number) {
    const z = this.goal[i];
    if (node === this.goalNode[z]) return this.arrive(i);
    const e = this.nextDrive[z][node];
    this.state[i] = DRIVING; this.at[i] = e; this.pos[i] = 0; this.roadLoad[e] += this.size(i); this.since[i] = this.time;
  }

  private pause(i: number, node: number, seconds: number) { this.state[i] = PAUSED; this.at[i] = node; this.due[i] = this.time + seconds; this.since[i] = this.time; }

  /** Someone without a car stands at a node: work out what they do next. */
  private advance(i: number, node: number) {
    const g = this.graph, z = this.goal[i];
    if (node === this.goalNode[z]) return this.arrive(i);
    const e = this.next[z][node];
    if (e < 0) return this.pause(i, node, 60);
    switch (g.kind[e]) {
      case WALK: case HUB: this.state[i] = WALKING; this.at[i] = e; this.pos[i] = 0; this.since[i] = this.time; break;
      case RIDE: this.state[i] = RIDING; this.at[i] = e; this.pos[i] = 0; this.roadLoad[g.ref[e]] += SEAT; this.since[i] = this.time; break;
      case GET_ON: this.pause(i, g.to[e], 40 + this.random() * 400); break;
      case GET_OFF: this.advance(i, g.to[e]); break;
      case ENTER: this.pause(i, g.to[e], 60); break;
      case EXIT: this.pause(i, g.to[e], 35); break;
      case BOARD: {
        const q = g.ref[e];
        this.state[i] = QUEUEING; this.at[i] = q; this.since[i] = this.time; this.link[i] = -1;
        if (this.queueTail[q] < 0) this.queueHead[q] = i; else this.link[this.queueTail[q]] = i;
        this.queueTail[q] = i; this.queueCount[q]++;
        break;
      }
      default: this.advance(i, g.to[e]);
    }
  }

  /** People on a platform look again when something has shut, and now and then when the wait drags on. */
  private rethinkQueues() {
    const g = this.graph, fresh = this.news > 0 && this.urgent === 0;
    for (let q = 0; q < this.queueCount.length; q++) {
      let i = this.queueHead[q]; if (i < 0) continue;
      const shut = this.stationShut[g.platformHub[q >> 1]] || this.lineShut[g.platformLine[q >> 1]], since: [number, number][] = [];
      this.queueHead[q] = this.queueTail[q] = -1; this.queueCount[q] = 0;
      const node = g.platformBase + (q >> 1);
      while (i >= 0) {
        const after = this.link[i], best = this.next[this.goal[i]][node];
        const look = shut || fresh || (this.time - this.since[i] > 600 && this.random() < 0.08);
        if (look && best !== this.boardEdge[q]) since.push([i, node]);
        else { this.link[i] = -1; if (this.queueTail[q] < 0) this.queueHead[q] = i; else this.link[this.queueTail[q]] = i; this.queueTail[q] = i; this.queueCount[q]++; }
        i = after;
      }
      for (const [who, n] of since) this.advance(who, n);
    }
    if (fresh) this.news = 0;
  }

  // ---- Trains ---------------------------------------------------------------------------------------------

  private moveTrains() {
    const T = this.trainLine.length, night = this.time % (24 * HOUR) > 0.7 * HOUR && this.time % (24 * HOUR) < 4.1 * HOUR;
    for (let t = 0; t < T; t++) {
      if (this.trainHeld[t]) { if (this.trainState[t] === AT_STOP) { if (this.trainLoad[t]) this.exchange(t); } else if (this.trainLoad[t] && this.time - this.trainMoved[t] > CLIMB_DOWN) this.climbDown(t); continue; }
      const l = this.trainLine[t], d = this.trainDir[t], stops = this.city.lines[l].stops, way = d ? -1 : 1;
      if (this.trainState[t] === PARKED) {
        if ((t >= this.spareFrom && this.boost[l] <= this.time) || night || this.lineShut[l] || this.time - this.lastDepart[l * 2 + d] < this.headway(l)) continue;
        this.lastDepart[l * 2 + d] = this.time; this.trainState[t] = AT_STOP; this.trainUntil[t] = this.time + DWELL; this.trainMoved[t] = this.time;
        this.exchange(t); continue;
      }
      if (this.trainState[t] === AT_STOP) {
        if (this.lineShut[l]) { if (this.trainLoad[t]) this.exchange(t); continue; }
        if (this.time < this.trainUntil[t]) continue;
        const k = this.trainStop[t] + way;
        if (k < 0 || k >= stops.length) { this.trainDir[t] = d ^ 1; this.trainState[t] = PARKED; continue; }
        this.trainStop[t] = k; this.trainState[t] = MOVING;
      }
      const k = this.trainStop[t], goal = stops[k].at, q = (this.graph.lineBase[l] + k - way) * 2 + d;
      let step = speed(this.city.lines[l].kmh) * STEP * (this.hopFlooded[q] ? 0.2 : 1);
      for (let o = 0; o < T; o++) {
        if (o === t || this.trainLine[o] !== l || this.trainDir[o] !== d || this.trainState[o] === PARKED) continue;
        const ahead = (this.trainPos[o] - this.trainPos[t]) * way;
        if (ahead > 0 || (ahead === 0 && o < t)) step = Math.min(step, Math.max(0, ahead - TRAIN_GAP));
      }
      if (step > 0) this.trainMoved[t] = this.time;
      else if (this.trainLoad[t] && this.time - this.trainMoved[t] > CLIMB_DOWN) this.climbDown(t);
      const left = (goal - this.trainPos[t]) * way;
      if (left > step) { this.trainPos[t] += step * way; continue; }
      this.trainPos[t] = goal; this.trainState[t] = AT_STOP;
      const shut = this.stationShut[this.graph.platformHub[this.graph.lineBase[l] + k]], end = k === 0 || k === stops.length - 1;
      this.trainUntil[t] = this.time + (shut && !end ? 0 : DWELL);
      if (!shut || end) this.exchange(t);
    }
  }

  /** Doors open: people whose route says so get off, then the queue gets on until the train is full. */
  private exchange(t: number) {
    const g = this.graph, l = this.trainLine[t], d = this.trainDir[t], k = this.trainStop[t], p = g.lineBase[l] + k, q = p * 2 + d, on = g.boardBase + q;
    const last = this.boardEdge[q] < 0, off: number[] = [];
    let i = this.trainHead[t], keep = -1;
    while (i >= 0) {
      const after = this.link[i], e = this.next[this.goal[i]][on];
      if (last || e < 0 || g.kind[e] === ALIGHT) { off.push(i); this.trainLoad[t]--; } else { this.link[i] = keep; keep = i; }
      i = after;
    }
    this.trainHead[t] = keep;
    for (const who of off) this.advance(who, g.platformBase + p);
    if (last || this.lineShut[l] || this.stationShut[g.platformHub[p]]) return;
    if (this.trainHeld[t]) return;
    const room = this.room(l); let boarded = 0;
    while (this.queueHead[q] >= 0 && this.trainLoad[t] < room) {
      const who = this.queueHead[q]; this.queueHead[q] = this.link[who]; if (this.queueHead[q] < 0) this.queueTail[q] = -1;
      this.queueCount[q]--; this.link[who] = this.trainHead[t]; this.trainHead[t] = who; this.trainLoad[t]++; boarded++;
      this.state[who] = ON_TRAIN; this.at[who] = t; this.since[who] = this.time;
    }
    if (boarded || this.queueCount[q]) this.served[q] += ((this.queueCount[q] ? Math.max(1, boarded) : Math.max(boarded, room - this.trainLoad[t])) - this.served[q]) * 0.3;
    this.load[q] += (this.trainLoad[t] / room - this.load[q]) * 0.3;
  }

  /** A train that cannot move empties, and everyone walks to the nearest station on the tracks. */
  private climbDown(t: number) {
    const g = this.graph, l = this.trainLine[t], stops = this.city.lines[l].stops;
    let k = 0; stops.forEach((s, j) => { if (Math.abs(s.at - this.trainPos[t]) < Math.abs(stops[k].at - this.trainPos[t])) k = j; });
    const walk = Math.abs(stops[k].at - this.trainPos[t]) / (WALK_SPEED * 0.7);
    for (let i = this.trainHead[t]; i >= 0; ) { const after = this.link[i]; this.pause(i, g.hubBase + g.platformHub[g.lineBase[l] + k], walk); i = after; }
    this.trainHead[t] = -1; this.trainLoad[t] = 0;
  }

  // ---- Looking at the city ----------------------------------------------------------------------------------

  isStuck(i: number) {
    const s = this.state[i];
    if (s === QUEUEING) return this.time - this.since[i] > STUCK_AFTER;
    if (s === DRIVING) return this.roadSpeed[this.at[i]] < speed(5);
    if (s === RIDING) return this.roadSpeed[this.graph.ref[this.at[i]]] < speed(5);
    if (s === ON_TRAIN) return this.time - this.trainMoved[this.at[i]] > 300;
    return false;
  }

  /** The graph node nearest to where the person is. */
  nodeOf(i: number) {
    const g = this.graph;
    switch (this.state[i]) {
      case WALKING: case RIDING: return g.to[this.at[i]];
      case DRIVING: return g.driveTo[this.at[i]];
      case QUEUEING: return g.platformBase + (this.at[i] >> 1);
      case ON_TRAIN: { const t = this.at[i]; return g.boardBase + (g.lineBase[this.trainLine[t]] + this.trainStop[t]) * 2 + this.trainDir[t]; }
      case PAUSED: return this.at[i];
      case IDLE: if (this.inside[i] >= 0) return this.goalNode[this.city.zones.length + this.inside[i]]; // falls through
      default: return this.city.zones[this.out[i] ? this.people.work[i] : this.people.home[i]][0];
    }
  }

  /** Everything the map needs to draw one moment. Kinds match the state numbers, plus 16 for people who are stuck and 32 for people who changed route. */
  snapshot(xz: Float32Array, angle: Float32Array, kind: Uint8Array, trains: Float32Array) {
    const g = this.graph, { state, at, pos } = this, seen = new Int32Array(this.queueCount.length);
    for (let q = 0; q < this.queueCount.length; q++) for (let i = this.queueHead[q]; i >= 0; i = this.link[i]) {
      // A queue is drawn as a crowd that grows outwards from the platform.
      const rank = seen[q]++, a = rank * 2.39996 + q, r = 0.22 + 0.075 * Math.sqrt(rank), h = g.hubBase + g.platformHub[q >> 1];
      xz[i * 2] = g.x[h] + Math.cos(a) * r + (q % 3) * 0.12 - 0.12; xz[i * 2 + 1] = g.z[h] + Math.sin(a) * r; angle[i] = a;
    }
    const standing = new Int32Array(VENUES);
    for (let i = 0; i < state.length; i++) {
      const s = state[i];
      if (s === IDLE && this.inside[i] >= 0) {
        const v = this.venues[this.inside[i]]!, rank = standing[this.inside[i]]++, a = rank * 2.39996, r = Math.sqrt((v.clear ?? 0) ** 2 + 0.004 + rank * 0.0008);
        kind[i] = PAUSED; xz[i * 2] = v.x + Math.cos(a) * r; xz[i * 2 + 1] = v.z + Math.sin(a) * r; angle[i] = a + Math.PI; continue;
      }
      if (s === IDLE || s === ON_TRAIN) { kind[i] = 0; continue; }
      kind[i] = (this.onBus[i] ? RIDING : s) | (this.isStuck(i) ? 16 : 0) | (this.detour[i] ? 32 : 0);
      if (s === QUEUEING) continue;
      let a: number, b: number, side: number;
      if (s === PAUSED) { const n = at[i], turn = i * 2.39996; xz[i * 2] = g.x[n] + Math.cos(turn) * 0.16; xz[i * 2 + 1] = g.z[n] + Math.sin(turn) * 0.16; angle[i] = turn; continue; }
      let l: number;
      if (s === DRIVING) { const e = at[i], r = this.city.roads[e >> 1]; a = g.driveFrom[e]; b = g.driveTo[e]; l = g.length[(e >> 1) * 4]; side = 0.035 + (i % r[3]) * 0.05; }
      else { const e = at[i]; a = g.from[e]; b = g.to[e]; l = g.length[e]; side = s === RIDING ? 0.035 + (i % this.city.roads[g.ref[e] >> 1][3]) * 0.05 : 0.2 + (i % 5) * 0.012; }
      const dx = g.x[b] - g.x[a], dz = g.z[b] - g.z[a], d = Math.hypot(dx, dz) || 1, t = Math.min(1, pos[i] / l);
      // India drives on the left.
      xz[i * 2] = g.x[a] + dx * t + (dz / d) * side; xz[i * 2 + 1] = g.z[a] + dz * t - (dx / d) * side; angle[i] = Math.atan2(dz, dx);
    }
    for (let t = 0; t < this.trainLine.length; t++) {
      trains[t * 3] = this.trainState[t] === PARKED ? -1 : this.trainPos[t]; trains[t * 3 + 1] = this.trainDir[t]; trains[t * 3 + 2] = this.trainLoad[t] / this.room(this.trainLine[t]);
    }
  }

  /** The rest of someone's trip, following the same routes that the simulation will use. */
  journey(i: number): Leg[] {
    if (this.state[i] === IDLE) return [];
    const g = this.graph, z = this.goal[i], legs: Leg[] = [], push = this.pen(legs, this.placeOf(i));
    if (this.state[i] === DRIVING) {
      const e = this.at[i], n = g.driveTo[e]; push("drive", -1, Math.max(0, g.length[(e >> 1) * 4] - this.pos[i]) / this.roadSpeed[e], [g.x[n], g.z[n]], n);
      this.trace(n, this.goalNode[z], this.nextDrive[z], true, push);
      return legs;
    }
    const n = this.nodeOf(i);
    if (this.state[i] === WALKING || this.state[i] === RIDING) push(this.state[i] === WALKING ? "walk" : "ride", -1, 0, [g.x[n], g.z[n]], n);
    this.trace(n, this.goalNode[z], this.next[z], false, push);
    return this.tidy(legs, n);
  }
  private tidy(legs: Leg[], from: number) { if (legs.length) legs[0].from = this.nameOf(from); return legs.filter((leg) => leg.minutes > 0.4 || legs.length === 1); }

  /** Writes steps down as legs, joining steps of the same kind. */
  private pen(legs: Leg[], here: [number, number]) {
    return (mode: Leg["mode"], line: number, seconds: number, points: number[], to: number) => {
      const last = legs.at(-1), name = this.nameOf(to);
      if (last && last.mode === mode && last.line === line) { last.path.push(...points); last.minutes += seconds / 60; last.to = name; }
      else legs.push({ mode, line, from: last ? last.to : "", to: name, minutes: seconds / 60, path: [...(last ? last.path.slice(-2) : here), ...points] });
    };
  }

  /** How long one step really takes, unlike cost, which also counts how much people dislike it. */
  private seconds(e: number) {
    const g = this.graph, l = g.length[e];
    switch (g.kind[e]) {
      case WALK: case HUB: return l / WALK_SPEED;
      case RIDE: return l / (this.roadSpeed[g.ref[e]] * 0.8);
      case RAIL: return l / speed(this.city.lines[g.platformLine[g.ref[e] >> 1]].kmh) + DWELL;
      case GET_ON: return 240;
      case BOARD: return Math.min(g.cost[e], 3600);
      default: return 40;
    }
  }

  /** Follows a tree of routes from a node to the goal. False when there is no way. */
  private trace(n: number, goal: number, next: Int32Array, driving: boolean, push: ReturnType<Simulation["pen"]>) {
    const g = this.graph; let waiting = 0;
    for (let hops = 0; n !== goal && hops < 3000; hops++) {
      const e = next[n]; if (e < 0) return false;
      if (driving) { n = g.driveTo[e]; push("drive", -1, g.length[(e >> 1) * 4] / this.roadSpeed[e], [g.x[n], g.z[n]], n); continue; }
      const to = g.to[e], time = this.seconds(e);
      switch (g.kind[e]) {
        case WALK: case HUB: push("walk", -1, waiting + time, [g.x[to], g.z[to]], to); waiting = 0; break;
        case RIDE: push("ride", -1, waiting + time, [g.x[to], g.z[to]], to); waiting = 0; break;
        case RAIL: {
          const p = g.ref[e] >> 1, line = g.platformLine[p], stops = this.city.lines[line].stops, a = stops[g.platformStop[p]].at, b = stops[g.platformStop[p] + (g.ref[e] & 1 ? -1 : 1)].at, points: number[] = [], out = [0, 0, 0];
          for (let k = 1; k <= 8; k++) { this.tracks[line].point(a + ((b - a) * k) / 8, out); points.push(out[0], out[1]); }
          push("train", line, waiting + time, points, to); waiting = 0; break;
        }
        default: waiting += time;
      }
      n = to;
    }
    return n === goal;
  }

  // ---- Trips and crowds -----------------------------------------------------------------------------------

  nearestNode(x: number, z: number) { const g = this.graph; let best = Infinity, at = 0; for (let n = 0; n < g.roadCount; n++) { const d = (g.x[n] - x) ** 2 + (g.z[n] - z) ** 2; if (d < best) { best = d; at = n; } } return at; }

  /** The way between two places right now, by train and bus and by car. */
  plan(from: Point, to: Point): Plan {
    const g = this.graph, a = this.nearestNode(from.x, from.z), b = this.nearestNode(to.x, to.z);
    const way = (driving: boolean) => {
      const legs: Leg[] = [], push = this.pen(legs, [g.x[a], g.z[a]]), next = new Int32Array(driving ? g.roadCount : g.nodes);
      if (driving) this.drivePaths.run(b, g.driveFrom, g.driveCost, g.driveInStart, g.driveIncoming, next); else this.paths.run(b, g.from, g.cost, g.inStart, g.incoming, next);
      if (!this.trace(a, b, next, driving, push)) return null;
      return { minutes: legs.reduce((n, l) => n + l.minutes, 0), legs: this.tidy(legs, a) };
    };
    return { transit: way(false), drive: way(true) };
  }

  /** Minutes to a place by train and bus from every road, right now. */
  reach(to: Point) {
    const g = this.graph, goal = this.nearestNode(to.x, to.z), next = new Int32Array(g.nodes), time = new Float64Array(g.nodes).fill(-1), stack: number[] = [];
    this.paths.run(goal, g.from, g.cost, g.inStart, g.incoming, next); time[goal] = 0;
    for (let s = 0; s < g.roadCount; s++) {
      let n = s; while (time[n] < 0 && next[n] >= 0) { stack.push(n); n = g.to[next[n]]; }
      let t = time[n] < 0 ? Infinity : time[n];
      while (stack.length) { n = stack.pop()!; t += this.seconds(next[n]); time[n] = t; }
    }
    return Float32Array.from(this.city.roads, ([a, b]) => (time[a] + time[b]) / 120);
  }

  /** Calls a crowd to a place, or sends the one that is there home. False when too much is going on already. */
  gather(v: Venue, way: "in" | "out") {
    const node = this.nearestNode(v.x, v.z), Z = this.city.zones.length, first = this.people.count, all = this.state.length;
    let s = this.venues.findIndex((o) => o && o.name === v.name); if (s < 0) s = this.venues.findIndex((o) => !o); if (s < 0) return false;
    const free: number[] = [], there: number[] = [];
    for (let i = first; i < all && free.length < v.crowd; i++) if (this.state[i] === IDLE && this.inside[i] < 0 && this.due[i] === Infinity) free.push(i);
    for (let i = first; i < all; i++) if (this.inside[i] === s) there.push(i);
    if (way === "in" || !there.length) if (!free.length) return false;
    this.venues[s] = { ...v }; this.goalNode[Z + s] = node; this.next[Z + s] ??= new Int32Array(this.graph.nodes); this.nextDrive[Z + s] ??= new Int32Array(this.graph.roadCount); this.route(Z + s);
    const cast = way === "in" || !there.length ? free : [];
    if (cast.length) {
      // People come from all over the city, more of them from nearby.
      const g = this.graph; let sum = 0; const sums = this.city.zones.map((z) => (sum += z[0] === node ? 0 : z[2] * Math.exp(-Math.hypot(g.x[z[0]] - v.x, g.z[z[0]] - v.z) / 110)));
      for (const i of cast) { const r = this.visitorRandom() * sum; this.people.home[i] = Math.max(0, sums.findIndex((x) => x > r)); this.people.drives[i] = this.visitorRandom() < 0.1 ? 1 : 0; this.slot[i] = s; }
    }
    if (way === "in") for (const i of cast) { this.out[i] = 0; this.due[i] = this.time + this.visitorRandom() * 35 * 60; }
    else {
      // Anyone who has not left home yet stays there.
      for (let i = first; i < all; i++) if (this.slot[i] === s && this.state[i] === IDLE && this.out[i] === 0 && this.inside[i] < 0 && this.due[i] < Infinity && !cast.includes(i)) this.due[i] = Infinity;
      for (const i of there.length ? there : cast) { this.inside[i] = s; this.out[i] = 1; this.due[i] = this.time + this.visitorRandom() * 10 * 60; }
    }
    return true;
  }

  crowds(): Crowd[] {
    const out: (Crowd | null)[] = this.venues.map((v) => v && { name: v.name, x: v.x, z: v.z, coming: 0, inside: 0, leaving: 0 });
    for (let i = this.people.count; i < this.state.length; i++) {
      const c = out[this.slot[i]]; if (!c || (this.state[i] === IDLE && this.due[i] === Infinity && this.inside[i] < 0)) continue;
      if (this.out[i]) c.leaving++; else if (this.inside[i] >= 0) c.inside++; else c.coming++;
    }
    out.forEach((c, s) => { if (c && !c.coming && !c.inside && !c.leaving) { this.venues[s] = null; out[s] = null; } });
    return out.filter((c) => c !== null);
  }

  /** Where someone's trip starts and ends, in words. */
  ends(i: number): [string, string] {
    const p = this.people, name = (z: number) => this.city.zones[z][4] ?? this.city.wards[this.city.zones[z][1]].name;
    if (i >= p.count) { const there = this.venues[this.slot[i]]?.name ?? "", home = name(p.home[i]); return this.out[i] ? [there, home] : [home, there]; }
    return this.goal[i] === p.work[i] ? [name(p.home[i]), name(p.work[i])] : [name(p.work[i]), name(p.home[i])];
  }

  /** What it is like within r of a point: people outside, stuck people, and how fast traffic moves compared with an empty road, counted mostly where the vehicles are. */
  around(x: number, z: number, r: number) {
    const g = this.graph; let people = 0, stuck = 0, detours = 0, fast = 0, weight = 0;
    for (let i = 0; i < this.state.length; i++) {
      if (this.state[i] === IDLE) continue; const [px, pz] = this.placeOf(i); if (Math.hypot(px - x, pz - z) > r) continue;
      people++; detours += this.detour[i]; if (this.isStuck(i)) stuck++;
    }
    this.city.roads.forEach(([a, b, free], k) => { if (nearSegment(x, z, g.x[a], g.z[a], g.x[b], g.z[b]) > r) return; for (const e of [k * 2, k * 2 + 1]) { const w = this.roadLength(k) * 0.1 + this.roadLoad[e]; fast += (this.roadSpeed[e] / speed(free)) * w; weight += w; } });
    return { people, stuck, detours, flow: weight ? fast / weight : 1 };
  }

  /** Where someone is right now, on a train too. */
  placeOf(i: number): [number, number] {
    const g = this.graph, s = this.state[i];
    if (s === ON_TRAIN) { const out = [0, 0, 0], t = this.at[i]; this.tracks[this.trainLine[t]].point(this.trainPos[t], out); return [out[0], out[1]]; }
    if (s === WALKING || s === RIDING || s === DRIVING) {
      const e = this.at[i], a = s === DRIVING ? g.driveFrom[e] : g.from[e], b = s === DRIVING ? g.driveTo[e] : g.to[e], t = Math.min(1, this.pos[i] / (s === DRIVING ? g.length[(e >> 1) * 4] : g.length[e]));
      return [g.x[a] + (g.x[b] - g.x[a]) * t, g.z[a] + (g.z[b] - g.z[a]) * t];
    }
    const n = this.nodeOf(i); return [g.x[n], g.z[n]];
  }

  nameOf(node: number) { return node >= this.graph.platformBase ? this.city.stations[this.graph.platformHub[(node >= this.graph.boardBase ? (node - this.graph.boardBase) >> 1 : node - this.graph.platformBase)]].name : node >= this.graph.hubBase ? this.city.stations[node - this.graph.hubBase].name : this.areas[this.areaOf[node]]; }

  totals(): Totals {
    const areas = new Array<number>(this.areas.length).fill(0); let travelling = 0, stuck = 0, detours = 0;
    for (let i = 0; i < this.state.length; i++) {
      if (this.state[i] === IDLE) continue;
      travelling++; detours += this.detour[i];
      if (this.isStuck(i)) { stuck++; areas[this.areaOf[this.nodeOf(i)]]++; }
    }
    while (this.trips.length && this.trips[0][0] < this.time - 45 * 60) this.trips.splice(0, Math.max(1, this.trips.findIndex((t) => t[0] >= this.time - 45 * 60)));
    let sum = 0; for (const t of this.trips) sum += t[1];
    return { time: this.time, travelling, stuck, detours, trip: this.trips.length ? sum / this.trips.length / 60 : 0, areas };
  }
}

export function nearSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
