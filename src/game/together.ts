import { SPECS, type Kind } from "../data/garage";
import { turn, type Option } from "./journey";
import type { Roam } from "./roam";
import { SLIDES } from "./slides";
import { Dance, SlideRide, Waves, type Dot, type Sport } from "./sports";

/** Real people in the same Mumbai. Every message comes from another computer, so nothing in it is believed before it was checked. */
export type How = "walk" | "sit" | "drive" | "hide";
export type Seen = { x: number; z: number; h: number; d: number; p: number; s: number; m: How; k: Kind | ""; a: [number, number] | null; l: number; w: boolean };
export type Message = { t: "me"; n: string; c: number; /** A woman. */ w: boolean } | ({ t: "at" } & Seen) | { t: "say"; text: string } | { t: "ball"; x: number; z: number; y: number; d: number } | { t: "wet"; by: string } | { t: "dare"; g: string } | { t: "yes"; g: string; seed: number } | { t: "no" } | /** Midnight for a try, in so many seconds. */ { t: "eve"; n: number } | { t: "score"; g: string; n: number; time: number };
export const SHIRTS = ["#ffc917", "#1f9fe0", "#e0365f", "#2fa35a", "#8f5bff", "#ff7a1a", "#17a398", "#c98a4a"], MOST = 8;
export const TEXT = 160; const NAME = 16;
/** What can be played against each other, at the same time. */
export const DARES: { id: string; lot: string; spot: string; name: string; unit: string }[] = [...SLIDES.map((s, i) => ({ id: `slide${i}`, lot: "park", spot: `slide:${i}`, name: `Slide: ${s.name}`, unit: "coins" })), { id: "waves", lot: "park", spot: "waves", name: "Jump the waves", unit: "waves" }, { id: "rain", lot: "park", spot: "rain", name: "Rain dance", unit: "points" }, { id: "dance", lot: "club", spot: "dance", name: "Dance floor", unit: "points" }];
export const scoreOf = (s: Sport) => (s instanceof SlideRide ? s.got : s instanceof Waves ? s.good : s instanceof Dance ? s.points : 0);

const clean = (v: unknown, most: number) => (typeof v === "string" ? [...v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, most).join("") : "");
const num = (v: unknown, low: number, high: number) => (typeof v === "number" && Number.isFinite(v) && v >= low && v <= high ? v : null);
/** A message that can be used, or null. */
export function read(raw: unknown): Message | null {
  if (typeof raw !== "string" || raw.length > 600) return null; let o: Record<string, unknown>; try { o = JSON.parse(raw) as Record<string, unknown>; } catch { return null; } if (!o || typeof o !== "object" || Array.isArray(o)) return null; const spot = () => ({ x: num(o.x, -2000, 2000), z: num(o.z, -2000, 2000) });
  switch (o.t) {
    case "me": { const n = clean(o.n, NAME), c = num(o.c, 0, SHIRTS.length - 1); return n && c !== null ? { t: "me", n, c: Math.floor(c), w: o.w === true } : null; }
    case "at": {
      const { x, z } = spot(), h = num(o.h, -1, 3), d = num(o.d, -1e4, 1e4), p = num(o.p, 0, 6), s = num(o.s, 0, 1e6), l = num(o.l, -4, 4), m = o.m, k = o.k; if (x === null || z === null || h === null || d === null || p === null || s === null || l === null) return null; if (m !== "walk" && m !== "sit" && m !== "drive" && m !== "hide") return null; if (k !== "" && !(typeof k === "string" && Object.hasOwn(SPECS, k))) return null;
      const a = Array.isArray(o.a) && o.a.length === 2 ? o.a.map((v) => num(v, -1e4, 1e4)) : null; return { t: "at", x, z, h, d, p, s, l, m, k: k as Kind | "", a: a && a[0] !== null && a[1] !== null ? [a[0], a[1]] : null, w: o.w === true };
    }
    case "say": { const text = clean(o.text, TEXT); return text ? { t: "say", text } : null; }
    case "ball": { const { x, z } = spot(), y = num(o.y, -1, 3), d = num(o.d, -1e4, 1e4); return x === null || z === null || y === null || d === null ? null : { t: "ball", x, z, y, d }; }
    case "wet": { const by = clean(o.by, 64); return by ? { t: "wet", by } : null; } case "no": return { t: "no" }; case "eve": { const n = num(o.n, 5, 60); return n === null ? null : { t: "eve", n }; }
    case "dare": case "yes": { if (!DARES.some((q) => q.id === o.g)) return null; if (o.t === "dare") return { t: "dare", g: o.g as string }; const seed = num(o.seed, 1, 2 ** 31); return seed === null ? null : { t: "yes", g: o.g as string, seed: Math.floor(seed) }; }
    case "score": { const n = num(o.n, 0, 1e5), time = num(o.time, 0, 1e4); return n === null || time === null || !DARES.some((q) => q.id === o.g) ? null : { t: "score", g: o.g as string, n, time }; }
    default: return null;
  }
}
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** How a friend is called where only clothes are known, as on a bike. */
export const coat = (f: { colour: string; woman: boolean }) => f.colour + (f.woman ? "w" : "");
export type Friend = Seen & { id: string; name: string; colour: string; woman: boolean; /** Has said where they are. */ here: boolean; /** The last place that was heard, and how long ago. */ to: Seen; age: number; /** How long since any sign of life, and whether that was said. */ heard: number; cut: boolean; /** Who hit whom with a balloon. */ hits: number; hit: number; won: number; lost: number };
type Ball = Dot & { by: string; vx: number; vz: number; vy: number; t: number };
const SPEED = 0.75, UP = 0.32, FALL = 1.1, EVERY = 0.1, NEAR = 0.05, /** Seconds without a word: the friend has put the phone away. */ AWAY = 8, LONG = 25, /** So long somebody who lost the connection keeps their place. */ LEAVE = 180;
/** No word for a while. They stand where they were until they are back. */
export const quiet = (f: Friend) => f.age > AWAY;

