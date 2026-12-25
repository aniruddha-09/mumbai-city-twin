import { TRAIN_TALK } from "../data/home";
import type { City } from "../sim/city";
import type { Incident, Flood, Scene } from "../sim/simulation";
import { COACH, Coach } from "./coach";
import { DRIVERS } from "../data/people";
import type { Line } from "./lines";
import { outOf, outOfRound, RAKE, type Box } from "./solid";
import { BRIDGE, PLATFORM, planTrip, together, type Point, type Spot, type Step, type Stop, type Town } from "./town";

/** What the person playing is asking for. x is to the right and y is forward, seen from the camera. */
export type Input = { x: number; y: number; run: boolean; look: number };
/** What the city looks like right now. */
export type View = { time: number; trains: Float32Array; place: (train: number) => ArrayLike<number>; roads: Float32Array | null; scenes: Scene[] };
export type Mode = "walk" | "auto" | "bus" | "wait" | "train" | "scooty" | "act" | "cricket" | "fight" | "festival" | "brawl" | "over";
export type Trouble = { floods: Flood[]; incidents: Incident[]; /** Closed for everyone. */ roads?: number[] };
export type DayKind = "normal" | "bad" | "rain";
export const DAYS: { id: DayKind; name: string; note: string }[] = [
  { id: "normal", name: "Normal day", note: "Crowded trains, and one fight on the road." },
  { id: "bad", name: "Bad day", note: "A fight on the road, and your train breaks down." },
  { id: "rain", name: "Rainy day", note: "Flooded roads. You wade, and autos crawl." },
];
export type Option = { id: string; text: string; off?: string; /** The same in English. */ note?: string };
export type Hud = { mode: Mode; time: number; deadline: number; money: number; energy: number; task: string; far: string; main: Option | null; other: Option | null; push: number; news: string; riding: string; stars: number; late: boolean; /** Someone is talking. */ talk: { who: string; text: string; en?: string } | null; /** How close the player is to being noticed or caught. */ watch: { name: string; value: number; warn: boolean } | null; /** The buttons in a lift, and the floor it is at. */ lift: { names: string[]; at: number; to: number } | null; /** One big word in the middle. */ big: string; /** The bar to time a ball with. */ meter: "" | "bat" | "bowl" | "beat"; /** A fight. */ duel: { name: string; mine: number; theirs: number; warn: boolean } | null };

export const START_TIME = 8.5 * 3600, PURSE = 200;
const RATE = { street: 15, train: 45, halt: 4 };
const WALK = 0.2, RUN = 0.42, BODY = 0.016, REACH = 0.24;
const TICKET = 10, BUS = 10, BUS_EVERY = 8 * 60, SNACK = 20, SNACK_ENERGY = 50, NO_AUTOS = 66;
const rupees = (n: number) => `₹${n}`;
export const metres = (d: number) => (d < 9.5 ? `${Math.max(10, Math.round(d * 10) * 10)} m` : `${(d / 10).toFixed(1)} km`);

/** Things to find on the footpath: the auto stand, the bus stop and the vada pav stall at home and at every station. */
export type Stand = Point & { kind: "auto" | "bus" | "food"; angle: number; name: string };

/** A friend or a dog. pose is 0 standing, 1 sitting on a scooty, 2 sitting on the ground, 3 sitting on a bench, 4 lying on the ground. */
export type Actor = Point & { name: string; dog: boolean; heading: number; pace: number; stride: number; pose: 0 | 1 | 2 | 3 | 4; ball: boolean; /** Arms that do something else than swing: 0 hangs down, 1.6 points ahead, 3 is up. */ arms?: [number, number] | null; /** Holds a stick. */ stick?: boolean; /** Clothes, for people who are not in the lists of friends. */ look?: { shirt: string; trousers: string }; /** On the other side. */ rival?: boolean; /** Leads the other side. */ chief?: boolean; lean?: number; /** Inside the college: how high the floor is, and which floor. */ y?: number; floor?: number };
export type Scooter = Point & { heading: number; /** Names of who sits on it, the driver first. An empty name is the player. */ on: string[] };
export type Start = { time: number; money: number; deadline: number; /** Nothing blocks the way. */ quiet: boolean };

export type Vehicle = Box & { speed: number };
export type Noise = "horn" | "thud" | "hit" | "whistle" | "coin" | "paper";

