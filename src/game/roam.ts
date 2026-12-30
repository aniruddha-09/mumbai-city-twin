import { SPECS } from "../data/garage";
import { TOUR } from "../data/bungalow";
import { COLONY_MENU, DIARY, PLACES_OF_MINE, PRESENTS, type Menu } from "../data/goregaon";
import { PAGES } from "../data/insta";
import { CHEER, COACH, COME, DJ, JOIN, LIFEGUARD, SCENES, TALK, THANKS, TRAINER } from "../data/role";
import { place } from "../sim/scenarios";
import { Bada } from "./bada";
import { Company, ROOM } from "./company";
import { GATE } from "./house";
import { tagsOf, type Shot } from "./insta";
import { Journey, type Actor, type Hud, type Input, type Option, type View } from "./journey";
import { readTime, YOU, type Beat, type Line, type Pick } from "./lines";
import { CARROM, COURT, HEART, TABLES, TENNIS, VOLLEY, type Lot, type Spot } from "./lots";
import { SLIDES } from "./slides";
import { Balloons, Board, Dance, Gym, Rally, SlideRide, Swim, Tubes, Waves, type Sport } from "./sports";
import type { Point, Town } from "./town";
import { NewYear } from "./newyear";
import { coat, type Together } from "./together";
import { RING, Vows } from "./wedding";

/** Somewhere to go, as it is in the phone. */
export type Dest = Point & { id: string; name: string; note: string; group: string };
/** What stays from one day to the next. */
export type Memory = { money: number; hearts: number; fitness: number; day: number; diary: string[]; bag: string[]; /** How far it is with the ring and the wedding. */ vow: string[] };
export const NEW_LIFE: Memory = { money: 5000, hearts: 10, fitness: 0, day: 1, diary: [], bag: [], vow: [] };
const PRIZE = 200, LOVE = 60;

/** One's own life in Mumbai: the bungalow, the colony, the club, the beach, the waterpark, whoever comes along, and Bot. Nothing has to be done, and there is no clock. */
export class Roam extends Journey {
  aim: Dest | null = null; readonly places: Dest[]; readonly memory: Memory; readonly company: Company; readonly vows: Vows; readonly eve = new NewYear(this); /** The house in Film City. */ readonly bada: Bada; /** Came into the room of somebody else by link. */ guest = false; /** Real friends in the same city. */ together: Together | null = null; readonly visited = new Set<string>();
  sport: Sport | null = null; private again: (() => Sport) | null = null; private spotBack: Point | null = null; private cheered = false; /** The card with the food of a place. */ menu: { title: string; kitchens: Menu[]; lot: Lot; buy: boolean } | null = null;
  private readonly queue: Beat[] = []; private picks: [Pick, Pick] | null = null; private left = 0; private lock = 0; private after: (() => void) | null = null; private chat = 45; private lineAt = 0; private table: { lot: Lot; v: number } | null = null; wins = 0; private dates = 0; /** Everybody holds still for a photo. */ private shot = 0;
  constructor(town: Town, trainLines: number[], saved?: Partial<Memory> | null, private random: () => number = Math.random) {
    const v = town.villa!, gate = { name: "Ani's Villa", ...v.at(GATE.v, 0.05) }, memory: Memory = { ...NEW_LIFE, ...saved, diary: [...(saved?.diary ?? [])], bag: [...(saved?.bag ?? [])], vow: [...(saved?.vow ?? [])] }; super(town, trainLines, gate, gate, "normal", { time: 9 * 3600, money: memory.money, deadline: 0, quiet: true }); this.memory = memory;
    const from = v.at(GATE.v, 0.16); this.x = from.x; this.z = from.z; this.heading = this.yaw = v.out; this.gates = [];
    const college = town.grounds.get("college")!, lots = PLACES_OF_MINE.flatMap((p): Dest[] => { const l = town.lots.find((x) => x.id === p.id); return l ? [{ id: p.id, name: p.name, note: p.note, group: p.group, ...l.gate }] : []; });
    this.places = [{ id: "villa", name: "Ani's Villa", note: "Home. Mummy, Nora and Simba", group: "Mine", ...v.at(GATE.v, 0.12) }, ...lots, { id: "college", name: "VCET college", note: "Vasai. Your college friends are at the gate", group: "Around Mumbai", ...college.gate }, ...TOUR.map((t): Dest => { const [x, z] = place(t.lon, t.lat), k = town.kerb(x, z); return { id: t.name, name: t.name, note: "By the road", group: "Around Mumbai", x: k.x, z: k.z }; })];
    this.company = new Company(this, this.memory.vow.includes("married")); this.vows = new Vows(this); this.bada = new Bada(this, random); this.company.gate = (i) => this.bada.waiting(i); this.path = [this.x, this.z];
  }

