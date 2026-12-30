import { GATE_GUARD, MATES, mateOf, SAID, SEND, VOICE, type Mate } from "../data/bada";
import { go, turn, type Actor, type Hud, type Option } from "./journey";
import { YOU, type Beat, type Line, type Pick } from "./lines";
import { DOORS, GLASS, HOUSE_SPOTS, SIDES, STAGE, type Lot, type RoomName } from "./lots";
import type { Roam } from "./roam";
import type { Point } from "./town";

type P = { v: number; u: number };
type Mind = { who: Actor; mate: Mate; room: RoomName; spot: number; way: P[]; wait: number; /** How often they fought. */ heat: number; /** Sent home. */ gone: boolean; said: number; told: number };
/** Two people in the middle of the living room, and everybody else around them. */
type Row = { a: Mind; b: Mind; step: "come" | "words" | "push" | "end"; t: number; hit: number; down: Mind | null };
const LONG = 7, AWAY = 900, FEWEST = 4, WATCH: P[] = [{ v: -0.2, u: 1.24 }, { v: 0.3, u: 1.24 }, { v: -0.22, u: 1.44 }, { v: 0.32, u: 1.44 }, { v: -0.12, u: 1.6 }, { v: 0.24, u: 1.6 }];

/** The house of Bada Boss in Film City. Only Ani goes in. The housemates walk about, talk about each other, and fight if somebody carries the tale. Rules only, no drawing. */
export class Bada {
  readonly lot: Lot | null; readonly minds: Mind[] = []; readonly guard: Actor | null = null; /** Who said something, and about whom. */ tale: { by: string; about: string } | null = null; row: Row | null = null; fights = 0;
  private was = false; private soon: { l: Line; left: number }[] = []; private warned = 0;
  constructor(private readonly g: Roam, private readonly random: () => number) {
    const lot = this.lot = g.town.lots.find((l) => l.kind === "house") ?? null; if (!lot) return; const add = (name: string, p: P, look: Actor["look"], heading: number) => { const a: Actor = { name, dog: false, ...lot.at(p.v, p.u), heading, pace: 0, stride: 0, pose: 0, ball: false, look, soft: true, arms: null }; g.cast.push(a); return a; };
    const rooms: [RoomName, number][] = [["living", 0], ["garden", 0], ["living", 1], ["garden", 1], ["kitchen", 0], ["living", 2], ["kitchen", 1], ["bedroom", 0]];
    MATES.forEach((mate, i) => { const [room, spot] = rooms[i], { shirt, trousers, woman } = mate; this.minds.push({ who: add(mate.name, HOUSE_SPOTS[room][spot], { shirt, trousers, woman }, lot.out + i * 1.7), mate, room, spot, way: [], wait: 4 + i * 2.3, heat: 0, gone: false, said: i % 2, told: 0 }); });
    this.guard = add("Guard", { v: 0.13, u: 0.42 }, { shirt: "#2b3a55", trousers: "#1b2433", woman: false }, lot.out + Math.PI);
  }
  /** The player is in the house. */ get inside() { return !!this.lot && this.lot.inside(this.g); }
  /** The player only watches. */ get holds() { return this.row?.step === "push"; }
  get here() { return this.minds.filter((m) => !m.gone); }
  person(name: string) { return this.minds.find((m) => m.mate.name === name && !m.gone)?.who ?? (name === "Guard" ? this.guard : null); }
  /** Whoever stands next to the player. */
  private get next(): Mind | null { let best: Mind | null = null, least = 0.11; for (const m of this.here) { const d = Math.hypot(m.who.x - this.g.x, m.who.z - this.g.z); if (d < least) { least = d; best = m; } } return best; }

  // ---- The door -------------------------------------------------------------------------------------------------
  /** Whether somebody may go there. Friends who came by link stay outside. */
  stops(to: Point) { if (!this.g.guest || !this.lot?.inside(to)) return false; if (this.warned <= 0) { this.warned = 9; this.g.aloud(GATE_GUARD); } return true; }
  /** Where those who came along wait. */
  waiting(i: number) { return this.inside ? { ...this.lot!.at(-0.16 - i * 0.075, 0.38 - (i % 2) * 0.05), heading: this.lot!.out + Math.PI * 0.8 } : null; }