/** One morning as one person: from the front door to work. Only rules live here, no drawing. */
export class Journey {
  x: number; z: number; heading: number; yaw: number; /** Steps taken, for the legs. */ stride = 0; pace = 0; height = 0;
  mode: Mode = "walk"; energy = 100; money = PURSE; time = START_TIME; deadline: number; stars = 0; late = false; arrivedAt = 0;
  readonly steps: Step[]; step = 0; train = -1; push = 0; news = ""; private newsLeft = 0; rate = RATE.street;
  /** On a chair or bench. */ sitting = false;
  arms: [number, number] | null = null; fallen = false; stick = false;
  readonly cast: Actor[] = []; readonly scooters: Scooter[] = []; ball: (Point & { y: number }) | null = null; talk: Hud["talk"] = null; /** Places with a name board. */ gates: Spot[];
  /** The inside of the train, while in it, and the way it goes. */ coach: Coach | null = null; coachAt = { x: 0, z: 0, angle: 0 }; private missed = false; /** How many times the train went on with the player still inside. */ carried = 0; private chatter = 0;
  path: number[] = []; readonly stands: Stand[] = []; trouble: Trouble = { floods: [], incidents: [] }; /** A piece of road that is kept free of traffic and passers-by. */ closed: { x: number; z: number; r: number } | null = null;
  /** The ride by auto or bus: how far along its path, and what is in the way. */
  ride: { path: number[]; roads: number[]; at: number; length: number; to: string; goal: Point; blocked: string } | null = null;
  protected ticket = false; private boarding = -1; private need = 5; private bus = 0; protected replan = 0; /** The city as it was last seen. */ protected sight!: View; private stoppedFor = 0; private lastAt = new Float32Array(0); private lastTime = 0; private readonly halted: Uint8Array; private legs = 0; private broke = false; private nearly = 0;
  private readonly people: City; /** Roads that the person has seen to be blocked. */ private readonly shut = new Set<number>(); private readonly seen = new Set<number>(); /** Round things in the street that cannot be walked through. */ things: { x: number; z: number; r: number }[] = []; /** Empty autos and taxis driving past. */ cabs: Point[] = []; /** Everything that drives past. */ vehicles: Vehicle[] = []; /** Parked autos, stalls and shelters. */ solids: Box[] = []; /** The line that is being said, for the voice. */ voice: Line | null = null; /** Somebody is still speaking. */ speaking = false; /** Things that were just heard. */ readonly noises: Noise[] = []; private honked = 0; private weave = 0;

  constructor(readonly town: Town, readonly trainLines: number[], readonly home: Spot, public work: Spot, readonly day: DayKind, start?: Start) {
    this.people = town.city; const door = town.kerb(home.x, home.z), end = town.kerb(work.x, work.z); this.x = door.x; this.z = door.z; this.work = { name: work.name, x: end.x, z: end.z }; this.gates = [home, this.work]; if (start) { this.time = start.time; this.money = start.money; }
    const plan = planTrip(town, door, this.work); this.steps = plan.steps; this.halted = new Uint8Array(trainLines.length);
    this.deadline = start?.deadline ?? Math.ceil((START_TIME + plan.seconds * 1.15 + { normal: 14, bad: 40, rain: 19 }[day] * 60) / 300) * 300;
    const stand = (p: Point, name: string) => ([["auto", 0.55], ["bus", -0.75], ["food", -0.25]] as const).forEach(([kind, along]) => this.stands.push({ ...town.kerb(p.x, p.z, along), kind, name }));
    stand(door, home.name); for (const l of town.lanes) if (!this.stands.some((s) => s.kind === "auto" && Math.hypot(s.x - l.x0, s.z - l.z0) < 0.9)) stand({ x: l.x0 + (l.x1 - l.x0) * 0.05, z: l.z0 + (l.z1 - l.z0) * 0.05 }, l.hub);
    this.findPath(); const [ax, az, bx, bz] = this.path; this.heading = this.yaw = Math.atan2(bz - az, bx - ax);
    // Trouble waits on the way to the station, or on the whole way for people who need no train.
    const way = town.route(this, this.target()), at = (share: number) => { const p = along(way.path, way.length * share); return { ...p, road: town.nearestRoad(p.x, p.z).road }; };
    if (way.length > 5 && !start?.quiet) {
      if (day !== "rain") { const p = at(0.5); this.trouble.incidents.push({ id: 9001, kind: "fight", x: p.x, z: p.z, road: p.road, name: home.name }); }
      else [0.35, 0.85].forEach((s, i) => { const p = at(s); this.trouble.floods.push({ id: 9002 + i, x: p.x, z: p.z, r: Math.min(5, way.length * 0.2) }); });
    }
    if (day === "rain") { const s = this.steps[0]; if (s.kind === "train") this.trouble.floods.push({ id: 9005, x: this.work.x, z: this.work.z, r: 4 }); }
  }

  /** Where to go next. */
  target(): Point { const s = this.steps[this.step]; return s.kind === "walk" ? s.to : this.town.platform(s.from, s.side); }
  private targetName() { const s = this.steps[this.step]; return s.kind === "walk" ? s.to.name : `${s.from.hub} station`; }
  /** On a footpath, which is a little higher than the road. */
  get onPath() { const r = this.town.nearestRoad(this.x, this.z), h = r.road < 0 ? 9 : r.d - this.town.half(r.road); return h > 0.005 && h < 0.085; }
  far() { const t = this.target(); return Math.hypot(t.x - this.x, t.z - this.z); }
  say(text: string, seconds = 5) { this.news = text; this.newsLeft = seconds; }
  destination(line: number, side: number) { const s = this.people.lines[line].stops; return s[side ? 0 : s.length - 1].hub; }
  protected wet() { return this.trouble.floods.some((f) => Math.hypot(f.x - this.x, f.z - this.z) < f.r); }
  protected findPath() { const s = this.steps[this.step], t = this.target(); this.path = s.kind === "walk" && this.far() < 0.8 ? this.quietGoal ? [this.x, this.z] : [this.x, this.z, t.x, t.z] : this.town.way(this, t, s.kind === "train" ? s.from : null, s.kind === "train" ? s.side : 0, this.shut.size ? (r) => this.shut.has(r) : undefined);
    while (this.path.length > 4 && Math.hypot(this.path[2] - this.x, this.path[3] - this.z) < 0.12) this.path.splice(2, 2); } // already there

