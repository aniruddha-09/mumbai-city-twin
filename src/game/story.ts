import { BACKSEAT, PILLION, CHATS, DOGS, PLACES, QUESTIONS, type Activity, type Chat, type Question, type Stage, type Tale } from "../data/my-life";
import { INSPECTOR, LINES } from "../data/matter";
import { MY_CLASS, ROLL_CALL, SEATS, SIR, STOREYS, VISITS } from "../data/college";
import { LOW, place } from "../sim/scenarios";
import { box, Campus, CAR, HIGH, seat, type Local } from "./campus";
import { CampusLife, CRICKET } from "./campus-life";
import { Festival, GOOD } from "./festival";
import { go, Journey, metres, turn, type Actor, type Hud, type Input, type Option, type View } from "./journey";
import { Escape, Scene, Tail, type Act } from "./acts";
import type { Line, Pick } from "./lines";
import { Visarjan } from "./visarjan";
import { Battle, Revenge } from "./battle";
import { onGround } from "./brawl";
import { Matter } from "./matter";
import { HALL } from "./society";
import { outOf, outOfRound } from "./solid";
import { planTrip, type Ground, type Point, type Spot, type Town } from "./town";

export const spotOf = (key: string): Spot => { const p = PLACES[key], [x, z] = place(p.lon, p.lat); return { name: p.name, x, z }; };
const TOP = 1.0, FAST = 1.35, HOUR = 3600, QUIZ = 5, GATE: Local = { u: -1.27, v: 0 };
/** A day from the player's own life: trips with something to do at the end of them. Being late costs a star but does not end the day. */
export class Story extends Journey {
  private stage = 0; private doing: Activity | null = null; private speed = 0; bumps = 0; private hit = 0; /** Has just touched a wall. */ private scrape = 0; private slow = 0; private readonly trail: Point[] = []; private lateOnce = false;
  private quiz: Question[] = []; private asked = 0; right = 0; private pause = 0; private next: (() => void) | null = null; private flip = false; private answer: ((first: boolean) => void) | null = null; private replies: [string, string] | null = null;
  /** What is going on in a chapter of a story. */ act: Act | null = null; failed = ""; clean = true; readonly choices: Pick[] = []; private readonly parts = new Map<number, Actor[]>(); private quiet = 0;
  fetched = 0; private missedBall = 0; private air: { dx: number; dz: number; left: number; up: number } | null = null; private carrier: Actor | null = null; private thief: Actor | null = null; private chase = 0; private wander = 0; private holding = false;
  /** The college, once the player is through its gate. */ campus: Campus | null = null; readonly college: Campus | null = null; /** Everyone else there. */ readonly life: CampusLife | null = null; /** 0 is class, then the visits, one by one, then cricket, then free time. */ private task = 0; /** What the player is busy with apart from the story. */ /** The fight at the back road, and the police. */ matter: Matter | null = null; /** A fight for an area, or for the gate. */ battle: Battle | null = null; /** The last area of the war. */ last = false; /** Ganpati in the hall. */ festival: Festival | null = null; private side: "" | "talk" | "fight" | "race" | "cricket" = ""; private readonly walkers: { who: Actor; path: Point[]; then: () => void }[] = []; private rode = false; /** The two experiments. */ readonly lab = { long: false, pink: false };

  constructor(town: Town, trainLines: number[], readonly tale: Tale, private readonly random: () => number = Math.random) {
    super(town, trainLines, Story.goal(town, tale.from), Story.goal(town, tale.stages[0].to), tale.sky ?? "normal", { time: tale.start * HOUR, money: tale.money, deadline: tale.stages[0].by * HOUR, quiet: !tale.fight });
    const g = town.grounds.get("college"); if (g && tale.stages.some((s) => s.to === "college")) { this.college = new Campus(g); this.life = new CampusLife(this.college, this, random); }
    this.gates = [...new Set([tale.from, ...tale.stages.map((s) => s.to)])].map((k) => ({ ...spotOf(k), ...(town.grounds.get(k)?.gate ?? {}) }));
    if (tale.sky === "rain") this.trouble.floods.push(...LOW());
    this.scene();
  }
  /** Where a trip ends: at the gate of the open ground if the place has one. */
  private static goal(town: Town, key: string): Spot { return { ...spotOf(key), ...(town.grounds.get(key)?.gate ?? {}) }; }
  /** Not there yet while the trip itself is being set up. */
  private get now() { return (this.tale as Tale | undefined)?.stages[this.stage] as Stage; }
  private get ground(): Ground | undefined { return this.town.grounds.get(this.now.to); }
  private actor(name: string) { return this.cast.find((a) => a.name === name)!; }
  add(name: string, at: Point, heading: number, dog = false, pose: Actor["pose"] = 0): Actor { this.cast.push({ name, dog, x: at.x, z: at.z, heading, pace: 0, stride: 0, pose, ball: false }); return this.cast.at(-1)!; }
  speak(who: string, text: string) { this.talk = { who, text }; }
  /** A line in Hindi or Marathi, with a voice. With a time it goes away by itself. */
  saying(l: Line, seconds = 0) { this.talk = { who: l.who, text: l.say, en: l.en }; this.voice = l; this.quiet = seconds; }
  picked(p: Pick) { this.choices.push(p); if (p.money) { this.money = Math.max(0, this.money + p.money); this.noises.push("coin"); } }
  fail(why: string) { this.failed = why; this.closed = null; this.talk = null; this.noises.push("thud"); this.finish(false); }
  /** Everybody who is needed later is made now, and waits out of sight. */
  private actorsOf(stage: number): Actor[] {
    const a = this.tale.stages[stage].activity, names = a?.kind === "scene" || a?.kind === "escape" ? a.people : a?.kind === "tail" ? [a.who] : [], made = this.parts.get(stage); if (made) return made;
    const list = names.map((n) => this.cast.find((x) => x.name === n && n === this.tale.pillion) ?? this.add(n, { x: 900, z: 900 }, 0, DOGS.some((d) => d.name === n))); this.parts.set(stage, list); return list;
  }
  /** People of a scene are already there when the player comes. */
  private waiting() { const a = this.now.activity, list = this.actorsOf(this.stage); if (a?.kind !== "scene") return; for (const x of list) for (const o of this.cast) if (o !== x && o.name === x.name) { o.x = o.z = 900; } if (!this.now.scooty) Scene.places(this.town.kerb(this.work.x, this.work.z), list.length).forEach((p, i) => Object.assign(list[i], p, { pose: list[i].dog ? 2 : 0, heading: Math.atan2(this.work.z - p.z, this.work.x - p.x) })); }
  /** Following somebody and running away start at once, not at the end of the trip. */
  private setOut() { const a = this.now.activity; this.waiting(); if (a?.kind !== "tail" && a?.kind !== "escape") return; this.steps.splice(0, this.steps.length, { kind: "walk", to: this.work }); this.step = 0; this.doing = a; const list = this.actorsOf(this.stage); this.act = a.kind === "tail" ? new Tail(this, list[0], this.work, a.lines, this.random) : new Escape(this, list, this.work, a.lines, this.random); this.act.begin(); this.replan = 0; }