  // ---- Where to go ----------------------------------------------------------------------------------------------
  /** Shows the way to a place, or stops showing it. */
  goTo(id: string) { this.aim = this.places.find((p) => p.id === id) ?? null; if (this.aim) { this.work = { name: this.aim.name, x: this.aim.x, z: this.aim.z }; this.byRoad(); if (this.far() < 0.2 && this.mode === "walk") { this.say(`You are at ${this.aim.name} already.`, 4); this.aim = null; } else this.say(`Follow the dots to ${this.aim.name}.`, 4); } this.replan = 0; }
  protected move(to: Point): Point { const p = super.move(to); return this.bada?.stops(p) ? { x: this.x, z: this.z } : p; }
  get lot(): Lot | null { return this.town.lots.find((l) => Math.abs(l.from.x - this.x) < l.reach && Math.abs(l.from.z - this.z) < l.reach && l.on(this, 0.03)) ?? null; }
  get dressed() { return !!this.vows?.dressed; }
  get hour() { return this.vows?.hour ?? this.eve?.hour ?? null; }
  get quietGoal() { return !this.aim; }
  protected newWay() { this.byRoad(); }
  protected arrive() { const a = this.aim; if (!a) return; this.aim = null; this.visited.add(a.id); this.noises.push("coin"); const lot = this.town.lots.find((l) => l.id === a.id); this.say(lot ? `${a.name}. Go in, and look for the yellow rings.` : `You are at ${a.name}.`, 6); this.replan = 0; if (this.company.with("Mummy")) this.wrote("family"); }
  protected findPath() {
    if (!this.company || this.quietGoal) { this.path = [this.x, this.z]; return; } const l = this.lot; if (!l || !l.on(this, -0.02)) { super.findPath(); return; }
    // First out of the gate of the place one is in.
    const me = { x: this.x, z: this.z }, out = l.way(me, l.gate); Object.assign(this, l.gate); super.findPath(); const rest = this.path; Object.assign(this, me); this.path = [...out.flatMap((p) => [p.x, p.z]), ...rest.slice(2)];
  }
  protected level() { const l = this.lot; return l?.wet(this) ? -0.026 : super.level(); }
  get atHome() { return super.atHome || !!this.lot?.inside(this); }
  protected get busy() { return super.busy || !!this.sport || !!this.menu; }