  // ---- The rooms ------------------------------------------------------------------------------------------------
  /** From room to room, always through the living room and its doors. */
  private route(m: Mind, to: P, room: RoomName) { const { v, u } = this.lot!.local(m.who), now: RoomName = u < GLASS ? "garden" : v < SIDES[0] ? "bedroom" : v > SIDES[1] ? "kitchen" : "living", out = room === now ? [] : [...(now === "living" ? [] : [...DOORS[now]].reverse()), ...(room === "living" ? [] : DOORS[room])]; m.way = [...out, to]; m.room = room; }
  private stroll(m: Mind) {
    const room = this.random() < 0.6 ? m.room : (Object.keys(HOUSE_SPOTS) as RoomName[])[Math.floor(this.random() * 4)], free = HOUSE_SPOTS[room].map((_, i) => i).filter((i) => !this.here.some((o) => o.room === room && o.spot === i)); m.wait = 9 + this.random() * 16;
    if (!free.length) return; m.spot = free[Math.floor(this.random() * free.length)]; this.route(m, HOUSE_SPOTS[room][m.spot], room);
  }
  private walk(m: Mind, dt: number, pace: number) { const p = m.way[0], a = m.who; if (!p) { a.pace = 0; return true; } if (go(a, this.lot!.at(p.v, p.u), pace, dt) < 0.006) m.way.shift(); if (!m.way.length) a.pace = 0; return !m.way.length; }
  private look(a: Actor, at: Point, dt: number) { a.heading += turn(Math.atan2(at.z - a.z, at.x - a.x) - a.heading) * Math.min(1, dt * 6); }

  update(dt: number) {
    const { g, lot } = this; if (!lot) return; this.warned -= dt; if (Math.hypot(lot.from.x - g.x, lot.from.z - g.z) > 9) { this.was = false; return; }
    const now = this.inside; if (now && !this.was) this.enter(); if (!now && this.was) this.left(); this.was = now;
    if (this.soon[0] && !g.talk && (this.soon[0].left -= dt) < 0) g.aloud(this.soon.shift()!.l);
    if (this.row) { this.fight(this.row, dt); return; }
    const near = this.next; for (const m of this.minds) {
      if (m.gone) { if (m.who.x < AWAY && this.walk(m, dt, 0.3)) m.who.x = m.who.z = AWAY; continue; }
      if (g.talk?.who === m.mate.name || (m === near && !m.way.length)) { m.who.pace = 0; this.look(m.who, g, dt); continue; } if (g.talk) { this.walk(m, dt, 0.16); continue; }
      if (this.walk(m, dt, 0.16) && (m.wait -= dt) < 0) this.stroll(m); this.habit(m, dt);
    }
  }
  private beat = 0;
  /** What they do with their hands when nobody talks to them. */
  private habit(m: Mind, dt: number) { this.beat += dt / 8; const a = m.who, t = this.beat; if (m.way.length) { a.arms = null; return; } const n = m.mate.name; a.arms = n === "Jumbo" ? [1.3 + Math.sin(t * 5) * 1.1, 1.3 - Math.sin(t * 5) * 1.1] : n === "Vibhu" ? [0.1, 1.75 + Math.sin(t) * 0.1] : n === "Kanta Tai" && m.room === "kitchen" ? [1.05 + Math.sin(t * 7) * 0.2, 0.9] : n === "Shanti" ? [2.9, 2.9] : n === "Zulfi" ? [0.2, 1.4 + Math.sin(t * 1.3) * 0.5] : null; }
  private enter() { const back = this.minds.filter((m) => m.gone); this.soon = this.g.company.party.length ? [{ l: GATE_GUARD, left: 0.2 }, { l: back.length ? VOICE.back : VOICE.hello, left: 6 }] : [{ l: back.length ? VOICE.back : VOICE.hello, left: 0.4 }]; for (const m of back) { m.gone = false; m.heat = 0; m.way = []; m.room = "garden"; const free = HOUSE_SPOTS.garden.findIndex((_, i) => !this.here.some((o) => o !== m && o.room === "garden" && o.spot === i)); m.spot = Math.max(0, free); const p = HOUSE_SPOTS.garden[m.spot]; Object.assign(m.who, this.lot!.at(p.v, p.u)); } }
  private left() { this.soon = []; if (this.row) this.settle(); }