  /** Puts everyone in their place at the start. */
  private scene() {
    const war = this.now.activity; if (war?.kind === "battle" || war?.kind === "revenge" || war?.kind === "visarjan") {
      const { town } = this; if (war.kind === "visarjan") this.battle = new Visarjan(this, this.ground!, war.rivals[0] ?? "south", war.rivals[0] ?? "south", this.random); else if (war.kind === "battle") this.battle = new Battle(this, this.ground!, war.gang, war.against, this.random, war.rescue); else { this.battle = new Revenge(this, this.ground!, "goregaon", "goregaon", this.random); this.closed = { ...this.ground!.gate, r: 2.6 }; this.trouble.roads = [town.nearestRoad(this.ground!.gate.x, this.ground!.gate.z).road]; }
      this.stands.length = 0; this.doing = war; this.mode = "act"; this.battle!.begin(); return;
    }
    if (this.now.scooty) { const alone = this.tale.pillion;
      this.stands.splice(0, this.stands.length, ...this.stands.filter((s) => Math.hypot(s.x - this.x, s.z - this.z) > 1.2)); // room for the scooties
      const k = this.town.kerb(this.x, this.z, 0.42), r = this.town.nearestRoad(k.x, k.z), into = Math.atan2(r.z - k.z, r.x - k.x), way = this.heading, dir = Math.cos(way - k.angle) >= 0 ? k.angle : k.angle + Math.PI;
      for (const [i, on] of (alone ? [[alone]] : [["Krish"], ["Anand", "Vedant"]]).entries()) this.scooters.push({ x: k.x + Math.cos(into) * 0.055 - Math.cos(dir) * i * 0.17, z: k.z + Math.sin(into) * 0.055 - Math.sin(dir) * i * 0.17, heading: dir, on: i ? on : [] });
      (alone ? [alone] : ["Krish", "Anand", "Vedant"]).forEach((n, i) => this.add(n, { x: k.x - Math.cos(into) * 0.02 - Math.cos(dir) * (i * 0.075 - 0.02), z: k.z - Math.sin(into) * 0.02 - Math.sin(dir) * (i * 0.075 - 0.02) }, into + Math.PI)); if (!alone) this.scooters[1].on = [];
      this.heading = this.yaw = Math.atan2(this.scooters[0].z - this.z, this.scooters[0].x - this.x); if (this.tale.id === "matter") this.speak(LINES.hello.who, LINES.hello.text); else if (!alone) this.speak("Krish", "There you are! Your turn to drive.");
    }
    if (this.tale.drama) { this.tale.stages.forEach((_, i) => this.actorsOf(i)); this.setOut(); return; }
    for (const s of this.tale.stages) {
      const g = this.town.grounds.get(s.to); if (!g || !s.activity) continue; const at = (f: number, side: number) => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side });
      if (s.activity.kind === "study" && this.college) {
        const c = this.college, b = box(MY_CLASS.room), y = MY_CLASS.floor * HIGH; SEATS.forEach((n, i) => { if (!n) return; this.add(n, c.world(seat(b, i)), g.out + (Math.PI / 2) * b.toward, false, 3); Object.assign(this.cast.at(-1)!, { y, floor: MY_CLASS.floor }); });
        this.add(SIR, c.world({ v: b.v + b.toward * 0.185, u: b.u - (b.back ? -0.1 : 0.1) }), g.out - (Math.PI / 2) * b.toward); Object.assign(this.cast.at(-1)!, { y, floor: MY_CLASS.floor });
      }
      if (s.activity.kind === "matter") { for (const [n, p, h] of Matter.places(g)) this.add(n, p, h); this.add(INSPECTOR.name, { x: 900, z: 900 }, 0); for (const [f, side] of [[-0.44, 0.36], [-0.46, -0.36], [-0.5, 0.1]]) this.scooters.push({ ...onGround(g, f, side), heading: g.out + 0.6, on: [] }); }
      if (s.activity.kind === "ganpati") for (const [n, v, u] of Festival.places()) { this.add(n, this.town.society!.at(v, u), g.out); this.cast.at(-1)!.floor = -1; }
      if (s.activity.kind === "fetch") DOGS.forEach((d, i) => this.add(d.name, at(-0.35, i ? 0.08 : -0.08), g.out + Math.PI, true, 2));
    }
  }

  target(): Point { if (this.act) return this.act.target(); if (this.campus && this.mode !== "over") return this.route().at(-1)!; if (this.festival && this.mode !== "over") return this.festival.target(); if (this.now?.scooty && this.mode === "walk" && !this.doing) return this.scooters[0]; const g = this.doing && this.ground; return g ? g : super.target(); }

  /** Where the camera is during a match or a fight. */
  camera(): { from: Point & { y: number }; to: Point & { y: number } } | null {
    const act = this.act?.camera(); if (act) return act; const m = this.matter?.camera() ?? this.battle?.camera(); if (m) return m; if (this.festival && this.mode === "festival") { const s = this.town.society!, dance = this.festival.step === "dance"; return { from: { ...s.at(HALL.mid + (dance ? 0.05 : -0.04), dance ? 0.37 : 0.36), y: 0.22 }, to: { ...s.at(HALL.mid, 0.8), y: 0.055 } }; }
    const l = this.life; if (!l || !this.campus) return null;
    if (this.mode === "cricket" && l.cricket.on) { const k = l.cricket, b = k.batting, hit = k.phase === "hit" || (k.phase === "after" && k.ball.z > 0.05), at = (x: number, y: number, h: number) => ({ ...l.spot({ x, y }), y: h }); return { from: b ? at(-0.335, -0.035, 0.135) : at(0.405, 0.045, 0.15), to: hit ? at(k.ball.x * 0.75, k.ball.y * 0.75, 0.03 + k.ball.z * 0.6) : at(b ? -0.08 : 0.1, 0, 0) }; }
    if (l.fight) return this.ringside(l.fight.foe); return null;
  }
  /** From the open side of a fight. */
  ringside(f: Point) {
    const c = this.campus!, x = (this.x + f.x) / 2, z = (this.z + f.z) / 2, y = this.height, a = Math.atan2(f.z - this.z, f.x - this.x), q = c.local({ x, z }), free = (s: number) => c.wall(q, Math.cos(a - c.ground.out + s), Math.sin(a - c.ground.out + s), 0.3), s = free(Math.PI / 2) >= free(-Math.PI / 2) ? Math.PI / 2 : -Math.PI / 2, far = this.indoors ? Math.min(0.16, Math.max(0.05, free(s) - 0.03)) : 0.2;
    return { from: { x: x + Math.cos(a + s) * far, z: z + Math.sin(a + s) * far, y: y + (this.indoors ? 0.24 : 0.16) }, to: { x, z, y: y + 0.034 } };
  }
  /** On the road in front of the building, never in its hall. */
  get inHall() { return !this.battle && super.inHall; }
  get quietGoal() { return this.act ? !this.act.beacon : !!this.doing && !(this.festival && this.mode === "walk" && !this.inHall) && !(this.campus && this.mode === "walk" && !this.campus.riding(this.campus.local(this))); }
  // ---- Inside the college --------------------------------------------------------------------------------------------
  /** The room to go to next. */
  get goal(): { floor: number; room: number } { return this.free ? { floor: 0, room: -1 } : this.task ? VISITS[this.task - 1] : MY_CLASS; }
  /** Class and labs are done. */
  get free() { return this.task > VISITS.length; }
  private route(): Point[] { const c = this.campus!; return this.life?.race ? [this, ...this.life.raceWay()] : this.free ? c.out(this, this.task === VISITS.length + 1 ? { u: CRICKET.u, v: CRICKET.v - 0.27 } : GATE) : c.way(this, this.goal.floor, this.goal.room); }
  refresh() { this.replan = 0; }
  // What the people of the college do with the player.
  begin(side: "talk" | "fight" | "race" | "cricket") { this.side = side; this.pace = 0; this.talk = null; this.news = ""; this.replies = null; this.next = null; this.mode = side === "fight" || side === "cricket" ? side : "act"; this.replan = 0; }
  /** What two answers mean, in English. */ english: [string, string] | null = null;
  back() { this.side = ""; this.english = null; this.talk = null; this.replies = null; this.answer = null; this.mode = "walk"; this.replan = 0; }
  choose(replies: [string, string], then: (first: boolean) => void) { this.replies = replies; this.answer = then; }
  walking(a: Actor) { return this.walkers.some((w) => w.who === a); }
  hurt() { this.stride += 0.01; }
  matchOver() { if (this.task === VISITS.length + 1) this.task++; }
  protected findPath() { if (this.campus) this.path = this.mode === "cricket" || this.mode === "fight" ? [this.x, this.z] : this.route().flatMap((p) => [p.x, p.z]); else if (this.festival) this.path = this.town.society!.way(this, this.festival.target()).flatMap((p) => [p.x, p.z]); else super.findPath(); }
  protected move(to: Point) { return this.campus ? this.campus.slide(this, to) : super.move(to); }
  protected level() { const c = this.campus; if (!c) return null; const p = c.local(this); return (c.climb ? c.steps().y : c.riding(p)?.y ?? c.floor) * HIGH + (c.inside(p) ? 0.0025 : 0); }
  solid(x: number, z: number) { const c = this.college; if (!c || Math.hypot(x - c.ground.x, z - c.ground.z) > c.ground.r) return false; return !this.indoors && c.inside(c.local({ x, z })); }
  /** Inside the building, not in its garden. */
  get indoors() { return !!this.campus && this.campus.inside(this.campus.local(this)); }
  wallBehind(angle: number, most: number) { const c = this.campus!, a = angle - c.ground.out; return c.wall(c.local(this), -Math.cos(a), -Math.sin(a), most); }
  private inCollege(dt: number) {
    const c = this.campus!, me = c.local(this);
    if (c.climb) { c.climb.t += dt / 2.6; const s = c.steps(), p = c.world(s); this.stride += Math.hypot(p.x - this.x, p.z - this.z); this.pace = 0.2; this.x = p.x; this.z = p.z; this.height = s.y * HIGH; this.heading = s.heading; this.yaw += turn(s.heading - this.yaw) * Math.min(1, dt * 3); if (c.climb.t >= 1) { c.floor = c.climb.to; c.climb = null; this.pace = 0; this.replan = 0; this.say(STOREYS[c.floor].name, 2); } else c.floor = Math.floor(s.y + 0.02); }
    const car = c.climb ? null : c.riding(me); if (car && car.to !== car.y && me.u < CAR.u - 0.005) { me.u = Math.min(CAR.u, me.u + dt * 0.2); const p = c.world(me); this.x = p.x; this.z = p.z; } // all the way in, so that the doors can shut
    const got = c.update(dt, me); if (got >= 0) { this.say(STOREYS[got].name, 2.5); this.replan = 0; } const on = c.waiting(); if (on !== this.rode) { this.rode = on; this.replan = 0; }
    this.replan = Math.min(this.replan, 0.25);
    for (let i = this.walkers.length - 1; i >= 0; i--) { const w = this.walkers[i], to = w.path[0]; if (go(w.who, to, 0.2, dt) < 0.004) { w.path.shift(); if (!w.path.length) { w.who.pace = 0; this.walkers.splice(i, 1); w.then(); } } }
    if (this.mode === "walk" && !this.free && !this.life?.race && !c.climb && c.floor === this.goal.floor && !c.riding(me)) { const s = c.spot(this.goal.room); if (Math.hypot(me.u - s.u, me.v - s.v) < 0.045) this.enter(); }
  }
  /** At the room: class with everyone, or a visit to one friend. */
  private enter() {
    const c = this.campus!, b = box(this.goal.room); this.pace = 0; this.mode = "act";
    if (!this.task) {
      const i = SEATS.indexOf(""), p = c.world(seat(b, i)); this.x = p.x; this.z = p.z; this.heading = c.ground.out + (Math.PI / 2) * b.toward; this.yaw = this.heading + 0.35; this.sitting = true; if (this.time > this.deadline) this.lateOnce = true;
      this.ask1(ROLL_CALL, () => { this.speak("Rishiraj", "Exam is on Monday. Quick, I ask, you answer."); this.quiz = [...QUESTIONS].sort(() => this.random() - 0.5).slice(0, QUIZ); this.after(2.6, () => this.ask()); }); return;
    }
    const v = VISITS[this.task - 1], f = this.actor(v.friend), late = this.walkers.findIndex((w) => w.who === f); if (late >= 0) this.walkers.splice(late, 1)[0].then(); /* the player was faster */ this.heading = Math.atan2(f.z - this.z, f.x - this.x); this.yaw = this.heading + 0.5; f.heading = this.heading + Math.PI; const next = (n: number) => { if (n < v.chats.length) this.ask1(v.chats[n], () => next(n + 1)); else { this.task++; this.talk = null; this.mode = "walk"; this.replan = 0; this.say(this.free ? "Done for today! The boys outside need one more player." : VISITS[this.task - 1].task, 5); } }; next(0);
  }
  /** One question with two answers, and what comes after it. */
  ask1(c: Chat, then: () => void) { this.speak(c.who, c.text); this.replies = c.replies; this.answer = (first) => { this.speak(c.who, c.then[first ? 0 : 1]); this.after(2.2, then); if (c === VISITS[0].chats[0]) this.lab.long = true; if (c === VISITS[1].chats[1]) this.lab.pink = true; }; }
  /** Class is over. The three friends go ahead to where they will be met. */
  private classOver() {
    const c = this.campus!, from = box(MY_CLASS.room); this.sitting = false; this.talk = null; this.mode = "walk"; this.task = 1; this.replan = 0; const at = c.world(c.spot(MY_CLASS.room)); this.x = at.x; this.z = at.z; this.heading = this.yaw = c.ground.out + (from.back ? Math.PI : 0); this.say(VISITS[0].task, 4);
    VISITS.forEach((v, i) => { const who = this.actor(v.friend), p = c.local(who), b = box(v.room), there = c.world({ v: b.v + b.toward * 0.12, u: b.u + (b.back ? 0.06 : -0.06) }), set = () => { Object.assign(who, there, { floor: v.floor, y: v.floor * HIGH, pace: 0 }); }; who.pose = 0;
      const same = v.floor === MY_CLASS.floor, out = c.world({ u: from.u, v: p.v }), door = c.world({ u: from.u, v: from.door }), hall = c.world({ u: 0.11 + i * 0.02, v: from.door }); this.walkers.push({ who, path: [out, door, hall, ...(same ? [c.world({ u: 0.11, v: b.door }), c.world(c.spot(v.room)), there] : [c.world({ u: 0.14, v: 0.12 })])], then: set }); });
  }
  replies0() { this.replies = null; this.answer = null; }
  protected arrive() { if (this.doing || this.mode === "act" || (this.now.scooty && this.mode === "walk")) return; this.reach(); }
  protected tooLate() { if (this.doing && !(this.campus && !this.task && this.mode === "walk")) return; this.lateOnce = true; this.say(this.now.to === "college" ? "The first lecture has started without you." : "You are late now. Keep going.", 6); }
  /** The end of a trip. */
  private reach() {
    const a = this.now.activity, g = this.ground; this.pace = 0; if (a?.kind === "scene") { this.doing = a; this.speed = 0; if (this.time > this.deadline) this.lateOnce = true; this.act = new Scene(this, this.actorsOf(this.stage), a.beats, this.random); this.act.begin(); return; } if (!a || !g) { this.nextStage(); return; }
    if (a.kind === "study" && this.college) { this.doing = a; this.campus = this.college; this.replan = 0; this.say("This is VCET. Your class is on the second floor.", 6); return; }
    if (a.kind === "ganpati") { this.doing = a; this.festival = new Festival(this.town.society!, this); this.replan = 0; if (this.time > this.deadline) this.lateOnce = true; this.say("Dhol and lights. This is your building.", 5); return; }
    if (a.kind === "matter") { this.doing = a; if (this.time > this.deadline) this.lateOnce = true; this.mode = "act"; this.speed = 0; this.scooters.slice(0, 2).forEach((s, i) => Object.assign(s, onGround(g, -0.42, i ? 0.2 : -0.18), { heading: g.out + 0.6, on: [] })); this.matter = new Matter(this, g, this.random); this.matter.begin(); return; }
    this.doing = a; const at = (f: number, side: number) => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side }), put = (p: Point) => { this.x = p.x; this.z = p.z; };
    if (a.kind === "fetch") {
      put(at(-0.45, 0)); this.heading = this.yaw = g.out; this.holding = true; this.mode = "walk"; this.say("Nora and Simba have seen you!", 4);
    } else if (a.kind === "chai") {
      this.mode = "act"; this.speed = 0; put(at(-0.12, 0)); this.heading = g.out; this.yaw = g.out + 0.45; this.scooters.forEach((s, i) => { Object.assign(s, at(-0.4, i ? 0.22 : -0.22)); s.heading = g.out + 0.6; s.on = []; });
      for (const [i, n] of ["Krish", "Anand", "Vedant"].entries()) { const p = at([-0.06, 0.03, -0.06][i], [-0.1, 0, 0.1][i]), f = this.actor(n); f.x = p.x; f.z = p.z; f.pose = 0; f.heading = Math.atan2(this.z - p.z, this.x - p.x); f.pace = 0; }
      this.replies = [`Order four cutting chai, ₹${a.price}`, "Only talk"]; this.speak("Krish", "Parked! Smell that chai?"); this.answer = (first) => { if (first && this.money >= a.price) { this.money -= a.price; this.energy = 100; this.speak("Krish", "Four cutting, extra adrak!"); } else this.speak("Krish", "Fine, fine. Saving money, are we?"); this.after(1.8, () => this.chat(0)); };
    }
  }
  stageDone() { this.back(); this.nextStage(); }
  private nextStage() {
    this.act = null; this.voice = null; this.doing = null; this.talk = null; this.replies = null; this.answer = null; this.ball = null;
    if (this.stage === this.tale.stages.length - 1) { this.finish(true); return; }
    this.stage++; const s = this.now, to = Story.goal(this.town, s.to); this.work = { name: to.name, ...(({ x, z }) => ({ x, z }))(this.town.grounds.has(s.to) ? to : this.town.kerb(to.x, to.z)) }; this.deadline = s.by * HOUR; this.steps.splice(0, this.steps.length, ...planTrip(this.town, this, this.work).steps); this.step = 0; this.mode = "walk"; this.replan = 0; this.ticket = false; if (this.tale.drama) this.setOut();
  }
  protected finish(onTime: boolean) {
    super.finish(onTime); this.late = false; if (this.failed) { this.late = true; this.stars = 0; return; } if (this.tale.drama && !this.battle) { this.stars = 1 + (this.lateOnce ? 0 : 1) + (this.clean ? 1 : 0); return; } if (this.battle) { const { brawl: b, phase } = this.battle; this.late = phase !== "won"; this.stars = this.late ? 0 : 1 + (b.downs ? 0 : 1) + (b.gate ? (b.gate.least >= 50 ? 1 : 0) : b.downs < 2 ? 1 : 0); return; } if (this.matter?.phase === "caught") { this.late = true; this.stars = 0; return; } const s = this.tale.id, third = s === "college" ? this.right >= 4 : s === "flowers" || s === "dhol" ? !this.lateOnce && this.energy > 20 : s === "office" ? this.money >= 120 : s === "ganpati" ? (this.festival?.claps ?? 0) >= GOOD : s === "matter" ? this.matter?.downs === 0 : s === "dogs" ? this.missedBall === 0 : this.bumps === 0; this.stars = 1 + (this.lateOnce ? 0 : 1) + (third ? 1 : 0);
  }
  get inTime() { return !this.lateOnce; }

  // ---- Talking -----------------------------------------------------------------------------------------------------

  after(seconds: number, then: () => void) { this.pause = seconds; this.next = then; }
  private ask() {
    const q = this.quiz[this.asked]; this.flip = this.random() < 0.5; this.replies = this.flip ? [q.wrong, q.right] : [q.right, q.wrong]; this.speak("Rishiraj", q.ask);
    this.answer = (first) => {
      const ok = first !== this.flip; if (ok) this.right++; this.speak("Rishiraj", `${ok ? "Correct!" : `No, it is ${q.right}.`} ${q.after}`); this.asked++;
      this.after(2.4, () => { if (this.asked < this.quiz.length) this.ask(); else { this.speak("Rishiraj", this.right >= 4 ? "You are ready. Go, Keshav is waiting in the lab." : "We do one more round tonight. Go, Keshav is waiting."); this.after(2.8, () => this.classOver()); } });
    };
  }
  private chat(i: number) {
    const c = CHATS[i]; if (!c) { this.speak("Vedant", "Chalo, it is getting late. Home?"); this.after(2, () => this.nextStage()); return; }
    this.speak(c.who, c.text); this.replies = c.replies; this.answer = (first) => { this.speak(c.who, c.then[first ? 0 : 1]); this.after(1.9, () => this.chat(i + 1)); };
  }

  // ---- Every frame -------------------------------------------------------------------------------------------------

  protected more(dt: number, input: Input) {
    if (this.quiet > 0 && (this.quiet -= dt) <= 0) this.talk = null; this.act?.update(dt, input); if (this.mode === "over") return;
    if (this.next && (this.pause -= dt) < 0) { const f = this.next; this.next = null; f(); }
    if (this.mode === "scooty") this.drive2(dt, input);
    if (this.doing?.kind === "fetch") this.play(dt); this.festival?.update(dt); this.matter?.update(dt, input); this.battle?.update(dt, input); if (this.campus) { this.inCollege(dt); this.life?.update(dt, input); }
    for (const a of this.cast) if (!a.dog && !this.doing && !this.matter && !(this.tale.id === "matter" && this.stage === 0 && this.mode === "scooty") && a.pose === 0 && Math.hypot(a.x - this.x, a.z - this.z) < 0.6) a.heading += turn(Math.atan2(this.z - a.z, this.x - a.x) - a.heading) * Math.min(1, dt * 4);
  }

  /** The scooty: forward and back for speed, left and right to steer. */
  private drive2(dt: number, input: Input) {
    const road = this.town.onRoad(this.x, this.z), top = (input.run ? FAST : TOP) * (road ? 1 : 0.35) * (this.wet() ? 0.6 : 1), want = input.y > 0.1 ? top * Math.min(1, input.y) : input.y < -0.1 ? -0.15 : 0; this.speed += (want - this.speed) * Math.min(1, dt * (want < this.speed ? 3.2 : 1.1));
    this.heading += input.x * dt * 2.3 * Math.max(this.scrape > 0 ? 0.8 : 0, Math.min(1, Math.abs(this.speed) * 4)) * (this.speed < 0 ? -1 : 1); this.scrape -= dt; this.yaw += turn(this.heading - this.yaw) * Math.min(1, dt * 4);
    const step = this.speed * dt, to = { x: this.x + Math.cos(this.heading) * step, z: this.z + Math.sin(this.heading) * step }, p = this.town.slide(this, to, 0.03); this.hit = Math.max(0, this.hit - dt); const back = this.scooters[0].on[1];
    if (Math.hypot(p.x - to.x, p.z - to.z) > 0.004) { if (Math.abs(this.speed) > 0.45) this.bump(); this.scrape = 0.6; const mx = p.x - this.x, mz = p.z - this.z, along = Math.hypot(mx, mz) / (Math.abs(step) || 1); if (along > 0.35 && step > 0) { this.heading += turn(Math.atan2(mz, mx) - this.heading) * Math.min(1, dt * 8); this.speed *= 1 - Math.min(1, dt * 3); } else this.speed *= 0.4; }
    const was = { ...p }, knock = (o: boolean) => { if (!o) return; if (this.speed > 0.35) { this.bump(); this.noises.push("thud"); } this.speed *= 0.5; }; for (const v of this.vehicles) if (Math.abs(v.x - p.x) < 0.25 && Math.abs(v.z - p.z) < 0.25) knock(outOf(p, v, 0.024));
    for (const b of this.solids) if (Math.abs(b.x - p.x) < 0.3 && Math.abs(b.z - p.z) < 0.3) knock(outOf(p, b, 0.024)); for (const o of this.things) knock(outOfRound(p, o, o.r + 0.012)); for (const b of this.rakes(this.sight)) knock(outOf(p, b, 0.024));
    if (p.x !== was.x || p.z !== was.z) Object.assign(p, this.town.slide(this, p, 0.03)); // never into a wall
    this.pace = Math.abs(this.speed); this.stride += Math.abs(step); this.x = p.x; this.z = p.z; this.height = this.town.deck(p.x, p.z, this.height);
    this.slow = road ? 0 : this.slow + dt; if (this.slow > 2.5) { this.slow = -4; if (!this.shout(PILLION.off)) this.say(`${back}: ${BACKSEAT.off}`, 3); }
    const s = this.scooters[0]; s.x = p.x; s.z = p.z; s.heading = this.heading;
    // The second scooty follows in the same tracks.
    const last = this.trail.at(-1); if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.03) this.trail.push({ x: p.x, z: p.z });
    const f = this.scooters[1] ?? null; if (this.matter) { const k = this.actor("Krish"); k.x = p.x; k.z = p.z; k.heading = this.heading; if (Math.hypot(this.work.x - this.x, this.work.z - this.z) < 0.42) { this.speed = 0; this.pace = 0; this.matter.safeHome(); } return; }
    if (f) { let pace = Math.max(0, Math.hypot(f.x - p.x, f.z - p.z) - 0.2) * 5; pace = Math.min(pace, 1.6); while (this.trail.length > 1 && Math.hypot(this.trail[0].x - f.x, this.trail[0].z - f.z) < 0.035) this.trail.shift(); if (pace > 0.02 && this.trail.length) go(f, this.trail[0], pace, dt); }
    for (const c of this.scooters) c.on.forEach((n) => { if (n) { const a = this.actor(n); a.x = c.x; a.z = c.z; a.heading = c.heading; } });
    if (Math.hypot(this.work.x - this.x, this.work.z - this.z) < 0.3 && this.speed < 0.75) { this.speed = 0; for (const a of this.cast) a.pose = 0; this.reach(); }
  }
  /** Whoever sits behind, in a story in Hindi. */
  private shout([say, en, hi]: [string, string, string]) { const who = this.tale.pillion; if (who) this.saying({ who, say, en, hi }, 3); return !!who; }
  private bump() { if (this.hit) return; this.hit = 1.5; this.bumps++; if (this.tale.pillion) this.clean = this.bumps < 3; if (!this.shout(PILLION.bump[(this.bumps - 1) % 3])) this.say(`${this.scooters[0].on[1]}: ${BACKSEAT.bump[(this.bumps - 1) % BACKSEAT.bump.length]}`, 3); }

  /** The dogs run after the ball. Now and then Simba keeps it and has to be caught. */
  private play(dt: number) {
    const g = this.ground!, dogs = this.cast.filter((a) => a.dog), away = Math.hypot(this.x - g.x, this.z - g.z), keep = <T extends Point>(p: T) => { const d = Math.hypot(p.x - g.x, p.z - g.z), k = g.r - 0.05; if (d > k) { p.x = g.x + ((p.x - g.x) / d) * k; p.z = g.z + ((p.z - g.z) / d) * k; } return p; };
    if (away > g.r - 0.02) { this.x = g.x + ((this.x - g.x) / away) * (g.r - 0.02); this.z = g.z + ((this.z - g.z) / away) * (g.r - 0.02); }
    if (this.air && this.ball) { const a = this.air; a.left -= dt; this.ball.x += a.dx * dt; this.ball.z += a.dz * dt; a.up -= dt * 0.62; this.ball.y += a.up * dt; if (this.ball.y < 0.008) { this.ball.y = 0.008; a.up = Math.abs(a.up) * 0.45; a.dx *= 0.6; a.dz *= 0.6; } keep(this.ball); if (a.left < 0) { this.air = null; this.ball.y = 0.008; } }
    this.wander += dt;
    for (const [i, d] of dogs.entries()) {
      const speed = DOGS[i].pace, beside = { x: this.x + Math.cos(this.heading + (i ? 0.7 : -0.7)) * 0.11, z: this.z + Math.sin(this.heading + (i ? 0.7 : -0.7)) * 0.11 }; d.pose = 0;
      if (this.thief === d) {
        const from = Math.atan2(d.z - this.z, d.x - this.x), near = Math.hypot(d.x - this.x, d.z - this.z), edge = Math.hypot(d.x - g.x, d.z - g.z) > g.r - 0.14; this.chase += dt;
        const angle = edge ? Math.atan2(g.z - d.z, g.x - d.x) + (Math.sin(from) > 0 ? 0.9 : -0.9) : from + Math.sin(this.chase * 3) * 0.7; if (near < 0.32) { go(d, keep({ x: d.x + Math.cos(angle) * 0.2, z: d.z + Math.sin(angle) * 0.2 }), 0.27, dt); keep(d); } else { d.pace = 0; d.pose = 2; d.heading += turn(Math.atan2(this.z - d.z, this.x - d.x) - d.heading) * Math.min(1, dt * 6); }
        if (near < 0.075) { d.ball = false; this.thief = null; this.holding = true; this.fetched++; this.say("Got the ball! Simba thinks that was the best part.", 4); }
        else if (this.chase > 14) { d.ball = false; this.thief = null; this.holding = true; this.fetched++; this.missedBall++; this.say("Simba got bored and dropped the ball at your feet.", 4); }
      } else if (this.carrier === d) {
        if (go(d, beside, speed * 0.8, dt) < 0.02) { d.ball = false; this.carrier = null; this.holding = true; this.fetched++; this.say(`${d.name} brings the ball back. ${["Good dog!", "Again!", "So fast!"][this.fetched % 3]}`, 3); }
      } else if (this.ball) {
        const left = go(d, this.ball, speed * (0.9 + 0.2 * Math.sin(this.fetched * 2.4 + i * 3)), dt);
        if (left < 0.025 && this.ball.y < 0.05) { d.ball = true; this.ball = null; this.air = null; if (i === 1 && this.fetched % 2 === 1) { this.thief = d; this.chase = 0; this.say("Simba will not give the ball back. Catch Simba!", 5); } else this.carrier = d; }
      } else if (go(d, beside, Math.hypot(d.x - beside.x, d.z - beside.z) > 0.2 ? speed * 0.7 : 0.16, dt) < 0.01) { d.pose = this.holding && Math.sin(this.wander * 0.7 + i * 2) > 0.2 ? 2 : 0; d.heading += turn(Math.atan2(this.z - d.z, this.x - d.x) - d.heading) * Math.min(1, dt * 6); }
    }
    const a = this.doing; if (a?.kind === "fetch" && this.fetched >= a.throws && !this.next && this.holding) { this.holding = false; this.say("Both dogs drop down next to you, out of breath.", 4); this.after(2.8, () => this.nextStage()); }
  }

  // ---- The two buttons -----------------------------------------------------------------------------------------------

  options(view: View): [Option | null, Option | null] {
    if (this.mode === "over") return [null, null]; if (this.act) return this.act.options(); if (this.festival && this.mode !== "act") return this.festival.options(); if (this.matter && this.mode === "act" && !this.doing) return [null, null];
    if (this.mode === "cricket") { const k = this.life!.cricket; return k.phase === "break" ? [null, null] : k.batting ? [{ id: "shot", text: "Hit along the ground" }, { id: "big", text: "Hit it high" }] : k.phase === "ready" ? [{ id: "bowl", text: "Bowl fast" }, { id: "slow", text: "Slower ball" }] : [null, null]; }
    const war = this.battle?.options(); if (war) return war; if (this.mode === "brawl") return this.matter!.options();
    if (this.mode === "fight") return this.life!.fight?.phase === "on" ? [{ id: "punch", text: "Punch" }, { id: "block", text: "Block" }] : [null, null];
    if (this.campus && this.mode === "walk") {
      const c = this.campus, p = c.local(this), life = this.life!, out: Option[] = []; if (c.climb || c.riding(p) || life.race) return [null, null];
      if (this.indoors) {
        if (c.atStairs(p)) { if (c.floor < STOREYS.length - 1) out.push({ id: "up", text: "Stairs up" }); if (c.floor) out.push({ id: "downstairs", text: "Stairs down" }); }
        else if (c.atLift(p) && !c.waiting()) out.push({ id: "call", text: c.coming() ? "The lift is coming" : "Call the lift", off: c.coming() ? "Wait a moment" : undefined });
      } else if (life.onGround) out.push({ id: "cricket", text: "Play cricket, one over each" }); else if (this.free && p.u < GATE.u + 0.12 && Math.abs(p.v) < 0.2) out.push({ id: "leave", text: "Go home" });
      const who = out.length < 2 && life.near(); if (who) { const first = who.name === SIR ? SIR : who.name.split(" ")[0]; out.push({ id: "talk", text: `Talk to ${first}` }); if (who.name !== SIR) out.push({ id: "hit", text: `Hit ${first}` }); }
      return [out[0] ?? null, out[1] ?? null];
    }
    if (this.doing) {
      if (this.doing.kind !== "fetch") return this.replies && !this.next ? [{ id: "first", text: this.replies[0], note: this.english?.[0] }, { id: "second", text: this.replies[1], note: this.english?.[1] }] : [null, null];
      const dog = this.cast.find((a) => a.dog && !a.ball && Math.hypot(a.x - this.x, a.z - this.z) < 0.16); return [this.holding ? { id: "throw", text: "Throw the ball" } : null, dog && this.holding ? { id: "pet", text: `Pet ${dog.name}` } : null];
    }
    if (this.mode === "scooty") return [null, null];
    if (this.now.scooty) return this.far() < 0.2 ? [{ id: "ride", text: "Get on the scooty" }, null] : [null, null];
    return super.options(view);
  }
  press(id: string, view: View) {
    const lift = this.campus?.riding(this.campus.local(this)); if (id.startsWith("floor:")) { const to = Number(id.slice(6)); if (!lift || lift.y !== lift.to || to === lift.y || !STOREYS[to]) return false; lift.to = to; return true; }
    if (!this.options(view).some((o) => o?.id === id && !o.off)) return false;
    if (this.act) return this.act.press(id);
    if (this.festival && id !== "first" && id !== "second") return this.festival.press(id);
    switch (id) {
      case "first": case "second": { const f = this.answer; this.answer = null; this.replies = null; f?.(id === "first"); return true; }
      case "up": case "downstairs": { const c = this.campus!; c.climb = { t: 0, from: c.floor, to: c.floor + (id === "up" ? 1 : -1) }; this.energy = Math.max(0, this.energy - 4); return true; }
      case "talk": { const a = this.life!.near(); if (a) this.life!.talk(a); return true; }
      case "hit": { const a = this.life!.near(); if (a) this.life!.hit(a); return true; }
      case "swing": case "fruit": case "take": case "flag": return (this.battle ?? this.matter)!.press(id);
      case "punch": case "block": return this.life!.strike(id);
      case "cricket": this.life!.match(); return true;
      case "shot": case "big": case "bowl": case "slow": return this.life!.cricket.press(id);
      case "leave": this.nextStage(); return true;
      case "call": this.campus!.call(this.campus!.local(this)); return true;
      case "throw": this.holding = false; this.ball = { x: this.x + Math.cos(this.yaw) * 0.03, z: this.z + Math.sin(this.yaw) * 0.03, y: 0.05 }; this.heading = this.yaw; this.air = { dx: Math.cos(this.yaw) * 0.75, dz: Math.sin(this.yaw) * 0.75, left: 1.3, up: 0.3 }; return true;
      case "pet": { const o = this.options(view)[1]!.text.slice(4); this.energy = Math.min(100, this.energy + 10); this.say(o === "Nora" ? "Nora leans on your leg." : "Simba rolls over for more.", 3); return true; }
      case "ride": this.mode = "scooty"; this.speed = 0; this.x = this.scooters[0].x; this.z = this.scooters[0].z; this.heading = this.yaw = this.scooters[0].heading; this.trail.length = 0; this.scooters[0].on = ["", this.tale.pillion ?? "Krish"]; if (!this.matter && !this.tale.pillion) this.scooters[1].on = ["Anand", "Vedant"]; for (const a of this.cast) if (this.scooters.some((s) => s.on.includes(a.name))) a.pose = 1; this.talk = null; this.replan = 0; if (this.matter) this.matter.ride(); else if (!this.shout(PILLION.start)) this.say(`Krish: ${BACKSEAT.start}`, 3); return true;
    }
    return super.press(id, view);
  }
  hud(view: View): Hud {
    const h = super.hud(view); if (this.doing) { h.far = ""; h.riding = ""; h.deadline = this.campus && !this.task ? this.deadline : 0; } if (this.act) { this.act.hud(h); return h; }
    const life = this.life, fest = this.festival; if (fest) { const [a, b] = fest.task() ?? ["Ganpati at Siddhivinayak", ""]; h.task = a; h.far = b; h.big = fest.word; h.meter = fest.step === "aarti" ? "beat" : ""; return h; }
    if (this.campus && life && this.mode === "cricket") {
      const k = life.cricket, side = k.batting ? 0 : 1, score = (i: number) => `${k.runs[i]}/${k.wickets[i]}`; h.task = k.batting ? `You are batting: ${score(0)}` : `They are batting: ${score(1)}`; h.far = `Ball ${Math.min(6, k.balls + (k.phase === "after" ? 0 : 1))} of 6${k.innings ? `, ${side ? "they" : "you"} need ${Math.max(0, k.target - k.runs[side])}` : ""}`; h.riding = k.log.join(" "); h.big = k.text;
      h.meter = k.batting ? (k.phase === "fly" || k.phase === "run" ? "bat" : "") : k.phase === "ready" ? "bowl" : "";
    } else if (life?.fight) { const f = life.fight; h.task = "Fight!"; h.far = f.phase === "on" ? (f.warn ? "Block now!" : f.stun ? "Hit now!" : "") : ""; h.duel = { name: f.foe.name.split(" ")[0], mine: f.mine, theirs: f.theirs, warn: f.warn }; }
    else if (life?.race) { h.task = `Race with ${life.runner.name}`; h.far = `Round ${life.lap} of 2`; h.riding = life.race.count > 0 ? "Hold Run" : life.leading ? "You are first" : "You are second"; h.big = life.race.count > 0 ? String(Math.min(3, Math.ceil(life.race.count))) : life.race.count > -0.9 ? "Go!" : ""; }
    else if (this.campus && this.side === "talk") { h.task = `Talking to ${this.talk?.who ?? "a friend"}`; h.far = ""; }
    else if (this.campus && this.mode === "walk") {
      const c = this.campus, p = c.local(this), car = c.riding(p), r = c.roomAt(p); h.task = this.free ? (this.task === VISITS.length + 1 ? "Play cricket with the boys" : "Free time") : this.task ? VISITS[this.task - 1].task : `Go to class: ${STOREYS[MY_CLASS.floor].rooms[MY_CLASS.room].name}`; h.far = this.free ? (this.task === VISITS.length + 1 ? "Outside, in the garden" : "Talk, race, or leave by the gate") : STOREYS[this.goal.floor].name;
      h.riding = this.indoors ? `You are ${car || c.climb ? (car ? "in the lift" : "on the stairs") : r < 0 ? `on the ${STOREYS[c.floor].name.toLowerCase()}` : `in ${STOREYS[c.floor].rooms[r].name}`}` : ""; if (car) h.lift = { names: STOREYS.map((s) => s.short), at: c.floor, to: car.to };
    } else if (this.campus && this.task && !this.free) { h.task = VISITS[this.task - 1].task; h.far = STOREYS[this.goal.floor].rooms[this.goal.room].name; }
    else if (this.doing?.kind === "study") { h.task = "Study with Rishiraj"; h.far = `Question ${Math.min(this.asked + 1, QUIZ)} of ${QUIZ}, ${this.right} right`; }
    else if (this.doing?.kind === "chai") h.task = "Chill with Krish, Anand and Vedant";
    else if (this.doing?.kind === "fetch") { h.task = this.thief ? "Catch Simba!" : "Play with Nora and Simba"; h.far = `${this.fetched} of ${this.doing.throws} throws`; }
    else if (this.now.scooty) { h.task = this.mode === "scooty" ? this.now.task ?? `Ride to ${this.work.name}` : "Go to the scooty"; h.far = metres(this.far()); h.riding = this.mode === "scooty" ? `${Math.round(this.pace * 36)} km/h` : ""; }
    this.matter?.hud(h); this.battle?.hud(h); return h;
  }
}