  // ---- Every frame ----------------------------------------------------------------------------------------------
  protected more(dt: number, input: Input) {
    super.more(dt, input); this.memory.money = this.money; this.lock -= dt; this.together?.update(dt); this.eve.update(dt); this.bada.update(dt); if (this.together?.seat) { this.company.update(dt, []); return; }
    const playing = this.sport ? this.opponents : this.table ? this.company.party.filter((a) => a.pose === 3) : []; if (this.vows.stage) playing.push(this.company.bot); if (this.eve.on) playing.push(...this.company.party); this.company.update(dt, playing); if (this.mode === "drive" && this.together) { const w = this.wheels!, on = [...this.together.friends.values()].filter((f) => f.to.m === "hide" && Math.hypot(f.x - this.x, f.z - this.z) < 0.15); if (on.length && w.on.length < 2) w.on = [w.on[0] ?? "", coat(on[0])]; } if (this.sport) { this.sport.update(dt, input); if (this.sport.over && !this.cheered) this.finished(); this.vows.update(dt); return; }
    if (this.table && this.mode === "walk" && Math.hypot(input.x, input.y) > 0.3) this.stand(); if (this.lot?.wet(this) && this.mode === "walk") this.arms = this.pace ? [this.stride * 40, this.stride * 40 + Math.PI] : [1.3, 1.3]; else if (this.arms && !this.sport) this.arms = null;
    if (this.shot > 0 && (this.shot -= dt) <= 0) { this.arms = null; this.company.gather(); }
    if (this.talk) { this.left -= dt; const who = this.company.people.get(this.talk.who) ?? this.bada.person(this.talk.who); if (who && this.mode === "act" && !this.sitting) this.heading += Math.atan2(Math.sin(Math.atan2(who.z - this.z, who.x - this.x) - this.heading), Math.cos(Math.atan2(who.z - this.z, who.x - this.x) - this.heading)) * Math.min(1, dt * 5); if (this.left < 0 && (!this.speaking || this.left < -6)) this.next(); this.vows.update(dt); return; }
    this.vows.update(dt); if (this.vows.holds || this.eve.holds || this.bada.holds) { this.mode = "act"; this.pace = 0; return; } if (this.mode === "act" && !this.queue.length) this.mode = "walk";
    // Whoever is with the player says something now and then.
    const p = this.company.party; if (p.length && (this.chat -= dt) < 0 && !this.news && !this.meme) { this.chat = 75 + this.random() * 60; const a = p[Math.floor(this.random() * p.length)], l = TALK[a.name]; this.aloud(l[this.lineAt++ % l.length]); }
  }
  aloud(l: Line) { this.say(`${l.who}: ${l.say}`, 5.5); this.voice = l; }
  pay(n: number) { this.money = Math.max(0, this.money - n); this.memory.money = this.money; this.noises.push("coin"); }
  /** What a photo taken now shows. */
  snap(selfie: boolean): Shot {
    const lot = this.lot, train = this.mode === "train", near = [...this.places].sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0], close = Math.hypot(near.x - this.x, near.z - this.z), here = lot?.info.name ?? (this.atVilla ? "Ani's Villa" : train ? "Mumbai local" : close < 1.2 ? near.name : close < 9 ? `Near ${near.name}` : "Mumbai");
    const kinds: string[] = train ? ["train"] : this.atVilla ? ["villa"] : lot ? [lot.kind === "eat" ? "food" : lot.kind === "hall" ? "club" : lot.kind] : near.id === "college" && close < 1.2 ? ["college"] : []; if (lot?.near(this)?.id === "photo") kinds.unshift("heart");
    const and = [...new Set([...this.company.party.map((a) => a.name), ...this.cast.filter((a) => a.pose !== 1 && Math.hypot(a.x - this.x, a.z - this.z) < 0.3).map((a) => a.name)])].map((n) => (n === "Nora" || n === "Simba" ? "Nora and Simba" : n)).filter((n, i, l) => n in PAGES && l.indexOf(n) === i).slice(0, 5), hour = (this.time / 3600) % 24;
    return { place: here, tags: tagsOf({ kinds, and, ride: this.mode === "drive" ? (SPECS[this.wheels!.kind!].car ? "car" : "bike") : "", hour, selfie }), and, time: this.time, day: this.memory.day, selfie };
  }
  love(n: number) { this.memory.hearts = Math.max(0, Math.min(100, this.memory.hearts + n)); }
  /** Something for the diary. The first time counts. */
  wrote(id: string) { if (this.memory.diary.includes(id)) return; this.memory.diary.push(id); this.noises.push("coin"); this.say(`In your diary: ${DIARY.find((d) => d[0] === id)![1]}`, 5); }

  // ---- Talking --------------------------------------------------------------------------------------------------
  tell(beats: Beat[], after?: () => void) { this.queue.splice(0, this.queue.length, ...beats); this.after = after ?? null; this.mode = "act"; this.pace = 0; this.news = ""; this.meme = null; this.next(); }
  private next() {
    const b = this.queue.shift(); this.lock = 0.35; this.picks = null; if (!b) { this.talk = null; this.mode = "walk"; const f = this.after; this.after = null; f?.(); this.replan = 0; return; }
    const l = "ask" in b ? b.ask : b; if ("ask" in b) { this.picks = b.picks; this.left = Infinity; } else this.left = readTime(l); this.talk = { who: l.who, text: l.say, en: l.en }; this.voice = l;
  }
  private chosen(p: Pick) { if (p.m) this.love(p.m[0]); if (p.mark) this.after = this.marks[p.mark] ?? null; this.queue.unshift({ who: YOU, say: p.say, en: p.en, hi: p.hi }, ...(p.then ?? [])); this.next(); }
  /** Asks whoever stands next to the player to come along. */
  private along(a: Actor) { const yes = { who: YOU, ...COME.yes }; if (!this.company.join(a.name)) { this.say(`${ROOM} people are with you already. Somebody has to go home first.`, 5); return; } if (this.sitting) this.stand(); this.tell([yes, JOIN[a.name]], () => { if (a.name === "Bot") this.wrote("bot"); }); }
  marks: Record<string, () => void> = {};
  private meet(a: Actor) {
    const l = TALK[a.name][this.lineAt++ % TALK[a.name].length], along = this.company.with(a.name); this.marks = { join: () => { if (!this.company.join(a.name)) this.say(`${ROOM} people are with you already. Somebody has to go home first.`, 5); }, leave: () => this.company.leave(a.name) };
    const pick = (p: { say: string; en: string; hi: string }, mark?: string): Pick => ({ ...p, mark }); this.tell([{ ask: l, picks: along ? [pick(COME.stay), pick(COME.home, "leave")] : [pick(COME.yes, "join"), pick(COME.no)] }]);
  }
  /** Who can be introduced to Bot here. */
  private get meeting(): "mummy" | "gang" | "college" | null {
    const c = this.company, done = this.memory.diary; if (!c.with("Bot") || this.mode !== "walk") return null; if (!done.includes("mummy") && this.household!.option()?.id === "mummy") return "mummy";
    if (!done.includes("gang") && c.near("Krish", 0.3) && c.near("Anand", 0.3)) return "gang"; return !done.includes("college") && c.near("Rishiraj", 0.3) && c.near("Keshav", 0.3) ? "college" : null;
  }

  // ---- The phone ------------------------------------------------------------------------------------------------
  get canCall() { return !this.vows.stage && !this.eve.on && (this.mode === "walk" || this.mode === "drive"); }
  call(name: string) { if (this.company.with(name)) { this.company.leave(name); this.say(`${name} went home.`, 4); } else if (this.company.call(name)) this.say(this.company.with(name) ? `${name} comes along.` : `${name}: Paanch minute, auto mein hoon!`, 4); else this.say(`${ROOM} people are with you already. Somebody has to go home first.`, 5); }
  /** A present out of the bag. */
  give(item: string) { const i = this.memory.bag.indexOf(item); if (i < 0 || !this.nearBot || this.mode !== "walk") return false; this.memory.bag.splice(i, 1); this.love(PRESENTS[item] ?? 5); const flower = item in PRESENTS && Object.keys(PRESENTS).indexOf(item) < 4; this.tell([THANKS[flower ? 0 : 1]], () => this.wrote(flower ? "flowers" : "gift")); return true; }
  get nearBot() { return this.company.near("Bot", 0.3); }
  endDay() { if (this.sport) this.leaveSport(); this.finish(true); this.stars = 1 + (this.memory.diary.length >= 5 ? 1 : 0) + (this.memory.diary.length >= 10 ? 1 : 0); this.memory.day++; }

  // ---- Food and shops -------------------------------------------------------------------------------------------
  private open(l: Lot) { this.menu = { title: l.kind === "colony" ? "Ramesh Fast Food" : l.info.name, kitchens: l.kind === "colony" ? COLONY_MENU : l.info.menu!, lot: l, buy: l.kind === "shop" }; this.pace = 0; }
  close() { this.menu = null; }
  order(name: string) {
    const m = this.menu, d = m?.kitchens.flatMap((k) => k.dishes).find((x) => x.name === name); if (!m || !d) return false; if (d.name === RING) { this.menu = null; return this.vows.buy(); } const guests = m.buy ? 1 : 1 + this.company.party.length, cost = d.price * guests; if (this.money < cost) return false; this.pay(cost);
    if (m.buy) { this.memory.bag.push(d.name); this.say(`${d.name} in your bag.${this.nearBot ? " Now give it to Bot." : ""}`, 5); return true; }
    this.menu = null; this.energy = 100; const l = m.lot; const seats = TABLES[l.kind]; if (seats) this.sit(l, seats); const date = this.company.with("Bot") && !!seats; if (this.company.with("Mummy")) this.wrote("family"); this.say(guests > 1 ? `${d.name} for ${guests}, ₹${cost}.` : `${d.name}. So good.`, 5); if (!date) { this.fun("food"); return true; }
    this.tell(l.kind === "beach" ? SCENES.shore : l.kind === "park" ? SCENES.splash : [SCENES.cafe, SCENES.cafe2, SCENES.cafe3][this.dates++ % 3], () => { this.love(l.kind === "beach" ? 6 : 4); this.wrote("cafe"); }); return true;
  }
  /** Everybody around one table. */
  private sit(l: Lot, { v: vs, u, up }: { v: number[]; u: number; up: number }) {
    const me = l.local(this), v = vs.reduce((a, b) => (Math.abs(b - me.v) < Math.abs(a - me.v) ? b : a)), seat = (i: number) => { const a = [Math.PI, 0, Math.PI / 2, -Math.PI / 2, Math.PI * 0.75][i]; return { ...l.at(v + Math.cos(a) * 0.042, u + Math.sin(a) * 0.042), heading: l.angle + a + Math.PI }; };
    const { x, z, heading } = seat(0); this.spotBack = l.at(v, u + up); Object.assign(this, { x, z, heading, yaw: l.out, sitting: true, pace: 0 }); this.company.party.forEach((a, i) => Object.assign(a, seat(i + 1), { pose: 3, pace: 0, y: 0 })); this.table = { lot: l, v };
  }
  private stand() { if (this.spotBack) Object.assign(this, this.spotBack); this.sitting = false; this.table = null; this.spotBack = null; for (const a of this.company.party) a.pose = 0; this.company.gather(); }

  // ---- Games ----------------------------------------------------------------------------------------------------
  private opponents: Actor[] = [];
  private play(l: Lot, s: Spot) {
    const [id, n] = s.id.split(":"), i = Number(n) || 0, c = this.company, first = c.party[0] ?? c.people.get("Coach Rane")!, back = { x: this.x, z: this.z }; let make: (() => Sport) | null = null, who: Actor[] = [];
    if (id === "swim") { who = [...c.party, ...c.guests.slice(-4).filter((a) => !c.with(a.name))].slice(0, 4); make = () => new Swim(this, l, who, this.random); this.aloud(COACH); } else if (id === "tennis") { who = [first]; make = () => new Rally(this, l, "tennis", TENNIS.v[i], TENNIS.u, first, this.random); } else if (id === "badminton") { who = [first]; make = () => new Rally(this, l, "badminton", COURT.v[i], COURT.u, first, this.random); } else if (id === "play") { who = [first]; make = () => new Rally(this, l, "badminton", 0.45, 0.62, first, this.random); }
    else if (id === "carrom") { who = [first]; make = () => new Board(this, l, CARROM.v, CARROM.u[i], first, this.random); } else if (id === "slide") { who = [...c.party]; make = () => new SlideRide(this, l, SLIDES[i], who, this.random); this.aloud(LIFEGUARD); this.wrote("slide"); }
    else if (id === "volley") { who = [first]; make = () => new Rally(this, l, "volley", VOLLEY.v, VOLLEY.u, first, this.random); } else if (id === "balloon" || id === "tubes") { who = [...c.party, ...c.guests.slice(-4).filter((a) => !c.with(a.name))].slice(0, 3); make = () => (id === "balloon" ? new Balloons(this, l, who, this.random) : new Tubes(this, l, who, this.random)); }
    else if (id === "waves") { who = [...c.party]; make = () => new Waves(this, l, who); } else if (id === "rain") { make = () => new Dance(this, l, 1.9, 0.6, this.random, "rain"); }
    else if (id === "dance") { make = () => new Dance(this, l, 0.99, 1.98, this.random); this.aloud(DJ); } else if (id === "bench" || id === "mill" || id === "rack") { make = () => new Gym(this, l, id); this.aloud(TRAINER); }
    if (!make) return; this.opponents = who; this.spotBack = back; this.again = make; this.start();
  }
  /** From the gym. It helps in the pool. */ get fitness() { return this.memory.fitness; }
  /** A game that is not at a yellow ring. */
  begin(make: () => Sport, who: Actor[]) { this.opponents = who; this.spotBack = { x: this.x, z: this.z }; this.again = make; this.start(); }
  /** Gets up from the table, closes the menu. */
  freeHands() { if (this.sport) this.leaveSport(); if (this.sitting) this.stand(); if (this.mode === "drive") { this.wheels!.on = []; this.wheels = null; this.mode = "walk"; } this.menu = null; }
  private start() { this.cheered = false; this.mode = "sport"; this.fallen = this.sitting = false; this.lean = 0; this.arms = null; this.ball = null; this.meme = null; this.sport = this.again!(); this.sport.begin(); this.lock = 0.4; }
  private finished() {
    this.cheered = true; this.lock = 0.9; const s = this.sport!, won = s.over!.won; if (won) { this.wins++; this.noises.push("coin"); if (s.kind === "gym") { this.memory.fitness = Math.min(20, this.memory.fitness + 1); this.wrote("gym"); } else { this.pay(-PRIZE); this.wrote(s.kind === "rally" || s.kind === "dance" ? s.id : s.kind); } }
    if (this.company.with("Bot") && s.kind !== "gym") { this.love(won ? 3 : 1); this.voice = won ? CHEER.win : CHEER.lose; } this.energy = Math.max(20, this.energy - 12);
  }
  /** A game against a real friend, who has the same dice. */
  dared(l: Lot, id: string, random: () => number) { const mates = [...this.company.party]; this.company.party.length = 0; const own = this.random; this.random = random; this.play(l, l.plan.spots.find((s) => s.id === id)!); this.random = own; this.company.party.push(...mates); for (const a of mates) Object.assign(a, l.at(l.local(this).v + 0.3, 1.1)); }
  leaveSport() { this.sport = null; this.again = null; Object.assign(this, { mode: "walk", arms: null, lean: 0, fallen: false, sitting: false, ball: null, pace: 0 }); if (this.spotBack) Object.assign(this, this.spotBack); this.spotBack = null; this.company.tidy(this.opponents); this.opponents = []; this.replan = 0; }
  camera() { const s = this.sport?.camera() ?? this.eve.camera() ?? this.bada.camera() ?? this.vows.camera(); if (s) return s; if (this.table && this.mode === "act") { const { lot, v } = this.table, u = TABLES[lot.kind]!.u; if (lot.kind !== "beach") return { from: { ...lot.at(v + 0.03, u - 0.2), y: 0.115 }, to: { ...lot.at(v, u), y: 0.018 } }; }
    // On the beach the sea, the heart and the dolphins belong into the picture.
    const at = (l: Lot, v: number, u: number, y: number) => ({ ...l.at(v, u), y }); if (this.table?.lot.kind === "beach") { const { lot: l, v } = this.table, u = TABLES.beach!.u; return { from: at(l, v - 0.19, u - 0.24, 0.1), to: at(l, v + 0.36, u + 0.62, 0.05) }; } const l = this.lot;
    return this.shot > 0 && l ? { from: at(l, HEART.v + 0.05, HEART.u - 0.74, 0.1), to: at(l, HEART.v, HEART.u, 0.17) } : null;
  }
  /** Everybody in front of the big heart, with the sea behind. */
  private pose(l: Lot) {
    this.pace = 0; const place = (i: number) => ({ ...l.at(HEART.v + [0.022, -0.022, 0.066, -0.066, 0.11][i], HEART.u - 0.24), heading: l.out + Math.PI, pace: 0 }); Object.assign(this, place(0), { yaw: l.out, arms: [0.3, 2.7] }); [...this.company.party].sort((a, b) => Number(b.name === "Bot") - Number(a.name === "Bot")).forEach((a, i) => Object.assign(a, place(i + 1), { pose: 0, arms: i % 2 ? [2.6, 0.3] : [0.3, 2.7] })); this.shot = 7; this.noises.push("paper");
    const love = this.company.with("Bot"); if (love) this.tell(SCENES.photo, () => { this.shot = 3; this.love(5); this.noises.push("bell"); this.wrote("photo"); }); else this.say("Click! Next time with Bot.", 4);
  }

  // ---- The two buttons ------------------------------------------------------------------------------------------
  options(view: View): [Option | null, Option | null] {
    if (this.mode === "over" || this.menu || (this.shot > 0 && !this.talk)) return [null, null]; if (this.sport) return this.sport.over ? (this.lock > 0 ? [null, null] : this.vows.stage ? [{ id: "enough", text: "Go to Bot" }, null] : this.together?.game ? [{ id: "enough", text: "That is enough" }, null] : [{ id: "again", text: "Play again" }, { id: "enough", text: "That is enough" }]) : this.sport.options();
    if (this.talk && this.mode === "act") { if (this.lock > 0) return [null, null]; const p = this.picks; return p ? [{ id: "first", text: p[0].say, note: p[0].en }, { id: "second", text: p[1].say, note: p[1].en }] : [{ id: "next", text: "Next" }, null]; }
    if (this.together?.seat) return [this.together.options()[0], null]; if (this.vows.holds || this.eve.holds || this.bada.holds) return [null, null]; const base = super.options(view); if (this.mode !== "walk") return base; const out: Option[] = this.table ? [] : [...this.vows.options(), ...(this.together?.options() ?? []), ...this.bada.options()], l = this.lot, s = l?.near(this), meet = this.meeting; if (this.table) out.push({ id: "stand", text: "Get up" });
    if (meet) out.push({ id: "meet", text: meet === "mummy" ? "Introduce Bot to Mummy" : `Introduce Bot to the ${meet === "gang" ? "gang" : "college friends"}` });
    if (this.memory.hearts >= LOVE && !this.memory.diary.includes("heart") && this.company.with("Bot") && this.nearBot && (l?.kind === "beach" || l?.kind === "cafe")) out.push({ id: "heart", text: "Tell Bot what you feel" });
    if (s && !this.table) { const [id] = s.id.split(":"), text = { eat: "See the menu", buy: `Look at the ${l!.id === "flowers" ? "flowers" : "gifts"}`, swim: "Swimming race", tennis: "Play table tennis", badminton: "Play badminton", play: "Play badminton", carrom: "Play carrom", dance: "Hit the dance floor", bench: "Bench press", mill: "Run on the treadmill", rack: "Lift dumbbells", door: this.company.with("Bot") || this.vows.married ? "" : "Ring Bot's bell", pray: "Ring the bell", film: "Do a take", sit: "Sit by the sea", photo: "Take a photo", slide: `Slide: ${SLIDES[Number(s.id.split(":")[1]) || 0].name}`, volley: "Water volleyball", balloon: "Water balloon fight", waves: "Jump the waves", tubes: "Tube race", rain: "Dance in the rain" }[id]; if (text) out.push({ id: "spot", text }); }
    const a = this.company.closest(); if (a && !this.table && !(a.name === "Bot" && s?.id === "door")) { if (!this.company.with(a.name)) out.push({ id: "come", text: `Come with me, ${a.name}` }); out.push({ id: "friend", text: `Talk to ${a.name}` }); } const gift = this.memory.bag.at(-1); if (gift && this.nearBot) out.splice(Math.min(1, out.length), 0, { id: "gift", text: `Give Bot: ${gift}` });
    const rest = base.filter((o): o is Option => !!o && !(a && (o.id === "mummy" || o.id === "guard"))); out.splice(rest[0]?.id === "mount" ? 0 : out.length, 0, ...rest); return [out[0] ?? null, out[1] ?? null];
  }
  press(id: string, view: View): boolean {
    if (this.sport && !this.sport.over) return this.sport.press(id); const o = this.options(view).find((q) => q?.id === id); if (!o) return false; const l = this.lot;
    if (id.startsWith("with:")) return this.together!.press(id); if (id.startsWith("bada:")) return this.bada.press(id); if (id.startsWith("vow:")) return !o.off && this.vows.press(id);
    switch (id) {
      case "again": this.start(); return true; case "enough": this.leaveSport(); if (this.vows.stage === "dance") this.vows.phere(); return true; case "next": this.next(); return true; case "first": case "second": this.chosen(this.picks![id === "first" ? 0 : 1]); return true; case "stand": this.stand(); return true;
      case "friend": this.meet(this.company.closest()!); return true; case "gift": return this.give(this.memory.bag.at(-1)!);
      case "come": this.along(this.company.closest()!); return true;
      case "meet": { const m = this.meeting!; this.tell(SCENES[m], () => { this.love(6); this.wrote(m); }); return true; }
      case "heart": this.tell(SCENES.heart, () => { this.love(100); this.wrote("heart"); this.noises.push("dhol"); }); return true;
      case "spot": {
        const s = l!.near(this)!; if (s.id === "eat" || s.id === "buy") this.open(l!); else if (s.id === "door") this.tell(SCENES.hello, () => { this.company.join("Bot"); this.wrote("bot"); }); else if (s.id === "pray") { this.noises.push("bell"); this.energy = 100; this.say("The bell rings. For a moment the whole city is quiet.", 5); } else if (s.id === "film") { this.noises.push("paper"); this.fun("win", true); if (!this.meme) this.say("Lights, camera, action! One take. Everybody claps.", 5); }
        else if (s.id === "photo") this.pose(l!); else if (s.id === "sit") { if (this.company.with("Bot")) this.tell(SCENES.beach, () => { this.love(5); this.wrote("beach"); }); else { this.energy = 100; this.say("Waves, and nothing else. Next time with Bot.", 5); } } else this.play(l!, s); return true;
      }
    }
    return super.press(id, view);
  }
  hud(view: View): Hud {
    const h = super.hud(view), go = this.mode === "drive" ? "Drive" : "Walk", c = this.company; if (this.sport) { h.riding = ""; this.sport.hud(h); if (this.sport.over) { h.task = this.sport.over.text; h.far = this.sport.over.won ? (this.sport.kind === "gym" ? "You are stronger now" : `₹${PRIZE} for the winner`) : "Next time"; h.big = this.sport.over.won ? "You won!" : "So close!"; h.meter = ""; } return h; }
    if (this.mode === "walk" || this.mode === "drive" || this.mode === "act") h.task = this.aim ? `${go} to ${this.aim.name}` : this.lot ? this.lot.info.name : "Your day, your plan";
    if (this.quietGoal || this.mode === "act") h.far = this.quietGoal && this.mode === "walk" && !this.lot ? "The phone has places and people" : ""; const auto = c.byAuto; if (this.mode === "drive" && c.party.length) { const on = c.party.filter((a) => !auto.includes(a)).map((a) => a.name); h.riding = `${h.riding} · with ${on.join(", ")}${auto.length ? `, ${auto.map((a) => a.name).join(", ")} by auto` : ""}`; } this.bada.hud(h); this.eve.hud(h); this.vows.hud(h); return h;
  }
}