  // ---- Talking --------------------------------------------------------------------------------------------------
  private talk(m: Mind) {
    const { g } = this, tales = m.mate.tales.filter(([n]) => this.here.some((o) => o.mate.name === n)), t = tales[m.told % Math.max(1, tales.length)], l = m.mate.hello[m.said++ % 2], pick = (w: Omit<Pick, "then">, then: Line, mark: string): Pick => ({ ...w, then: [then], mark });
    g.marks = { gossip: () => { m.told++; this.tale = { by: m.mate.name, about: t[0] }; }, chill: () => {} }; g.tell([{ ask: l, picks: [pick(SAID.gossip, t ? t[1] : m.mate.peace, t ? "gossip" : "chill"), pick(SAID.chill, m.mate.hello[m.said % 2], "chill")] }]);
  }
  /** Who somebody would fight with. */
  private rival(m: Mind) { const names = m.mate.tales.map(([n]) => n), i = m.heat % 2, l = [names[i], names[1 - i]].map((n) => this.here.find((o) => o.mate.name === n)); return l[0] ?? l[1] ?? this.here.find((o) => o !== m)!; }
  /** Two of them look for each other, and everybody comes to watch. */
  start(a: string, b: string) {
    const A = this.here.find((m) => m.mate.name === a), B = this.here.find((m) => m.mate.name === b); if (!A || !B || A === B || this.row) return false; this.tale = null; this.row = { a: A, b: B, step: "come", t: 0, hit: 0, down: null }; let i = 0;
    for (const m of this.here) { m.who.arms = null; this.route(m, m === A ? { v: STAGE.v - 0.034, u: STAGE.u } : m === B ? { v: STAGE.v + 0.034, u: STAGE.u } : WATCH[i++], "living"); m.spot = -1; } this.g.noises.push("whistle"); return true;
  }
  private fight(r: Row, dt: number) {
    const { g } = this, { a, b } = r; r.t += dt; let come = true; for (const m of this.here) { const main = m === a || m === b, there = this.walk(m, dt, main ? 0.5 : 0.4); if (main && !there) come = false; if (there) this.look(m.who, m === a ? b.who : m === b ? a.who : this.lot!.at(STAGE.v, STAGE.u), dt); if (there && !main && r.step === "push") m.who.arms = Math.sin(r.t * 5 + m.said) > 0 ? [2.8, 2.6] : [1.4, 1.5]; }
    if (r.step === "come") { if (come || r.t > 14) this.words(r); return; } if (r.step !== "push") return;
    // Pushing and shoving, with cushions. Nobody gets hurt.
    const k = Math.sin(r.t * 3.4), c = this.lot!.angle, sway = k * 0.016; for (const [m, s] of [[a, -1], [b, 1]] as const) { const p = this.lot!.at(STAGE.v + s * (0.026 + Math.abs(k) * 0.006) + sway, STAGE.u + Math.sin(r.t * 1.3) * 0.012), w = m.who, falls = r.down === m; Object.assign(w, p, { heading: c + (s < 0 ? 0 : Math.PI), pose: falls ? 4 : 0, arms: falls ? [1.8, 0.6] : k * s < 0 ? [1.75, 1.6] : [1.1 + Math.sin(r.t * 9) * 0.6, 2.2], lean: falls ? 0 : k * s * 0.22 }); }
    if (r.t - r.hit > 0.92) { r.hit = r.t; g.noises.push(this.random() < 0.7 ? "thud" : "whistle"); } if (!r.down && r.t > LONG - 1.8) { r.down = this.random() < 0.5 ? a : b; g.noises.push("hit"); }
    if (r.t > LONG) { r.step = "end"; const lost = r.down!; for (const m of [a, b]) { Object.assign(m.who, { pose: 0, lean: 0, arms: null }); m.heat++; } g.tell([VOICE.stop[this.fights++ % VOICE.stop.length], lost.mate.peace], () => this.settle()); }
  }
  private words(r: Row) {
    const { g } = this, pick = (w: Omit<Pick, "then">, mark: string): Pick => ({ ...w, mark }); r.step = "words"; for (const m of [r.a, r.b]) m.way = [];
    g.marks = { fuel: () => { r.step = "push"; r.t = r.hit = 0; g.noises.push("dhol"); }, calm: () => { g.tell([r.a.mate.peace, VOICE.dull], () => this.settle()); } }; g.tell([r.a.mate.attack, { ask: r.b.mate.reply, picks: [pick(SAID.fuel, "fuel"), pick(SAID.calm, "calm")] }]);
  }
  /** Everybody goes back to what they did. */
  private settle() { this.row = null; const taken = new Set<string>(); for (const m of this.here) { Object.assign(m.who, { pose: 0, lean: 0, arms: null }); const room = (Object.keys(HOUSE_SPOTS) as RoomName[]).flatMap((r) => HOUSE_SPOTS[r].map((_, i) => [r, i] as const)).filter(([r, i]) => !taken.has(`${r}${i}`)), [r, i] = room[Math.floor(this.random() * room.length)]; taken.add(`${r}${i}`); m.spot = i; m.wait = 10 + this.random() * 14; this.route(m, HOUSE_SPOTS[r][i], r); } }
  /** The small room where only the voice from the ceiling listens. */
  private confess() {
    const { g } = this, [a, b] = [...this.here].sort((x, y) => y.heat - x.heat), pick = (m: Mind): Pick => ({ ...SEND[m.mate.name], then: [VOICE.gone, m.mate.out], mark: m.mate.name }); g.marks = Object.fromEntries([a, b].map((m) => [m.mate.name, () => this.send(m)])); g.tell([{ ask: VOICE.ask, picks: [pick(a), pick(b)] }]);
  }
  private send(m: Mind) { if (this.tale && (this.tale.by === m.mate.name || this.tale.about === m.mate.name)) this.tale = null; this.route(m, { v: 0, u: 0.8 }, "garden"); m.way.push({ v: 0, u: 0.4 }, { v: 0, u: 0 }); m.gone = true; m.who.arms = [2.7, 0.2]; this.g.say(`${m.mate.name} leaves the house.`, 6); this.g.noises.push("bell"); }

