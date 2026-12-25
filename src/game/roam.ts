import { ERRAND, TOUR } from "../data/bungalow";
import { COLONY_MENU, DIARY, PLACES_OF_MINE, PRESENTS, type Menu } from "../data/goregaon";
import { CHEER, COACH, COME, DJ, SCENES, TALK, THANKS, TRAINER } from "../data/role";
import { place } from "../sim/scenarios";
import { Company, ROOM } from "./company";
import { GATE, HOUSE } from "./house";
import { Journey, type Actor, type Hud, type Input, type Option, type View } from "./journey";
import { readTime, YOU, type Beat, type Line, type Pick } from "./lines";
import { CARROM, COURT, FOOD, TENNIS, TERRACE, type Lot, type Spot } from "./lots";
import { Board, Dance, Gym, Rally, Swim, type Sport } from "./sports";
import type { Point, Town } from "./town";

/** Somewhere to go, as it is in the phone. */
export type Dest = Point & { id: string; name: string; note: string; group: string };
/** What stays from one day to the next. */
export type Memory = { money: number; hearts: number; fitness: number; day: number; diary: string[]; bag: string[]; errand: boolean };
export const NEW_LIFE: Memory = { money: 5000, hearts: 10, fitness: 0, day: 1, diary: [], bag: [], errand: false };
const PRIZE = 200, LOVE = 60;

/** One's own life in Mumbai: the bungalow, the colony, the club, friends who come along, and Bot. Nothing has to be done, and there is no clock. */
export class Roam extends Journey {
  /** The jalebi for Mummy. */ stage: "dogs" | "ask" | "stall" | "back" | "free" = "dogs"; aim: Dest | null = null; readonly places: Dest[]; readonly memory: Memory; readonly company: Company; readonly visited = new Set<string>(); private readonly stall: Point;
  sport: Sport | null = null; private again: (() => Sport) | null = null; private spotBack: Point | null = null; private cheered = false; /** The card with the food of a place. */ menu: { title: string; kitchens: Menu[]; lot: Lot; buy: boolean } | null = null;
  private readonly queue: Beat[] = []; private picks: [Pick, Pick] | null = null; private left = 0; private lock = 0; private after: (() => void) | null = null; private chat = 22; private lineAt = 0; private table: { lot: Lot; v: number } | null = null; wins = 0; private dates = 0;
  constructor(town: Town, trainLines: number[], saved?: Partial<Memory> | null, private readonly random: () => number = Math.random) {
    const v = town.villa!, gate = { name: "Ani's Villa", ...v.at(GATE.v, 0.05) }, memory: Memory = { ...NEW_LIFE, ...saved, diary: [...(saved?.diary ?? [])], bag: [...(saved?.bag ?? [])] }; super(town, trainLines, gate, gate, "normal", { time: 9 * 3600, money: memory.money, deadline: 0, quiet: true }); this.memory = memory;
    const from = v.at(GATE.v, 0.16); this.x = from.x; this.z = from.z; this.heading = this.yaw = v.out; this.gates = []; this.stall = this.stands.filter((s) => s.kind === "food" && s.name === "Goregaon").sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
    const college = town.grounds.get("college")!, lots = PLACES_OF_MINE.flatMap((p): Dest[] => { const l = town.lots.find((x) => x.id === p.id); return l ? [{ id: p.id, name: p.name, note: p.note, group: p.group, ...l.gate }] : []; });
    this.places = [{ id: "villa", name: "Ani's Villa", note: "Home. Mummy, Nora and Simba", group: "Mine", ...v.at(GATE.v, 0.12) }, ...lots, { id: "college", name: "VCET college", note: "Vasai. Your college friends are at the gate", group: "Around Mumbai", ...college.gate }, ...TOUR.map((t): Dest => { const [x, z] = place(t.lon, t.lat), k = town.kerb(x, z); return { id: t.name, name: t.name, note: "By the road", group: "Around Mumbai", x: k.x, z: k.z }; })];
    this.company = new Company(this); this.household!.next = () => { if (this.stage === "ask") { this.to("stall"); return ERRAND.ask; } if (this.stage === "back") { this.pay(-ERRAND.gift); this.memory.errand = true; this.to("free"); return ERRAND.thanks; } return null; }; this.to(memory.errand ? "free" : "dogs"); this.path = [this.x, this.z];
  }