/** The player's side of a room: where the others are, balloons, dares, and sitting in somebody else's car. */
export class Together {
  readonly friends = new Map<string, Friend>(); readonly balls: Ball[] = []; readonly drops: Dot[] = []; /** Whose car the player sits in. */ seat = ""; /** Somebody wants to play. */ asked: { from: string; g: string } | null = null; private waiting: { who: string; g: string } | null = null;
  game: { with: string; g: string; time: number; mine: { n: number; time: number } | null; theirs: { n: number; time: number } | null; sport: Sport | null } | null = null; readonly said: { who: string; text: string; n: number }[] = []; /** Everything that was ever written, for the number of new ones. */ written = 0; private since = 0; private rest = 0; private wetFor = 0; private readonly splashes: { x: number; z: number; y: number; t: number }[] = [];
  constructor(private readonly g: Roam, readonly me: { readonly id: string; readonly name: string; readonly colour: number; woman: boolean }, private readonly send: (m: Message, to?: string) => void) { this.hello(); }
  hello(to?: string) { this.send({ t: "me", n: this.me.name, c: this.me.colour, w: this.me.woman }, to); }
  private write(who: string, text: string) { this.said.push({ who, text, n: ++this.written }); if (this.said.length > 60) this.said.shift(); }
  private news(text: string) { this.g.say(text, 5); }

