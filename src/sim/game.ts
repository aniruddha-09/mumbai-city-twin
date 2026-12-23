import type { City } from "./city";
import { HOUR } from "./people";
import { place, street } from "./scenarios";
import type { Closures, IncidentKind, Simulation } from "./simulation";
import { normalAt } from "../ui/normal";

export type ProblemKind = Exclude<IncidentKind, "roadworks"> | "flood" | "crowd";
type Event = [minute: number, kind: ProblemKind, where: string, lon: number, lat: number];
export type Level = { id: string; name: string; note: string; from: number; to: number; events: Event[] };

/** A shift in the control room. The same things go wrong every time, so that scores can be compared. */
export const LEVELS: Level[] = [
  { id: "first", name: "First day", note: "A normal morning with a few problems.", from: 8.5, to: 10, events: [
    [2, "fight", "Andheri West", 72.8455, 19.1195], [12, "breakdown", "Dadar", 72.843, 19.0185], [24, "accident", "Highway at Bandra", 72.852, 19.06], [36, "fire", "Kurla", 72.8795, 19.0655], [48, "breakdown", "Ghatkopar", 72.908, 19.086], [60, "crowd", "Wankhede Stadium", 72.8258, 18.9389]] },
  { id: "rush", name: "Rush hour", note: "More goes wrong, and it goes wrong together.", from: 8.5, to: 10.5, events: [
    [2, "breakdown", "Bandra", 72.8405, 19.0545], [8, "accident", "Highway at Andheri", 72.8555, 19.115], [16, "fight", "Dharavi", 72.852, 19.044], [22, "breakdown", "Kurla", 72.8795, 19.0655], [34, "march", "Dadar", 72.8455, 19.02], [44, "fire", "Goregaon West", 72.846, 19.1645], [52, "crowd", "Wankhede Stadium", 72.8258, 18.9389], [60, "breakdown", "Borivali", 72.857, 19.229], [72, "accident", "Sion", 72.8645, 19.043], [84, "fight", "Malad West", 72.846, 19.187]] },
  { id: "monsoon", name: "Monsoon day", note: "Heavy rain. Roads flood and trains stop.", from: 8.5, to: 10.5, events: [
    [2, "flood", "Hindmata", 72.8425, 19.0065], [6, "flood", "Andheri Subway", 72.8465, 19.123], [12, "breakdown", "Matunga", 72.8505, 19.0275], [20, "flood", "Sion", 72.8645, 19.043], [28, "accident", "Highway at Vile Parle", 72.853, 19.098], [36, "flood", "Kurla", 72.88, 19.0685], [44, "breakdown", "Andheri", 72.8465, 19.1195], [54, "flood", "Milan Subway", 72.8425, 19.0885], [62, "fire", "Lower Parel", 72.828, 18.996], [72, "flood", "Malad Subway", 72.849, 19.19], [82, "crowd", "Siddhivinayak Temple", 72.8303, 19.0169]] },
];
export const CREWS = 3, BUSES = 5, SEATS = 60, TRAINS = 2;
const BUS_AWAY = 25 * 60, TRAIN_AWAY = 40 * 60, PUMP = 16 * 60;

export type Problem = { id: number; kind: ProblemKind; where: string; x: number; z: number; begun: number; state: "waiting" | "crew" | "fixed" };
export type Board = { mood: number; score: number; time: number; to: number; crews: number; buses: number; trains: number; fixed: number; carried: number; stuck: number; problems: Problem[]; platforms: { station: number; waiting: number }[]; boosted: number[]; over: "" | "done" | "lost" };

export class Game {
  mood = 100; fixed = 0; carried = 0; over: Board["over"] = ""; readonly problems: Problem[] = [];
  private next = 0; private busesOut: number[] = []; private trainsOut: number[] = []; private readonly dry = new Map<number, number>(); private readonly crowdAt = new Map<number, number>();
  private readonly start: number; private stuck = 0; private last: number;
  constructor(readonly sim: Simulation, readonly city: City, readonly level: Level) { this.start = this.last = sim.time; }

  get crews() { return CREWS - this.problems.filter((p) => p.state === "crew").length; }
  get buses() { return BUSES - this.busesOut.filter((t) => t > this.sim.time).length; }
  get trains() { return TRAINS - this.trainsOut.filter((t) => t > this.sim.time).length; }