  // ---- Every frame ---------------------------------------------------------------------------------------------

  update(dt: number, input: Input, view: View) {
    this.sight = view; if (this.mode === "over") return; const before = this.time; this.time = Math.max(this.time, view.time); this.watch(view);
    if ((this.newsLeft -= dt) < 0) this.news = ""; this.nearly = Math.max(0, this.nearly - dt); this.yaw += input.look;
    if (this.mode === "walk" || this.mode === "wait") this.walk(dt, input, view); else if (this.mode === "train") this.onTrain(dt, input, view); else if (this.ride) this.drive(dt, view);
    this.more(dt, input);
    if (this.mode === "wait" && this.time >= this.bus) { this.money -= BUS; this.go("bus"); this.say("You got on the bus."); }
    this.setRate(view);
    if ((this.replan -= dt) < 0 && this.mode !== "train") {
      this.replan = 1; this.shut.clear();
      for (const s of view.scenes) if ((s.kind === "fight" || s.kind === "fire") && s.phase !== "over") { if (Math.hypot(s.x - this.x, s.z - this.z) < 4) this.seen.add(s.id); if (this.seen.has(s.id)) this.shut.add(this.town.nearestRoad(s.x, s.z).road); }
      this.findPath(); }
    if (this.steps[this.step].kind === "walk" && this.mode === "walk" && this.far() < 0.16) this.arrive(); else if (this.time >= this.deadline && before < this.deadline) this.tooLate();
  }
  // What a story does differently.
  protected more(dt: number, input: Input) { void dt; void input; }
  protected arrive() { this.finish(true); }
  /** One step on foot, as far as walls allow. */
  protected move(to: Point): Point { return this.town.slide(this, to, BODY); }
  /** How high the floor is, for someone inside a building. */
  protected level(): number | null { return null; }
  /** Where the camera is when it does not follow behind. */
  camera(): { from: Point & { y: number }; to: Point & { y: number } } | null { return null; }
  /** In the hall of the player's own building. */
  get inHall() { return !!this.town.society?.inHall(this); }
  /** Inside a building that is drawn room by room. */
  get indoors() { return false; }
  /** How far behind the player the first inner wall is. */
  wallBehind(angle: number, most: number) { void angle; return most; }
  /** Whether the camera would end up inside a building that is not one of the houses. */
  solid(x: number, z: number) { void x; void z; return false; }
  /** Already there, so nothing needs to point the way. */
  get quietGoal() { return false; }
  protected tooLate() { this.finish(false); }

  protected finish(onTime: boolean) {
    this.mode = "over"; this.late = !onTime; this.arrivedAt = this.time; this.pace = 0; this.rate = 0;
    this.stars = onTime ? 1 + (this.deadline - this.time >= 600 ? 1 : 0) + (this.money >= PURSE * 0.6 ? 1 : 0) : 0;
  }

  /** Works out which trains are standing still. */
  private watch(view: View) {
    const t = view.trains; if (view.time === this.lastTime) return; const passed = view.time - this.lastTime;
    if (this.lastAt.length === t.length) for (let i = 0; i < this.halted.length; i++) this.halted[i] = t[i * 3] >= 0 && Math.abs(t[i * 3] - this.lastAt[i * 3]) < 0.002 ? 1 : 0; else this.lastAt = new Float32Array(t.length);
    this.lastAt.set(t); this.lastTime = view.time; this.stoppedFor = this.train >= 0 && this.halted[this.train] ? this.stoppedFor + Math.min(passed, 60) : 0;
  }