  receive(from: string, raw: unknown) {
    const m = read(raw); if (!m || from === this.me.id) return; let f = this.friends.get(from);
    if (f) { f.heard = 0; if (f.cut) { f.cut = false; this.news(`${f.name} is back!`); this.g.noises.push("bell"); } }
    if (m.t === "me") { if (f) { f.name = m.n; f.colour = SHIRTS[m.c]; f.woman = m.w; return; } if (this.friends.size >= MOST - 1) { const old = [...this.friends.values()].filter((x) => x.cut).sort((a, b) => b.heard - a.heard)[0]; if (!old) return; this.gone(old.id); } const at: Seen = { x: 0, z: 0, h: 0, d: 0, p: 0, s: 0, m: "hide", k: "", a: null, l: 0, w: false }; f = { ...at, id: from, name: m.n, colour: SHIRTS[m.c], woman: m.w, here: false, to: at, age: 0, heard: 0, cut: false, hits: 0, hit: 0, won: 0, lost: 0 }; this.friends.set(from, f); this.hello(from); this.news(`${f.name} is in your Mumbai now!`); this.g.noises.push("bell"); return; }
    if (!f) return;
    switch (m.t) {
      case "at": { const { t: _, ...to } = m; void _; f.to = to; f.age = 0; if (!f.here || Math.hypot(to.x - f.x, to.z - f.z) > 0.8) Object.assign(f, to); f.here = true; break; }
      case "say": this.write(f.name, m.text); this.g.noises.push("bell"); this.news(`${f.name}: ${m.text}`); break;
      case "eve": if (this.g.eve.begin(m.n)) { this.news(`${f.name} started the countdown. Go to the New Year tree!`); this.g.noises.push("bell"); } break;
      case "ball": this.fly(from, m); break;
      case "wet": if (m.by === this.me.id) { f.hits++; this.news(`Splash! You hit ${f.name}.`); this.g.noises.push("splash"); } else { const by = this.friends.get(m.by); if (by) this.news(`${by.name} hit ${f.name}.`); } break;
      case "dare": this.asked = { from, g: m.g }; this.news(`${f.name} wants to play ${DARES.find((d) => d.id === m.g)!.name}.`); this.g.noises.push("bell"); break;
      case "yes": if (this.waiting?.who === from && this.waiting.g === m.g) { this.waiting = null; this.play(from, m.g, m.seed); } break;
      case "no": if (this.waiting?.who === from) { this.waiting = null; this.news(`${f.name}: Not now.`); } break;
      case "score": if (this.game?.with === from && this.game.g === m.g && !this.game.theirs) { this.game.theirs = { n: m.n, time: m.time }; this.compare(); } break;
    }
  }
  gone(id: string) { const f = this.friends.get(id); if (!f) return; this.friends.delete(id); if (this.seat === id) this.getOut(); if (this.asked?.from === id) this.asked = null; if (this.waiting?.who === id) this.waiting = null; if (this.game?.with === id) this.game = null; this.news(`${f.name} went home.`); }
  /** The room is closed. */
  end() { if (this.seat) this.getOut(); this.friends.clear(); this.balls.length = 0; this.game = null; this.asked = null; this.waiting = null; }