  // ---- Where to go ----------------------------------------------------------------------------------------------
  private to(stage: Roam["stage"]) {
    this.stage = stage; const v = this.town.villa!; if (this.aim) return; if (stage !== "free") { this.work = stage === "dogs" ? { name: "the front door", ...v.at(HOUSE.door, 0.5) } : stage === "stall" ? { name: "the stall at Goregaon station", x: this.stall.x, z: this.stall.z } : { name: "Mummy", ...v.at(0.05, 0.83) }; this.byRoad(); } this.replan = 0;
  }
  /** Shows the way to a place, or stops showing it. */
  goTo(id: string) { this.aim = this.places.find((p) => p.id === id) ?? null; if (this.aim) { this.work = { name: this.aim.name, x: this.aim.x, z: this.aim.z }; this.byRoad(); if (this.far() < 0.2 && this.mode === "walk") { this.say(`You are at ${this.aim.name} already.`, 4); this.aim = null; } else this.say(`Follow the dots to ${this.aim.name}.`, 4); } if (!this.aim) this.to(this.stage); this.replan = 0; }
  get lot(): Lot | null { return this.town.lots.find((l) => Math.abs(l.from.x - this.x) < 4 && Math.abs(l.from.z - this.z) < 4 && l.on(this, 0.03)) ?? null; }
  get quietGoal() { return !this.aim && this.stage === "free"; }
  protected newWay() { this.byRoad(); }
  protected arrive() { const a = this.aim; if (!a) return; this.aim = null; this.visited.add(a.id); this.noises.push("coin"); const lot = this.town.lots.find((l) => l.id === a.id); this.say(lot ? `${a.name}. Go in, and look for the yellow rings.` : `You are at ${a.name}.`, 6); this.to(this.stage); }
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
    super.more(dt, input); this.memory.money = this.money; this.lock -= dt; if (this.stage === "dogs" && this.household!.greeted && Math.hypot(this.work.x - this.x, this.work.z - this.z) < 0.45 && !this.aim) { this.to("ask"); this.say("Nora and Simba missed you! Mummy is resting inside. Go and say hello.", 7); }
    const playing = this.sport ? this.opponents : this.table ? this.company.party.filter((a) => a.pose === 3) : []; this.company.update(dt, playing); if (this.sport) { this.sport.update(dt, input); if (this.sport.over && !this.cheered) this.finished(); return; }
    if (this.table && this.mode === "walk" && Math.hypot(input.x, input.y) > 0.3) this.stand(); if (this.lot?.wet(this) && this.mode === "walk") this.arms = this.pace ? [this.stride * 40, this.stride * 40 + Math.PI] : [1.3, 1.3]; else if (this.arms && !this.sport) this.arms = null;
    if (this.talk) { this.left -= dt; const who = this.company.people.get(this.talk.who); if (who && this.mode === "act" && !this.sitting) this.heading += Math.atan2(Math.sin(Math.atan2(who.z - this.z, who.x - this.x) - this.heading), Math.cos(Math.atan2(who.z - this.z, who.x - this.x) - this.heading)) * Math.min(1, dt * 5); if (this.left < 0 && (!this.speaking || this.left < -6)) this.next(); return; }
    // Whoever is with the player says something now and then.
    const p = this.company.party; if (p.length && (this.chat -= dt) < 0 && !this.news && !this.meme) { this.chat = 32 + this.random() * 25; const a = p[Math.floor(this.random() * p.length)], l = TALK[a.name]; this.aloud(l[this.lineAt++ % l.length]); }
  }
  private aloud(l: Line) { this.say(`${l.who}: ${l.say}`, 5.5); this.voice = l; }
  pay(n: number) { this.money = Math.max(0, this.money - n); this.memory.money = this.money; this.noises.push("coin"); }
  private love(n: number) { this.memory.hearts = Math.max(0, Math.min(100, this.memory.hearts + n)); }
  /** Something for the diary. The first time counts. */
  private wrote(id: string) { if (this.memory.diary.includes(id)) return; this.memory.diary.push(id); this.noises.push("coin"); this.say(`In your diary: ${DIARY.find((d) => d[0] === id)![1]}`, 5); }

  // ---- Talking --------------------------------------------------------------------------------------------------
  private tell(beats: Beat[], after?: () => void) { this.queue.splice(0, this.queue.length, ...beats); this.after = after ?? null; this.mode = "act"; this.pace = 0; this.news = ""; this.meme = null; this.next(); }
  private next() {
    const b = this.queue.shift(); this.lock = 0.35; this.picks = null; if (!b) { this.talk = null; this.mode = "walk"; const f = this.after; this.after = null; f?.(); this.replan = 0; return; }
    const l = "ask" in b ? b.ask : b; if ("ask" in b) { this.picks = b.picks; this.left = Infinity; } else this.left = readTime(l); this.talk = { who: l.who, text: l.say, en: l.en }; this.voice = l;
  }
  private chosen(p: Pick) { if (p.m) this.love(p.m[0]); if (p.mark) this.after = this.marks[p.mark] ?? null; this.queue.unshift({ who: YOU, say: p.say, en: p.en, hi: p.hi }, ...(p.then ?? [])); this.next(); }
  private marks: Record<string, () => void> = {};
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
  get canCall() { return this.mode === "walk" || this.mode === "drive"; }
  call(name: string) { if (this.company.with(name)) { this.company.leave(name); this.say(`${name} went home.`, 4); } else if (this.company.call(name)) this.say(this.company.with(name) ? `${name} comes along.` : `${name}: Paanch minute, auto mein hoon!`, 4); else this.say(`${ROOM} people are with you already. Somebody has to go home first.`, 5); }
  /** A present out of the bag. */
  give(item: string) { const i = this.memory.bag.indexOf(item); if (i < 0 || !this.nearBot || this.mode !== "walk") return false; this.memory.bag.splice(i, 1); this.love(PRESENTS[item] ?? 5); const flower = item in PRESENTS && Object.keys(PRESENTS).indexOf(item) < 4; this.tell([THANKS[flower ? 0 : 1]], () => this.wrote(flower ? "flowers" : "gift")); return true; }
  get nearBot() { return this.company.near("Bot", 0.3); }
  endDay() { if (this.sport) this.leaveSport(); this.finish(true); this.stars = 1 + (this.memory.diary.length >= 5 ? 1 : 0) + (this.memory.diary.length >= 10 ? 1 : 0); this.memory.day++; }

  // ---- Food and shops -------------------------------------------------------------------------------------------
  private open(l: Lot) { this.menu = { title: l.kind === "colony" ? "Ramesh Fast Food" : l.info.name, kitchens: l.kind === "colony" ? COLONY_MENU : l.info.menu!, lot: l, buy: l.kind === "shop" }; this.pace = 0; }
  close() { this.menu = null; }
  order(name: string) {
    const m = this.menu, d = m?.kitchens.flatMap((k) => k.dishes).find((x) => x.name === name); if (!m || !d) return false; const guests = m.buy ? 1 : 1 + this.company.party.length, cost = d.price * guests; if (this.money < cost) return false; this.pay(cost);
    if (m.buy) { this.memory.bag.push(d.name); this.say(`${d.name} in your bag.${this.nearBot ? " Now give it to Bot." : ""}`, 5); return true; }
    this.menu = null; this.energy = 100; const l = m.lot; if (l.kind === "eat" || l.kind === "cafe" || l.kind === "club") this.sit(l); const date = this.company.with("Bot") && (l.kind === "cafe" || l.kind === "club"); this.say(guests > 1 ? `${d.name} for ${guests}, ₹${cost}.` : `${d.name}. So good.`, 5); if (!date) { this.fun("food"); return true; }
    this.tell(this.dates++ % 2 ? SCENES.cafe2 : SCENES.cafe, () => { this.love(4); this.wrote("cafe"); }); return true;
  }
  /** Everybody around one table. */
  private sit(l: Lot) {
    const club = l.kind === "club", me = l.local(this), vs = club ? FOOD.tables : TERRACE.v, v = vs.reduce((a, b) => (Math.abs(b - me.v) < Math.abs(a - me.v) ? b : a)), u = club ? FOOD.tableU : TERRACE.u, seat = (i: number) => { const a = [Math.PI, 0, Math.PI / 2, -Math.PI / 2, Math.PI * 0.75][i]; return { ...l.at(v + Math.cos(a) * 0.042, u + Math.sin(a) * 0.042), heading: l.angle + a + Math.PI }; };
    const { x, z, heading } = seat(0); this.spotBack = l.at(v, u + (club ? 0.12 : 0.1)); Object.assign(this, { x, z, heading, yaw: l.out, sitting: true, pace: 0 }); this.company.party.forEach((a, i) => Object.assign(a, seat(i + 1), { pose: 3, pace: 0, y: 0 })); this.table = { lot: l, v };
  }
  private stand() { if (this.spotBack) Object.assign(this, this.spotBack); this.sitting = false; this.table = null; this.spotBack = null; for (const a of this.company.party) a.pose = 0; this.company.gather(); }

  // ---- Games ----------------------------------------------------------------------------------------------------
  private opponents: Actor[] = [];
  private play(l: Lot, s: Spot) {
    const [id, n] = s.id.split(":"), i = Number(n) || 0, c = this.company, first = c.party[0] ?? c.people.get("Coach Rane")!, back = { x: this.x, z: this.z }; let make: (() => Sport) | null = null, who: Actor[] = [];
    if (id === "swim") { who = [...c.party, ...c.guests.slice(-4)].slice(0, 4); make = () => new Swim(this, l, who, this.random); this.aloud(COACH); } else if (id === "tennis") { who = [first]; make = () => new Rally(this, l, "tennis", TENNIS.v[i], TENNIS.u, first, this.random); } else if (id === "badminton") { who = [first]; make = () => new Rally(this, l, "badminton", COURT.v[i], COURT.u, first, this.random); } else if (id === "play") { who = [first]; make = () => new Rally(this, l, "badminton", 0.45, 0.62, first, this.random); }
    else if (id === "carrom") { who = [first]; make = () => new Board(this, l, CARROM.v, CARROM.u[i], first, this.random); } else if (id === "dance") { make = () => new Dance(this, l, 0.99, 1.98, this.random); this.aloud(DJ); } else if (id === "bench" || id === "mill" || id === "rack") { make = () => new Gym(this, l, id); this.aloud(TRAINER); }
    if (!make) return; this.opponents = who; this.spotBack = back; this.again = make; this.start();
  }
  /** From the gym. It helps in the pool. */ get fitness() { return this.memory.fitness; }
  private start() { this.cheered = false; this.mode = "sport"; this.fallen = this.sitting = false; this.lean = 0; this.arms = null; this.ball = null; this.meme = null; this.sport = this.again!(); this.sport.begin(); this.lock = 0.4; }
  private finished() {
    this.cheered = true; this.lock = 0.9; const s = this.sport!, won = s.over!.won; if (won) { this.wins++; this.noises.push("coin"); if (s.kind === "gym") { this.memory.fitness = Math.min(20, this.memory.fitness + 1); this.wrote("gym"); } else { this.pay(-PRIZE); this.wrote(s.kind === "rally" ? s.id : s.kind); } }
    if (this.company.with("Bot") && s.kind !== "gym") { this.love(won ? 3 : 1); this.voice = won ? CHEER.win : CHEER.lose; } this.energy = Math.max(20, this.energy - 12);
  }
  leaveSport() { this.sport = null; this.again = null; Object.assign(this, { mode: "walk", arms: null, lean: 0, fallen: false, sitting: false, ball: null, pace: 0 }); if (this.spotBack) Object.assign(this, this.spotBack); this.spotBack = null; this.company.tidy(this.opponents); this.opponents = []; this.replan = 0; }
  camera() { const s = this.sport?.camera(); if (s) return s; if (this.table && this.mode === "act") { const { lot, v } = this.table, club = lot.kind === "club", u = club ? FOOD.tableU : TERRACE.u; return { from: { ...lot.at(v + 0.03, u - 0.2), y: 0.115 }, to: { ...lot.at(v, u), y: 0.018 } }; } return null; }

  // ---- The two buttons ------------------------------------------------------------------------------------------
  options(view: View): [Option | null, Option | null] {
    if (this.mode === "over" || this.menu) return [null, null]; if (this.sport) return this.sport.over ? (this.lock > 0 ? [null, null] : [{ id: "again", text: "Play again" }, { id: "enough", text: "That is enough" }]) : this.sport.options();
    if (this.talk && this.mode === "act") { if (this.lock > 0) return [null, null]; const p = this.picks; return p ? [{ id: "first", text: p[0].say, note: p[0].en }, { id: "second", text: p[1].say, note: p[1].en }] : [{ id: "next", text: "Next" }, null]; }
    const base = super.options(view); if (this.mode !== "walk") return base; const out: Option[] = [], l = this.lot, s = l?.near(this), meet = this.meeting; if (this.table) out.push({ id: "stand", text: "Get up" });
    if (meet) out.push({ id: "meet", text: meet === "mummy" ? "Introduce Bot to Mummy" : `Introduce Bot to the ${meet === "gang" ? "gang" : "college friends"}` }); if (this.stage === "stall" && Math.hypot(this.x - this.stall.x, this.z - this.stall.z) < 0.24) out.push({ id: "jalebi", text: `Buy hot jalebi, ₹${ERRAND.price}` });
    if (this.memory.hearts >= LOVE && !this.memory.diary.includes("heart") && this.company.with("Bot") && this.nearBot && (l?.kind === "beach" || l?.kind === "cafe")) out.push({ id: "heart", text: "Tell Bot what you feel" });
    if (s && !this.table) { const [id] = s.id.split(":"), text = { eat: l!.kind === "beach" ? "Bhel stall" : "See the menu", buy: `Look at the ${l!.id === "flowers" ? "flowers" : "gifts"}`, swim: "Swimming race", tennis: "Play table tennis", badminton: "Play badminton", play: "Play badminton", carrom: "Play carrom", dance: "Hit the dance floor", bench: "Bench press", mill: "Run on the treadmill", rack: "Lift dumbbells", door: this.company.with("Bot") ? "" : "Ring Bot's bell", pray: "Ring the bell", film: "Do a take", sit: "Sit by the sea" }[id]; if (text) out.push({ id: "spot", text }); }
    const a = this.company.closest(); if (a && !this.table && !(a.name === "Bot" && s?.id === "door")) out.push({ id: "friend", text: `Talk to ${a.name}` }); const gift = this.memory.bag.at(-1); if (gift && this.nearBot) out.splice(Math.min(1, out.length), 0, { id: "gift", text: `Give Bot: ${gift}` });
    const [m, n] = base; out.splice(m?.id === "mount" || m?.id === "mummy" ? (meet === "mummy" ? 1 : 0) : out.length, 0, ...[m, n].filter((o): o is Option => !!o)); return [out[0] ?? null, out[1] ?? null];
  }
  press(id: string, view: View): boolean {
    if (this.sport && !this.sport.over) return this.sport.press(id); const o = this.options(view).find((q) => q?.id === id); if (!o) return false; const l = this.lot;
    switch (id) {
      case "again": this.start(); return true; case "enough": this.leaveSport(); return true; case "next": this.next(); return true; case "first": case "second": this.chosen(this.picks![id === "first" ? 0 : 1]); return true; case "stand": this.stand(); return true;
      case "friend": this.meet(this.company.closest()!); return true; case "gift": return this.give(this.memory.bag.at(-1)!);
      case "jalebi": this.pay(ERRAND.price); this.fun("food", true); this.to("back"); this.say("Half a kilo of jalebi, still hot. Home, before it gets cold!", 6); return true;
      case "meet": { const m = this.meeting!; this.tell(SCENES[m], () => { this.love(6); this.wrote(m); }); return true; }
      case "heart": this.tell(SCENES.heart, () => { this.love(100); this.wrote("heart"); this.noises.push("dhol"); }); return true;
      case "spot": {
        const s = l!.near(this)!; if (s.id === "eat" || s.id === "buy") this.open(l!); else if (s.id === "door") this.tell(SCENES.hello, () => { this.company.join("Bot"); this.wrote("bot"); }); else if (s.id === "pray") { this.noises.push("bell"); this.energy = 100; this.say("The bell rings. For a moment the whole city is quiet.", 5); } else if (s.id === "film") { this.noises.push("paper"); this.fun("win", true); if (!this.meme) this.say("Lights, camera, action! One take. Everybody claps.", 5); }
        else if (s.id === "sit") { if (this.company.with("Bot")) this.tell(SCENES.beach, () => { this.love(5); this.wrote("beach"); }); else { this.energy = 100; this.say("Waves, and nothing else. Next time, bring Bot.", 5); } } else this.play(l!, s); return true;
      }
    }
    return super.press(id, view);
  }
  hud(view: View): Hud {
    const h = super.hud(view), go = this.mode === "drive" ? "Drive" : "Walk", c = this.company; if (this.sport) { h.riding = ""; this.sport.hud(h); if (this.sport.over) { h.task = this.sport.over.text; h.far = this.sport.over.won ? (this.sport.kind === "gym" ? "You are stronger now" : `₹${PRIZE} for the winner`) : "Next time"; h.big = this.sport.over.won ? "You won!" : "So close!"; h.meter = ""; } return h; }
    if (this.mode === "walk" || this.mode === "drive" || this.mode === "act") h.task = this.aim ? `${go} to ${this.aim.name}` : this.stage === "dogs" ? "Your dogs are waiting at the door" : this.stage === "ask" ? "Say hello to Mummy" : this.stage === "stall" ? (this.mode === "walk" && this.town.villa!.onPlot(this) ? "Take anything from the garage" : `${go} to the jalebi stall`) : this.stage === "back" ? "Bring Mummy the hot jalebi" : this.lot ? this.lot.info.name : "Your day. Open the phone and pick a place";
    if (this.quietGoal || this.mode === "act") h.far = ""; const auto = c.byAuto; if (this.mode === "drive" && c.party.length) { const on = c.party.filter((a) => !auto.includes(a)).map((a) => a.name); h.riding = `${h.riding} · with ${on.join(", ")}${auto.length ? `, ${auto.map((a) => a.name).join(", ")} by auto` : ""}`; } return h;
  }
}