  private walk(dt: number, input: Input, view: View) {
    const size = Math.min(1, Math.hypot(input.x, input.y)), wet = this.wet(); this.pace = 0;
    if (size > 0.1) {
      // Forward is wherever the camera looks. The camera then swings round behind the person.
      const want = this.yaw + Math.atan2(input.x, input.y); this.heading += turn(want - this.heading) * Math.min(1, dt * 12); this.yaw += turn(this.heading - this.yaw) * Math.min(1, dt * 1.6) * Math.min(1, Math.abs(input.x) + 0.3);
      const running = input.run && this.energy > 1 && !wet; this.pace = (running ? RUN : WALK) * size * (wet ? 0.55 : this.energy < 1 ? 0.8 : 1);
      this.energy = Math.max(0, Math.min(100, this.energy + dt * (running ? -5.5 : 2))); const step = this.pace * dt; this.stride += step;
      const p = { ...this.move({ x: this.x + Math.cos(this.heading) * step, z: this.z + Math.sin(this.heading) * step }) };
      for (const o of this.things) outOfRound(p, o, o.r);
      for (const s of view.scenes) if ((s.kind === "fight" || s.kind === "fire") && s.phase !== "over") { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < 0.42) { const k = 0.42 / (d || 1); p.x = s.x + (p.x - s.x) * k; p.z = s.z + (p.z - s.z) * k; if (!this.news) this.say(s.kind === "fight" ? "You cannot get through the fight. Follow the dots along another road, or wait for the police." : "The fire is too hot. Take another road."); } }
      this.x = p.x; this.z = p.z;
    } else this.energy = Math.min(100, this.energy + dt * 5);
    this.bodies(dt, view);
    if (this.mode === "wait" && Math.hypot(this.x - (this.at("bus")?.x ?? 1e9), this.z - (this.at("bus")?.z ?? 1e9)) > REACH) { this.mode = "walk"; this.say("You left the bus stop."); }
    // Trains do not stop for people on the tracks.
    let up = 0;
    for (const s of this.town.stops) {
      if (Math.abs(s.x - this.x) > 1.6 || Math.abs(s.z - this.z) > 1.6) continue; const [along, side] = this.town.across(s, this.x, this.z);
      if (Math.abs(along) < PLATFORM.long && Math.abs(Math.abs(side) - PLATFORM.off) < PLATFORM.half) up = Math.max(up, PLATFORM.height);
      if (Math.abs(along - BRIDGE.along) < BRIDGE.half) up = Math.max(up, Math.max(0, Math.min(1, (BRIDGE.foot - Math.abs(side)) / (BRIDGE.foot - BRIDGE.top))) * BRIDGE.height);
    }
    const own = this.level(); if (own !== null) { this.height = own; return; }
    if (!up || this.town.onDeck(this)) up = this.town.deck(this.x, this.z, this.height);
    const stones = !up && this.town.stops.some((s) => { if (Math.abs(s.x - this.x) > 2.6 || Math.abs(s.z - this.z) > 2.6) return false; const [a, b] = this.town.across(s, this.x, this.z); return Math.abs(a) < 1.5 && Math.abs(b) < 0.14; }) ? 0.017 : 0; // the bed of the tracks
    this.height += (up + stones - this.height) * Math.min(1, dt * 14);
    if (!this.nearly && !up && !this.town.onRoad(this.x, this.z)) for (let t = 0; t < this.trainLines.length; t++) {
      if (view.trains[t * 3] < 0 || !this.town.tracks[this.trainLines[t]] || this.halted[t]) continue; const at = view.place(t); if (Math.abs(at[0] - this.x) > 1.2 || Math.abs(at[1] - this.z) > 1.2) continue;
      const dx = this.x - at[0], dz = this.z - at[1], c = Math.cos(at[2]), s = Math.sin(at[2]), side = dx * s - dz * c, mid = view.trains[t * 3 + 1] ? -0.06 : 0.06;
      if (Math.abs(dx * c + dz * s) < 1.05 && Math.abs(side - mid) < 0.08) { const out = side - mid < 0 ? -1 : 1; this.x += s * out * 0.1; this.z -= c * out * 0.1; this.energy = Math.max(0, this.energy - 35); this.nearly = 3; this.noises.push("horn", "thud"); this.say("A train nearly hit you! Stay off the tracks."); }
    }
  }
  /** Trains that are close, as solid boxes. */
  protected rakes(view: View): (Box & { moving: boolean })[] {
    const out: (Box & { moving: boolean })[] = []; for (let t = 0; t < this.trainLines.length; t++) { if (view.trains[t * 3] < 0 || !this.town.tracks[this.trainLines[t]]) continue; const at = view.place(t); if (Math.abs(at[0] - this.x) > 1.6 || Math.abs(at[1] - this.z) > 1.6) continue; const off = view.trains[t * 3 + 1] ? -RAKE.off : RAKE.off; out.push({ x: at[0] + Math.sin(at[2]) * off, z: at[1] - Math.cos(at[2]) * off, long: RAKE.long, wide: RAKE.wide, angle: at[2], moving: !this.halted[t] }); }
    return out;
  }
  /** Whether a point is inside a vehicle, for the camera. */
  parked(x: number, z: number) { return [...this.solids, ...this.vehicles.filter((v) => Math.abs((v.y ?? 0) - this.height) < 0.09)].some((b) => Math.abs(b.x - x) < 0.25 && Math.abs(b.z - z) < 0.25 && outOf({ x, z }, b, 0.025)) || (this.height < 0.12 && !!this.sight && this.rakes(this.sight).some((b) => outOf({ x, z }, b, 0.012))); }
  /** Nobody walks through a vehicle, a train, a stall or a person, and nobody is pushed into a wall by one. */
  private bodies(dt: number, view: View) {
    this.honked = Math.max(0, this.honked - dt); if (this.level() !== null || this.inHall) return; const same = (y = 0) => Math.abs(y - this.height) < 0.09; // not from a bridge to the road below
    const p = { x: this.x, z: this.z }; let hit = false;
    for (const v of this.vehicles) { if (!same(v.y) || Math.abs(v.x - p.x) > 0.2 || Math.abs(v.z - p.z) > 0.2 || !outOf(p, v, BODY)) continue; hit = true; if (!this.honked) { this.honked = 5; this.noises.push("horn"); if (v.speed > 0.2 || this.pace > 0.3) { this.noises.push("thud"); this.energy = Math.max(0, this.energy - 8); } const l = DRIVERS[Math.floor(Math.random() * DRIVERS.length)]; this.say(`${l.who}: ${l.say}`, 3); if (!this.talk) this.voice = l; } }
    for (const b of this.solids) if (same() && Math.abs(b.x - p.x) < 0.25 && Math.abs(b.z - p.z) < 0.25 && outOf(p, b, BODY)) hit = true;
    for (const b of this.rakes(view)) if (same() && !b.moving && outOf(p, b, BODY)) hit = true;
    for (const s of this.scooters) if (same(this.town.deck(s.x, s.z, this.height)) && outOf(p, { ...s, long: 0.03, wide: 0.01, angle: s.heading }, BODY)) hit = true;
    for (const a of this.cast) if (!a.dog && a.floor === undefined && a.pose !== 1 && outOfRound(p, a, 0.034)) hit = true;
    if (!hit) return; const free = this.town.slide(this, p, BODY); this.x = free.x; this.z = free.z;
  }
  private at(kind: Stand["kind"]) { return this.stands.find((s) => s.kind === kind && Math.hypot(s.x - this.x, s.z - this.z) < REACH); }
  /** The platform that the person stands on. */
  platform(): { stop: Stop; side: number } | null {
    const s = this.steps[this.step]; let found: { stop: Stop; side: number } | null = null; if (this.town.onDeck(this)) return null;
    for (const stop of this.town.stops) { const [along, side] = this.town.across(stop, this.x, this.z); if (Math.abs(along) < PLATFORM.long && Math.abs(side) > 0.09 && Math.abs(side) < PLATFORM.off + PLATFORM.half + 0.05) { const here = { stop, side: side > 0 ? 0 : 1 }; if (s.kind === "train" && s.line === stop.line) return here; found ??= here; } }
    return found;
  }

  // ---- Auto and bus ---------------------------------------------------------------------------------------------

  private blocked(road: number, view: View) { return !!view.scenes.find((s) => s.phase !== "over" && s.kind !== "breakdown" && this.town.nearestRoad(s.x, s.z).road === road); }
  fare(to: Point) { const km = Math.max(0.3, this.town.route(this, to).length / 10), taxi = this.z > NO_AUTOS; return taxi ? Math.round(31 + Math.max(0, km - 1.5) * 20.6) : Math.round(26 + Math.max(0, km - 1.5) * 17.1); }
  private go(kind: "auto" | "bus", avoid?: (r: number) => boolean) { const s = this.steps[this.step], l = s.kind === "train" ? this.town.entrance(this, s.from, s.side, avoid).lane : null, goal = l ? { x: l.x0, z: l.z0 } : this.target(), r = this.town.route(this, goal, avoid); this.ride = { path: r.path, roads: r.roads, at: 0, length: r.length, to: this.targetName(), goal, blocked: "" }; this.mode = kind; this.pace = 0; }
  private drive(dt: number, view: View) {
    const r = this.ride!; let road = r.roads[0], left = r.at, i = 0; for (; i < r.path.length - 4; i += 2) { const l = Math.hypot(r.path[i + 2] - r.path[i], r.path[i + 3] - r.path[i + 1]); if (left <= l) break; left -= l; } road = r.roads[Math.min(r.roads.length - 1, i / 2)];
    const [ux, uz] = [r.path[i + 2] - r.path[i], r.path[i + 3] - r.path[i + 1]], ahead = view.scenes.find((s) => { if (s.phase === "over" || s.kind === "breakdown" || s.kind === "accident") return false; const dx = s.x - this.x, dz = s.z - this.z, d = Math.hypot(dx, dz); return d < 0.7 && dx * ux + dz * uz > 0; });
    const flow = view.roads ? view.roads[road] : 1, free = this.people.roads[road][2], kmh = this.wet() ? 5 : Math.max(6, free * Math.max(0.12, flow)) * (this.mode === "bus" ? 0.65 : 1);
    r.blocked = ahead ? ({ fight: "a fight", fire: "a fire", march: "a march", roadworks: "roadworks" } as Record<string, string>)[ahead.kind] : ""; const pace = r.blocked ? 0 : (Math.min(kmh, 45) / 360) * this.rate;
    r.at += pace * dt; this.stride += pace * dt; this.pace = pace; const p = along(r.path, r.at), side = Math.min(0.06, this.town.half(road) * 0.5), long = this.mode === "bus" ? 0.12 : 0.05;
    // Weaves past whatever is slower, as every auto does. Oncoming traffic keeps to its own side.
    const c = Math.cos(p.angle), k = Math.sin(p.angle), slow = this.vehicles.some((v) => { const dx = v.x - p.x, dz = v.z - p.z, f = dx * c + dz * k, across = dx * k - dz * c; return f > -long - v.long && f < long + v.long + 0.16 && Math.abs(across - side) < 0.05 && Math.cos(v.angle - p.angle) > 0; });
    this.weave += ((slow ? -0.075 : 0) - this.weave) * Math.min(1, dt * 7); const half = side + this.weave;
    this.x = p.x + Math.sin(p.angle) * half; this.z = p.z - Math.cos(p.angle) * half; // India drives on the left
    this.heading += turn(p.angle - this.heading) * Math.min(1, dt * 9); this.yaw += turn(this.heading - this.yaw) * Math.min(1, dt * 2.5);
    this.energy = Math.min(100, this.energy + dt * 3); this.height = this.town.deck(p.x, p.z, this.height);
    if (r.at >= r.length) this.leave(`You are at ${r.to}.`);
  }
  private leave(text: string) { const k = this.town.kerb(this.x, this.z); this.x = k.x; this.z = k.z; this.ride = null; this.mode = "walk"; this.replan = 0; this.say(text); }

  // ---- Trains ----------------------------------------------------------------------------------------------------

  /** The stop where a train is standing, if it is at one. */
  private standing(t: number, view: View) { if (!this.halted[t]) return null; const line = this.trainLines[t], d = view.trains[t * 3]; return this.town.stops.find((s) => s.line === line && Math.abs(s.at - d) < 0.3) ?? null; }
  /** A train that can be entered from where the person stands. */
  private atDoor(view: View) {
    const here = this.platform(); if (!here) return -1; let any = -1; const s = this.steps[this.step];
    for (let t = 0; t < this.trainLines.length; t++) { if (view.trains[t * 3 + 1] !== here.side) continue; const at = this.standing(t, view); if (!at || at.hub !== here.stop.hub || Math.hypot(at.x - here.stop.x, at.z - here.stop.z) > 0.15) continue; if (s.kind === "train" && this.trainLines[t] === s.line) return t; any = t; }
    return any;
  }
  private setRate(view: View) {
    let rate = RATE.street; const s = this.steps[this.step], t = view.trains;
    if (this.mode === "train") {
      const line = this.trainLines[this.train], d = t[this.train * 3], way = t[this.train * 3 + 1] ? -1 : 1, goal = s.kind === "train" && s.line === line ? s.to : null, left = goal ? (goal.at - d) * way : 99;
      rate = left < 0.3 && left > -0.3 ? RATE.halt : left > 0 && left < 6 ? RATE.street : this.standing(this.train, view) ? 7 : RATE.train;
    } else if (this.mode === "walk") {
      const here = this.platform(), door = this.atDoor(view); if (door >= 0) { if (s.kind !== "train" || s.line === this.trainLines[door]) rate = RATE.halt; } else if (here && this.boarding >= 0 && this.push) { this.push = 0; this.say("The train was too full. You are still on the platform."); }
      if (door !== this.boarding) { this.boarding = door; if (door >= 0) { this.push = 0; this.need = 2 + Math.round(10 * Math.min(1, t[door * 3 + 2]) ** 2); } }
    }
    this.rate = this.mode === "over" ? 0 : rate;
  }
  private onTrain(dt: number, input: Input, view: View) {
    const t = this.train, d = view.trains[t * 3], at = view.place(t), way = view.trains[t * 3 + 1], stop = this.standing(t, view), a = at[2] + (way ? Math.PI : 0);
    if (d < 0 || way !== this.legs) { const s = this.nearestStop(this.trainLines[t]); this.alight(s, this.legs); this.say(`Last stop. Everyone gets off at ${s.hub}.`); return; }
    // Inside the coach. The camera looks at the platform side unless the player turns it.
    const c = this.coach!, load = view.trains[t * 3 + 2], ox = Math.sin(a), oz = -Math.cos(a), dx = Math.cos(a), dz = Math.sin(a), rest = a - Math.PI / 2; this.yaw += turn(a - this.coachAt.angle); if (!input.look) this.yaw += turn(rest - this.yaw) * Math.min(1, dt * 0.8);
    const size = Math.min(1, Math.hypot(input.x, input.y)), want = this.yaw + Math.atan2(input.x, input.y); c.update(dt, size > 0.1 ? Math.cos(want - a) * size : 0, size > 0.1 ? Math.cos(want - rest) * size : 0, !!stop, load);
    this.coachAt = { x: at[0] + ox * COACH.middle, z: at[1] + oz * COACH.middle, angle: a }; this.x = this.coachAt.x + dx * c.me.a + ox * c.me.s; this.z = this.coachAt.z + dz * c.me.a + oz * c.me.s; this.pace = c.moving > 0.1 ? 0.12 : 0; this.stride += this.pace * dt; this.heading = rest + c.face; this.height = COACH.floor; this.energy = Math.min(100, this.energy + dt * 0.4);
    const s = this.steps[this.step]; if (!this.missed && s.kind === "train" && s.line === this.trainLines[t] && s.side === way && (s.to.at - d) * (way ? -1 : 1) < -0.35) { this.missed = true; this.carried++; this.say(`You did not get out at ${s.to.hub}! Push to the door before ${this.nextStop(view)?.hub ?? "the next station"}.`, 7); }
    if ((this.chatter -= dt) < 0) { if (this.chatter > -9 && !this.news) this.say(`"${TRAIN_TALK[Math.floor(Math.random() * TRAIN_TALK.length)]}"`, 2.6); this.chatter = 7 + Math.random() * 6; }
    if (this.day === "bad" && !this.broke && !stop && this.town.stops.every((s) => s.line !== this.trainLines[t] || Math.abs(s.at - d) > 2) && this.share(d) > 0.3) { this.broke = true; this.trouble = { ...this.trouble, incidents: [...this.trouble.incidents, { id: 9010, kind: "breakdown", x: at[0], z: at[1], road: -1, train: t }] }; this.say("The train has broken down. It could take half an hour to fix.", 9); }
  }
  /** How much of the planned ride is done, from 0 to 1. */
  private share(d: number) { const s = this.steps[this.step]; return s.kind === "train" ? Math.abs(d - s.from.at) / Math.abs(s.to.at - s.from.at) : 0; }
  private nearestStop(line: number) { return this.town.stops.filter((s) => s.line === line).reduce((a, b) => (Math.hypot(a.x - this.x, a.z - this.z) < Math.hypot(b.x - this.x, b.z - this.z) ? a : b)); }
  private alight(s: Stop, side: number) {
    const p = this.town.platform(s, side); this.x = p.x; this.z = p.z; this.train = -1; this.coach = null; this.mode = "walk"; this.replan = 0; const now = this.steps[this.step];
    if (now.kind === "train" && now.to.hub === s.hub) { this.step++; const next = this.steps[this.step]; this.say(next.kind === "train" ? `Change here for the ${this.destination(next.line, next.side)} train.` : `You are at ${s.hub}.`); } else this.newWay(s.hub);
  }
  /** After getting off somewhere else, the rest of the trip is worked out again. */
  protected newWay(from: string) { const plan = planTrip(this.town, this, this.work); this.steps.splice(0, this.steps.length, ...plan.steps); this.step = 0; this.replan = 0; this.say(from ? `You got off at ${from}. Here is a new way to ${this.work.name}.` : `Here is a new way to ${this.work.name}.`); }
  nextStop(view: View): Stop | null { const d = view.trains[this.train * 3], way = view.trains[this.train * 3 + 1] ? -1 : 1; let best: Stop | null = null, least = Infinity; for (const s of this.town.stops) if (s.line === this.trainLines[this.train]) { const k = (s.at - d) * way; if (k > 0.3 && k < least) { least = k; best = s; } } return best; }

  // ---- What the two buttons do --------------------------------------------------------------------------------------

  options(view: View): [Option | null, Option | null] {
    if (this.mode === "over") return [null, null];
    if (this.mode === "train") {
      const s = this.standing(this.train, view), c = this.coach!, shove = { id: "shove", text: "Push" }, ask = c.asked > 0 ? null : { id: "ask", text: s ? "\"Let me out!\"" : "\"Getting down?\"" };
      if (s) return c.atDoor ? [{ id: "off", text: `Get off at ${s.hub}` }, shove] : [shove, ask]; return [shove, this.stoppedFor > 90 ? { id: "down", text: "Climb down and walk" } : ask];
    }
    if (this.mode === "wait") return [{ id: "nobus", text: "Stop waiting" }, null];
    if (this.mode === "auto" || this.mode === "bus") return this.ride!.blocked && this.mode === "auto" ? [{ id: "around", text: "Ask the driver to go around" }, { id: "out", text: "Get out" }] : [{ id: "out", text: "Get out here" }, null];
    const door = this.atDoor(view);
    if (door >= 0) { const l = this.trainLines[door], name = this.destination(l, view.trains[door * 3 + 1]); return [{ id: "board", text: this.need > 6 ? `Push into the ${name} train` : `Get on the ${name} train`, off: !this.ticket && this.money < TICKET ? "No money for a ticket" : undefined }, null]; }
    const out: Option[] = [];
    if (this.far() > 1.5) {
      if (this.at("bus")) out.push({ id: "bus", text: `Wait for the bus to ${this.targetName()}, ${rupees(BUS)}`, off: this.money < BUS ? "Not enough money" : undefined });
      else if (this.at("auto") || this.cabs.some((c) => Math.hypot(c.x - this.x, c.z - this.z) < 0.15)) { const f = this.fare(this.target()); out.push({ id: "auto", text: `${this.z > NO_AUTOS ? "Taxi" : "Auto"} to ${this.targetName()}, ${rupees(f)}`, off: this.money < f ? "Not enough money" : undefined }); }
    }
    if (this.at("food") && this.energy < 95) out.push({ id: "eat", text: `Eat a vada pav, ${rupees(SNACK)}`, off: this.money < SNACK ? "Not enough money" : undefined });
    return [out[0] ?? null, out[1] ?? null];
  }

  press(id: string, view: View) {
    const found = this.options(view).find((o) => o?.id === id); if (!found || found.off) return false;
    switch (id) {
      case "eat": this.money -= SNACK; this.energy = Math.min(100, this.energy + SNACK_ENERGY); this.say("One vada pav, extra chutney."); break;
      case "auto": this.money -= this.fare(this.target()); this.go("auto"); this.say("Chalo!", 2); break;
      case "bus": this.mode = "wait"; this.bus = (Math.floor(this.time / BUS_EVERY) + 1) * BUS_EVERY; this.pace = 0; break;
      case "nobus": this.mode = "walk"; break;
      case "around": this.go("auto", (r) => this.blocked(r, view)); this.say("The driver takes another road."); break;
      case "out": this.leave("You got out."); break;
      case "board": {
        this.push++; this.energy = Math.max(0, this.energy - 1); if (this.push < this.need) break;
        const t = this.boarding; if (!this.ticket) { this.money -= TICKET; this.ticket = true; }
        this.train = t; this.mode = "train"; this.missed = false; this.chatter = 5; { const at = view.place(t); this.coach = new Coach(view.trains[t * 3 + 2]); this.coachAt = { x: at[0], z: at[1], angle: at[2] + (view.trains[t * 3 + 1] ? Math.PI : 0) }; this.yaw = this.coachAt.angle - Math.PI / 2; } this.legs = view.trains[t * 3 + 1]; this.push = 0; this.boarding = -1; this.stoppedFor = 0; const s = this.steps[this.step], line = this.trainLines[t];
        if (s.kind === "train" && s.line === line && s.side === this.legs) this.say(`Be at the door before ${s.to.hub}!`, 6); else this.say(s.kind === "train" ? "This train does not go your way. Get off at the next station." : "You are in.", 7);
        break;
      }
      case "shove": if (this.coach!.push()) this.energy = Math.max(0, this.energy - 0.6); break;
      case "ask": this.coach!.ask(); this.say(this.standing(this.train, view) ? "You: Let me out! Side, side!" : "You: Getting down next? No? Then let me pass.", 2.5); break;
      case "off": this.alight(this.standing(this.train, view)!, this.legs); break;
      case "down": { const k = this.town.kerb(this.x, this.z); if (Math.hypot(k.x - this.x, k.z - this.z) > 6) { this.x += Math.sin(this.heading) * 0.3; this.z -= Math.cos(this.heading) * 0.3; } else { this.x = k.x; this.z = k.z; } this.train = -1; this.coach = null; this.mode = "walk"; this.newWay(""); break; }
    }
    return true;
  }
  hud(view: View): Hud {
    const [main, other] = this.options(view), s = this.steps[this.step], here = this.mode === "walk" ? this.platform() : null; let task = "", riding = "", doorway = "";
    if (this.mode === "train") { const next = this.nextStop(view), l = this.trainLines[this.train]; task = s.kind === "train" && s.line === l && s.side === this.legs && !this.missed ? `Get off at ${s.to.hub}` : "Get off at the next station"; doorway = this.coach!.atDoor ? "You are at the door" : "Push to the door"; riding = this.stoppedFor > 90 ? "Stopped between stations" : next ? `Next: ${next.hub}` : ""; }
    else if (this.mode === "wait") { task = "Wait for the bus"; riding = `Bus in ${Math.max(1, Math.ceil((this.bus - this.time) / 60))} min`; }
    else if (this.ride) { task = `On the way to ${this.ride.to}`; riding = this.ride.blocked ? `Stopped by ${this.ride.blocked}` : this.wet() ? "Crawling through water" : ""; }
    else if (s.kind === "train") { const right = !!here && together(here.stop, s.from); task = right && here!.side === s.side ? `Wait for the ${this.destination(s.line, s.side)} train` : right ? `Cross to the platform for ${this.destination(s.line, s.side)}` : `Go to ${s.from.hub} station`; } else task = this.far() > 25 ? `Take a bus or auto to ${s.to.name}` : `Walk to ${s.to.name}`;
    return { mode: this.mode, time: this.time, deadline: this.deadline, money: this.money, energy: Math.round(this.energy), task, far: doorway || (here && this.far() < 1.3 && s.kind === "train" ? "" : metres(this.ride ? this.ride.length - this.ride.at : this.far())), main, other, push: main?.id === "board" ? Math.min(1, this.push / this.need) : 0, news: this.news, riding, stars: this.stars, late: this.late, talk: this.talk, watch: null, lift: null, big: "", meter: "", duel: null };
  }
}
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A point at some distance along a flat path. */
export function along(path: number[], d: number) { for (let i = 0; i < path.length - 2; i += 2) { const dx = path[i + 2] - path[i], dz = path[i + 3] - path[i + 1], l = Math.hypot(dx, dz); if (d <= l || i >= path.length - 4) { const t = l ? Math.min(1, d / l) : 0; return { x: path[i] + dx * t, z: path[i + 1] + dz * t, angle: Math.atan2(dz, dx) }; } d -= l; } return { x: path[0], z: path[1], angle: 0 }; }
/** Moves someone towards a point and turns them that way. Returns how far is left. */
export function go(a: Actor | Scooter, to: Point, pace: number, dt: number) { const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), step = Math.min(d, pace * dt); if (d > 0.001) { a.x += (dx / d) * step; a.z += (dz / d) * step; a.heading += turn(Math.atan2(dz, dx) - a.heading) * Math.min(1, dt * 10); } if ("pace" in a) { a.pace = d > 0.01 ? pace : 0; a.stride += step; } return d - step; }