  // ---- What the player can do --------------------------------------------------------------------------------------
  say(text: string) { const t = clean(text, TEXT); if (!t) return; this.write("You", t); this.send({ t: "say", text: t }); }
  get free() { const { g } = this; return !g.sport && !g.talk && !g.menu && !g.vows.stage && !g.eve.on && (g.mode === "walk" || g.mode === "drive" || !!this.seat); }
  /** Stands next to somebody, wherever they are in the city. */
  goTo(id: string) { const f = this.friends.get(id), { g } = this; if (!f?.here || !this.free) return false; if (this.seat) this.getOut(); g.freeHands(); const away = f.d + Math.PI * 0.75, p = g.town.slide(f, { x: f.x + Math.cos(away) * 0.12, z: f.z + Math.sin(away) * 0.12 }, 0.016); Object.assign(g, { x: p.x, z: p.z, storey: 0, height: 0, heading: away + Math.PI, yaw: away + Math.PI }); g.company.gather(); this.news(`You are with ${f.name}.`); return true; }
  /** Midnight for a try, for everybody. */ count(n: number) { this.send({ t: "eve", n }); }
  get canThrow() { const { g } = this; return this.friends.size > 0 && !g.sport && !g.talk && !g.menu && !g.vows.stage && !g.eve.on && !this.seat && g.mode === "walk" && !g.sitting; }
  throw() { if (!this.canThrow || this.rest > 0) return false; const { g } = this, m = { x: g.x, z: g.z, y: g.height + 0.05, d: g.yaw }; this.rest = 0.55; g.heading = g.yaw; this.fly(this.me.id, m); this.send({ t: "ball", ...m }); g.noises.push("paper"); return true; }
  private fly(by: string, m: { x: number; z: number; y: number; d: number }) { if (this.balls.length > 40) this.balls.shift(); this.balls.push({ by, x: m.x + Math.cos(m.d) * 0.02, z: m.z + Math.sin(m.d) * 0.02, y: m.y, vx: Math.cos(m.d) * SPEED, vz: Math.sin(m.d) * SPEED, vy: UP, t: 0, size: 0.018, colour: this.friends.get(by)?.colour ?? SHIRTS[this.me.colour] }); }
  dare(id: string, g: string) { const f = this.friends.get(id); if (!f || this.waiting || !DARES.some((d) => d.id === g)) return false; this.waiting = { who: id, g }; this.send({ t: "dare", g }, id); this.news(`You asked ${f.name}. Waiting.`); return true; }
  get asking() { return this.waiting; }
  forget() { this.waiting = null; }
  answer(yes: boolean) { const a = this.asked; if (!a) return; if (yes && !this.free) { this.news("Finish what you are doing first."); return; } this.asked = null; if (!yes) { this.send({ t: "no" }, a.from); return; } const seed = 1 + Math.floor(Math.random() * 1e9); this.send({ t: "yes", g: a.g, seed }, a.from); this.play(a.from, a.g, seed); }
  private play(who: string, id: string, seed: number) {
    const { g } = this, d = DARES.find((x) => x.id === id)!, lot = g.town.lots.find((l) => l.id === d.lot)!; if (!this.free) { this.news("You were busy, so the game was called off."); this.send({ t: "no" }, who); return; } if (this.seat) this.getOut(); g.freeHands(); const s = lot.spot(d.spot); Object.assign(g, s, { storey: 0, height: 0 }); g.company.gather(); g.dared(lot, d.spot, dice(seed)); this.game = { with: who, g: id, time: 0, mine: null, theirs: null, sport: g.sport };
  }
  private compare() {
    const p = this.game, f = p && this.friends.get(p.with); if (!p?.mine || !p.theirs || !f) return; const a = p.mine, b = p.theirs, unit = DARES.find((d) => d.id === p.g)!.unit, more = a.n - b.n || (Math.abs(a.time - b.time) < 0.05 ? 0 : b.time - a.time); this.game = null;
    if (more > 0) { f.won++; this.g.noises.push("dhol"); } else if (more < 0) f.lost++; this.news(more > 0 ? `You beat ${f.name}, ${a.n} to ${b.n} ${unit}!` : more < 0 ? `${f.name} wins, ${b.n} to ${a.n} ${unit}.` : `A draw with ${f.name}, ${a.n} ${unit} each.`);
  }

  // ---- In somebody else's car --------------------------------------------------------------------------------------
  private get ride() { const { g } = this; if (g.mode !== "walk" || g.sitting || g.vows.stage) return null; for (const f of this.friends.values()) if (f.here && !quiet(f) && f.m === "drive" && f.k && f.p < 0.25 && Math.hypot(f.x - g.x, f.z - g.z) < 0.17) return f; return null; }
  options(): Option[] { if (this.seat) return [{ id: "with:out", text: "Get out" }]; const f = this.ride; return f ? [{ id: "with:in", text: `Get in with ${f.name}` }] : []; }
  press(id: string) { if (id === "with:out") { this.getOut(); return true; } const f = this.ride; if (id !== "with:in" || !f) return false; this.seat = f.id; this.g.unseen = true; this.g.noises.push("thud"); return true; }
  private getOut() { const f = this.friends.get(this.seat), { g } = this; this.seat = ""; g.unseen = false; g.mode = "walk"; g.pace = 0; const from = f ?? g, side = (f?.d ?? g.heading) + Math.PI / 2, p = g.town.slide(from, { x: from.x + Math.cos(side) * 0.09, z: from.z + Math.sin(side) * 0.09 }, 0.016); g.x = p.x; g.z = p.z; g.company.gather(); }