  /** Call after every step of the city. */
  tick() {
    const { sim } = this; if (this.over) return;
    while (this.next < this.level.events.length && sim.time >= this.start + this.level.events[this.next][0] * 60) this.begin(this.level.events[this.next++]);
    if (sim.time - this.last < 60) return; this.last = sim.time;
    const scenes = sim.scenes(), crowds = sim.crowds(); let pumped = false;
    for (const p of this.problems) {
      if (p.state === "fixed") continue;
      if (p.kind === "flood") { if ((this.dry.get(p.id) ?? Infinity) <= sim.time) { this.fix(p); pumped = true; } }
      else if (p.kind === "crowd") { const c = crowds.find((x) => x.name === p.where), left = c ? c.leaving + c.inside : 0; if (left < (this.crowdAt.get(p.id) ?? 0) * 0.35) this.fix(p); }
      else if (scenes.find((s) => s.id === p.id)?.phase === "over") { this.fix(p); pumped = true; }
    }
    if (pumped) this.apply();
    const now = sim.totals(), open = this.problems.filter((p) => p.state !== "fixed"), waiting = open.filter((p) => p.state === "waiting" && p.kind !== "crowd").length;
    this.stuck = now.stuck; const extra = Math.max(0, now.stuck - normalAt(sim.time).stuck - 60);
    this.mood = Math.max(0, Math.min(100, this.mood - extra / 260 - waiting * 0.28 + (extra < 60 && !waiting ? 0.35 : 0)));
    if (this.mood <= 0) this.over = "lost"; else if (sim.time >= this.level.to * HOUR) this.over = "done";
  }

  private begin([, kind, where, lon, lat]: Event) {
    const id = 1000 + this.next, [x, z] = place(lon, lat), road = street(this.city, lon, lat, kind === "accident");
    const p: Problem = { id, kind, where, begun: this.sim.time, state: "waiting", ...(kind === "flood" || kind === "crowd" || kind === "breakdown" ? { x, z } : { x: road.x, z: road.z }) };
    this.problems.push(p);
    if (kind === "crowd") { this.crowdAt.set(id, 450); this.sim.gather({ name: where, x, z, crowd: 450 }, "out"); } else this.apply();
  }
  private fix(p: Problem) { p.state = "fixed"; this.fixed++; }

  closures(): Closures {
    const open = this.problems.filter((p) => p.state !== "fixed" && p.kind !== "crowd");
    return { stations: [], lines: [], roads: [], floods: open.filter((p) => p.kind === "flood").map((p) => ({ id: p.id, x: p.x, z: p.z, r: 5.5 })), incidents: open.filter((p) => p.kind !== "flood").map((p) => ({ id: p.id, kind: p.kind as IncidentKind, x: p.x, z: p.z, road: p.kind === "breakdown" ? -1 : street(this.city, 72.89 + p.x / (Math.cos((19.1 * Math.PI) / 180) * 1113.2), 19.1 - p.z / 1113.2, p.kind === "accident").road, name: p.where, wait: true })) };
  }
  private apply() { this.sim.close(this.closures()); }

  // ---- What the player can do. Each returns false when it is not possible right now. -------------------------

  crew(id: number) {
    const p = this.problems.find((x) => x.id === id); if (this.over || !p || p.state !== "waiting" || p.kind === "crowd" || this.crews < 1) return false;
    if (p.kind === "flood") this.dry.set(id, this.sim.time + PUMP); else if (!this.sim.dispatch(id)) return false;
    p.state = "crew"; return true;
  }
  bus(station: number) { if (this.over || this.buses < 1) return false; const n = this.sim.sendBuses(station, SEATS); if (!n) return false; this.carried += n; this.busesOut.push(this.sim.time + BUS_AWAY); return true; }
  train(line: number) { if (this.over || this.trains < 1 || this.sim.boost[line] > this.sim.time || this.city.lines[line].kind !== "local") return false; this.sim.boost[line] = this.sim.time + TRAIN_AWAY; this.trainsOut.push(this.sim.time + TRAIN_AWAY); return true; }

  platforms() {
    const { sim } = this, n = new Array<number>(this.city.stations.length).fill(0); sim.queueCount.forEach((c, q) => { n[sim.graph.platformHub[q >> 1]] += c; });
    return n.map((waiting, station) => ({ station, waiting })).filter((x) => x.waiting >= 15).sort((a, b) => b.waiting - a.waiting).slice(0, 5);
  }
  get score() { return Math.round(this.mood * 10) + this.fixed * 100 + this.carried; }
  board(): Board {
    return { mood: this.mood, score: this.score, time: this.sim.time, to: this.level.to * HOUR, crews: this.crews, buses: this.buses, trains: this.trains, fixed: this.fixed, carried: this.carried, stuck: this.stuck, problems: this.problems.filter((p) => p.state !== "fixed"), platforms: this.platforms(), boosted: [...this.sim.boost.keys()].filter((l) => this.sim.boost[l] > this.sim.time), over: this.over };
  }
}
export const stars = (b: { mood: number; over: string }) => (b.over === "lost" ? 0 : b.mood >= 75 ? 3 : b.mood >= 45 ? 2 : 1);

/** A simple computer player: oldest problem first, buses to the fullest platform, trains to the fullest line. */
export function autoplay(g: Game) {
  for (const p of g.problems) if (p.state === "waiting") g.crew(p.id);
  const top = g.platforms()[0]; if (top && top.waiting >= 45) g.bus(top.station);
  const { sim, city } = g, load = city.lines.map((l, i) => (l.kind === "local" ? sim.queueCount.reduce((n, c, q) => n + (sim.graph.platformLine[q >> 1] === i ? c : 0), 0) : -1)), busy = load.indexOf(Math.max(...load));
  if (load[busy] > 260) g.train(busy);
}