  // ---- The two buttons ------------------------------------------------------------------------------------------
  options(): Option[] {
    if (!this.inside || this.row) return []; const out: Option[] = [], m = this.next; if (this.lot!.near(this.g)?.id === "confess" && this.here.length > FEWEST) out.push({ id: "bada:confess", text: "Talk to Bada Boss" }); if (!m) return out; const n = m.mate.name;
    out.push({ id: "bada:talk", text: `Talk to ${n}` }); if (this.tale?.about === n) out.unshift({ id: "bada:tell", text: `Tell ${n} what ${this.tale.by} said` }); else out.push({ id: "bada:fight", text: `Set ${n} off against ${this.rival(m).mate.name}` }); return out;
  }
  press(id: string) {
    const m = this.next; if (id === "bada:confess") { this.confess(); return true; } if (!m) return false; if (id === "bada:talk") this.talk(m);
    else if (id === "bada:tell") { const { by, about } = this.tale!, told = mateOf(by)!.tales.find(([n]) => n === about)![1], beats: Beat[] = [{ who: YOU, ...SAID.tell }, told]; this.g.tell(beats, () => this.start(about, by)); } else this.start(m.mate.name, this.rival(m).mate.name);
    return true;
  }
  hud(h: Hud) { if (!this.inside) return; const r = this.row; if (r) { h.task = `${r.a.mate.name} against ${r.b.mate.name}`; h.far = r.step === "come" ? "Everybody comes to the living room" : ""; if (r.step === "push") h.big = "Fight!"; } else { h.task = "Bada Boss House"; h.far = this.tale ? `${this.tale.about} doesn't know what ${this.tale.by} said` : ""; } }
  /** From the front, with both of them and everybody who watches. */
  camera() { const r = this.row, l = this.lot; if (!r || !l || r.step === "come") return null; const t = r.step === "push" ? Math.sin(r.t * 0.5) * 0.09 : 0.05; return { from: { ...l.at(STAGE.v + t, STAGE.u - 0.33), y: 0.13 }, to: { ...l.at(STAGE.v, STAGE.u), y: r.step === "push" ? 0.03 : 0.07 } }; }
  /** Cushions in the air, in the house's own directions. */
  get cushions(): { v: number; y: number; u: number; turn: number }[] { const r = this.row; if (r?.step !== "push") return []; return Array.from({ length: 6 }, (_, i) => { const k = (r.t * 0.75 + i / 6) % 1, s = i % 2 ? 1 : -1; return { v: STAGE.v + s * (0.24 - k * 0.42), y: 0.03 + Math.sin(k * Math.PI) * 0.07, u: STAGE.u + ((i % 3) - 1) * 0.07 * (1 - k), turn: r.t * 5 + i }; }); }
}