  // ---- Every frame -------------------------------------------------------------------------------------------------
  update(dt: number) {
    const { g } = this; this.rest -= dt; this.wetFor -= dt;
    for (const f of this.friends.values()) {
      f.age += dt; const { to } = f, on = to.p * Math.min(f.age, 0.25), x = to.x + Math.cos(to.d) * on, z = to.z + Math.sin(to.d) * on, k = Math.min(1, dt * 11); f.x += (x - f.x) * k; f.z += (z - f.z) * k; f.h += (to.h - f.h) * k; f.d += turn(to.d - f.d) * k; f.l += (to.l - f.l) * k; f.p = to.p; f.m = to.m; f.k = to.k; f.a = to.a; f.w = to.w; f.s = to.p ? f.s + to.p * dt : to.s; if (Math.abs(f.s - to.s) > 0.12) f.s = to.s; if (f.age > 1) f.p = 0; // not walking on the spot
      f.heard += dt; if (f.heard > AWAY && !f.cut) { f.cut = true; this.news(`${f.name} lost the connection. Waiting for them.`); } if (f.heard > LEAVE) this.gone(f.id);
    }
    if (this.seat) { const f = this.friends.get(this.seat); if (!f?.here || quiet(f) || f.m !== "drive") this.getOut(); else { const was = g.heading; Object.assign(g, { x: f.x, z: f.z, height: f.h, heading: f.d, mode: "act", pace: 0 }); g.yaw += turn(f.d - was); } }
    for (const b of [...this.balls]) {
      b.t += dt; b.vy -= FALL * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; const mine = b.by !== this.me.id && !g.sport && !this.seat && g.mode === "walk" && Math.hypot(b.x - g.x, b.z - g.z) < NEAR && b.y > g.height - 0.01 && b.y < g.height + 0.085, other = [...this.friends.values()].some((f) => f.id !== b.by && f.m !== "hide" && Math.hypot(b.x - f.x, b.z - f.z) < 0.035 && b.y > f.h && b.y < f.h + 0.08);
      if (mine || other || b.y < 0 || b.t > 2) { this.balls.splice(this.balls.indexOf(b), 1); this.splashes.push({ x: b.x, z: b.z, y: Math.max(0.004, b.y), t: 0 }); if (Math.hypot(b.x - g.x, b.z - g.z) < 1) g.noises.push("splash"); if (mine && this.wetFor <= 0) { const f = this.friends.get(b.by); this.wetFor = 0.4; this.send({ t: "wet", by: b.by }); if (f) { f.hit++; this.news(`${f.name} got you! You are wet.`); } } }
    }
    this.drops.length = 0; for (const s of [...this.splashes]) { s.t += dt * 2; if (s.t > 1) { this.splashes.splice(this.splashes.indexOf(s), 1); continue; } for (let i = 0; i < 9; i++) { const a = i * 0.7, r = s.t * 0.05; this.drops.push({ x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r, y: s.y + Math.sin(s.t * Math.PI) * 0.025 - s.t * s.y, size: 0.009 * (1.2 - s.t), colour: "#dff6ff" }); } }
    if (this.game?.mine && (this.friends.get(this.game.with)?.age ?? 99) > LONG) { this.game = null; this.news("Your friend is away, so nobody won."); }
    const p = this.game; if (p) { if (!p.mine) { if (g.sport !== p.sport) { p.mine = { n: 0, time: 999 }; this.send({ t: "score", g: p.g, ...p.mine }, p.with); this.compare(); } else if (p.sport!.over) { p.mine = { n: scoreOf(p.sport!), time: Math.round(p.time * 10) / 10 }; this.send({ t: "score", g: p.g, ...p.mine }, p.with); if (!p.theirs) this.news(`${p.mine.n} ${DARES.find((d) => d.id === p.g)!.unit}. Waiting for ${this.friends.get(p.with)?.name}.`); this.compare(); } else p.time += dt; } }
    if ((this.since += dt) >= EVERY && this.friends.size) { this.since = 0; this.send({ t: "at", ...this.seen() }); }
  }
  /** Where the player is, for the others. */
  seen(): Seen { const { g } = this, r = (v: number) => Math.round(v * 1e4) / 1e4, drives = g.mode === "drive", hidden = !!this.seat || g.mode === "auto" || g.mode === "bus" || g.mode === "train" || g.mode === "over"; return { x: r(g.x), z: r(g.z), h: r(g.height), d: r(turn(g.heading)), p: r(Math.min(6, Math.max(0, g.pace))), s: r(g.stride % 1e5), m: hidden ? "hide" : drives ? "drive" : g.sitting ? "sit" : "walk", k: drives ? g.wheels?.kind ?? "" : "", a: g.arms ? [r(g.arms[0]), r(g.arms[1])] : null, l: r(Math.max(-4, Math.min(4, g.lean))), w: g.dressed }; }
}
