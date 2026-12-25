import { gangOf, NICKNAMES, REVENGE, WAR_TALK, type Gang } from "../data/gangs";
import { RESCUE } from "../data/missing";
import { FRIENDS } from "../data/my-life";
import { PEOPLE } from "../data/people";
import { BUILDINGS } from "../data/home";
import { Brawl, fighter, onGround, openGround, type Fighter, type Place } from "./brawl";
import { go, type Actor, type Hud, type Input, type Option } from "./journey";
import { HALL, type Society } from "./society";
import type { Story } from "./story";
import type { Ground, Point } from "./town";

/** Everyone who fights for the player. Rishiraj only comes in Virar. */
const TEAM = ["Krish", "Anand", "Vedant", "Neel", "Shahbuddin", "Parth", "Prathamesh", "Prashil"], ENOUGH = 3;
export const POLE = { f: 0.4, side: 0.3, r: 0.03 }, STALL = { f: 0.44, side: 0.04, r: 0.075 };
type Shot = { from: Point & { y: number }; to: Point & { y: number } };

/** A fight for an area: words, the gang, its leader, and a flag at the end. Three times on the ground and it is lost. */
export class Battle {
  phase: "talk" | "roof" | "fight" | "boss" | "beaten" | "flag" | "won" | "lost" = "talk"; readonly brawl: Brawl; readonly gang: Gang; /** From 0, their flag, to 1, ours. */ flag = 0; protected t = 0;
  constructor(protected readonly game: Story, readonly ground: Ground, area: string, against: string, protected readonly random: () => number, readonly rescue = false) {
    this.gang = { ...gangOf(against), area: gangOf(area).area, id: area }; this.defend = area !== against && !game.tale.take; if (this.defend && !rescue) this.flag = 1;
    this.brawl = this.set();
  }
  readonly defend: boolean; private krish: Actor | null = null;
  protected get yaw() { return this.ground.out + 0.6; }
  /** The two groups, facing each other. */
  protected set(): Brawl {
    const { ground: g, gang, game } = this, own = game.tale.team, us = own ? own.filter((n) => !this.rescue || n !== "Krish") : this.rescue ? [...TEAM.filter((n) => n !== "Krish"), "Rishiraj"] : [...TEAM, ...(gang.id === "virar" ? ["Rishiraj"] : [])], fighters: Fighter[] = [];
    us.forEach((n, i) => fighters.push(fighter(this.friend(n, onGround(g, -0.1 + (i % 2 ? 1 : -1) * (0.085 + Math.floor((i % 6) / 2) * 0.075), -0.05 - Math.floor(i / 6) * 0.075), g.out + Math.PI / 2), true, i, this.random)));
    NICKNAMES.slice(0, this.count(us.length)).forEach((n, i) => fighters.push(fighter(this.foe(n, onGround(g, -0.3 + (i % 5) * 0.095, 0.1 + Math.floor(i / 5) * 0.07), g.out - Math.PI / 2), false, gang.leader === "Jugaad" ? 2 : i, this.random)));
    fighters.push(this.chief(onGround(g, -0.1, 0.04), g.out - Math.PI / 2));
    if (this.rescue) this.krish = this.friend("Krish", { x: 900, z: 900 }, 0);
    Object.assign(game, onGround(g, -0.1, -0.05)); game.heading = g.out + Math.PI / 2; game.yaw = game.heading; game.height = 0.003;
    return new Brawl(game, openGround(g, [POLE], STALL), fighters, { ammo: gang.cart, pace: gang.pace * (this.rescue ? 0.85 : 1), hit: gang.hit * (this.rescue ? 0.55 : 1), tough: gang.tough * (this.rescue ? 0.6 : 1), shouts: WAR_TALK.shouts }, this.random);
  }
  /** How many come. With only a few friends on your side they do not need everyone, and if you are late there are two more. */
  protected count(us: number) { const { gang, game } = this; if (this.rescue) return Math.min(4, gang.count); return Math.min(gang.count, game.tale.team ? us * 2 + 2 : 99) + (game.tale.late ? 2 : 0); }
  protected friend(name: string, at: Point, heading: number) { const f = FRIENDS.find((x) => x.name === name) ?? PEOPLE.find((x) => x.name === name)!; return this.actor(name, at, heading, { shirt: f.shirt, trousers: f.trousers }); }
  protected foe(name: string, at: Point, heading: number) { const a = this.actor(name, at, heading, { shirt: this.gang.colour, trousers: "#2a2c33" }); a.rival = true; return a; }
  protected chief(at: Point, heading: number) { const a = this.actor(this.gang.leader, at, heading, { shirt: "#17181a", trousers: this.gang.colour }); a.chief = true; return fighter(a, false, 0, this.random, { boss: true, wait: true }); }
  protected actor(name: string, at: Point, heading: number, look: Actor["look"]): Actor { const a = this.game.add(name, at, heading); a.look = look; return a; }

  /** Words first. */
  begin() { const g = this.game, w = g.tale.words; if (w) { g.saying(w.hello); g.choose([w.picks[0][0], w.picks[1][0]], (first) => { const [say, en, hi] = w.picks[first ? 0 : 1]; g.saying({ who: "You", say, en, hi }); g.after(2.4, () => this.start()); }); g.english = [w.picks[0][1], w.picks[1][1]]; return; } const { leader, hello } = this.gang, r = WAR_TALK.replies[Math.floor(this.random() * WAR_TALK.replies.length)]; if (this.rescue) { g.ask1({ who: leader, text: RESCUE.hello, replies: RESCUE.replies[0], then: RESCUE.then as [string, string] }, () => this.start()); return; } g.ask1({ who: leader, text: hello, replies: r, then: ["We will see. Boys!", "Funny. Boys!"] }, () => this.start()); }
  protected start() { const m = this.ground; this.phase = "fight"; this.t = 0; this.brawl.start(this.yaw); Object.assign(this.brawl.boss!.who, onGround(m, 0.28, 0.42)); this.brawl.boss!.who.heading = m.out + Math.PI; if (this.rescue) this.game.say(RESCUE.shout, 5); else if (this.defend) this.game.say(WAR_TALK.defend, 4); }

  options(): [Option | null, Option | null] | null { return this.phase === "fight" || this.phase === "boss" ? this.brawl.options() : this.phase === "flag" ? [this.t ? null : { id: "flag", text: this.rescue ? RESCUE.untie : this.defend ? "Raise the stick" : "Put up our flag" }, null] : this.phase === "talk" ? null : [null, null]; }
  press(id: string): boolean { if (id !== "flag") return this.brawl.press(id); this.t = 0.001; this.game.talk = null; this.cheer(); if (this.krish) { this.krish.pose = 0; this.krish.arms = [2.9, 2.9]; this.game.speak("Krish", RESCUE.free.text); } this.game.after(3.4, () => { const all = this.rescue ? RESCUE.home : this.all; this.game.speak(all.who, all.text); this.game.after(2.8, () => this.end()); }); return true; }
  private get all() { return this.game.last ? WAR_TALK.last : WAR_TALK.ours; }
  protected cheer() { for (const f of this.brawl.fighters) if (f.ours) { f.who.pose = 0; f.who.pace = 0; f.who.arms = [2.9, 2.9]; } this.game.arms = [2.9, 2.9]; }
  protected end() { this.phase = "won"; this.game.stageDone(); }

  /** The last of the gang are down, and the leader steps in. */
  protected boss() { this.phase = "boss"; this.brawl.wake(); }
  protected beaten() {
    const g = this.game, b = this.brawl.boss!; this.phase = "beaten"; this.t = 0; this.brawl.stop(); this.brawl.call(`${b.who.name} is down!`, 2); for (const f of this.brawl.fighters) if (f.ours) { f.who.pace = 0; f.who.arms = [2.8, 2.8]; } g.after(2, () => { b.who.pose = 0; b.who.pace = 0; b.who.heading = Math.atan2(g.z - b.who.z, g.x - b.who.x); for (const f of this.brawl.fighters) f.who.arms = null; g.begin("talk"); this.words(); });
  }
  protected words() { const g = this.game, b = this.brawl.boss!, w = g.tale.words; if (w) { g.saying(w.beaten); g.after(4.2, () => { b.gone = true; g.talk = null; this.cheer(); this.phase = "won"; g.after(2, () => g.stageDone()); }); return; } g.speak(b.who.name, this.gang.beaten); g.after(3.2, () => { b.gone = true; this.gather(); this.phase = "flag"; this.t = 0; if (this.rescue) g.speak("Krish", "Somebody untie me!"); else g.speak(WAR_TALK.flag.who, WAR_TALK.flag.text); }); }
  /** Everyone around the flag. */
  private gather() { const { ground: m, game: g } = this; this.brawl.fighters.filter((f) => f.ours).forEach((f, i) => { const k = (i / 9 - 0.5) * 2.6; Object.assign(f.who, onGround(m, POLE.f - 0.2 - Math.cos(k) * 0.06, POLE.side + k * 0.14 - 0.08), { pose: 0, pace: 0, heading: m.out + Math.PI * 0.95 }); }); Object.assign(g, onGround(m, POLE.f - 0.12, POLE.side - 0.07)); g.heading = m.out; if (this.krish) { Object.assign(this.krish, onGround(m, POLE.f - 0.035, POLE.side - 0.05), { heading: m.out + Math.PI, pace: 0, pose: 0, lean: 0 }); } }
  protected lost(who: string, text: string) { const g = this.game; this.phase = "lost"; this.t = 0; const up = this.brawl.fighters.filter((f) => !f.ours && !f.gone); this.brawl.stop(); for (const f of up) { f.gone = false; f.who.pose = 0; f.who.pace = 0; f.who.arms = [2.9, 2.9]; } this.brawl.call("Too many of them!", 2.4); g.begin("talk"); if (g.tale.words) g.saying(g.tale.words.boast); else g.speak(who, text); g.after(4.4, () => g.stageDone()); }

  update(dt: number, input: Input) {
    const b = this.brawl; b.update(dt, input); if (this.phase === "flag" && this.t) { this.t += dt; this.flag = Math.min(1, Math.max(this.flag, this.t / 2.4)); } if (this.phase !== "fight" && this.phase !== "boss") { const c = b.boss; if (c?.gone && c.who.x < 800) b.leave(c.who, dt); return; }
    if (b.downs >= ENOUGH) { this.lost(this.gang.leader, this.gang.boast); return; }
    if (this.phase === "fight") this.war(); else if (b.boss!.hp <= 0) this.beaten();
  }
  protected war() { if (!this.brawl.left) this.boss(); }

  camera(): Shot | null {
    const g = this.game, c = Math.cos(g.yaw), s = Math.sin(g.yaw); if (this.phase === "fight" || this.phase === "boss" || this.phase === "beaten") return { from: { x: g.x - c * 0.42, z: g.z - s * 0.42, y: 0.35 }, to: { x: g.x + c * 0.07, z: g.z + s * 0.07, y: 0.02 } };
    if (this.phase === "flag" || this.phase === "won") return { from: { ...onGround(this.ground, POLE.f - 0.72, POLE.side - 0.3), y: 0.1 }, to: { ...onGround(this.ground, POLE.f, POLE.side - 0.03), y: 0.165 } }; return null;
  }
  /** Lives that are left. */
  protected hearts() { return `Down ${this.brawl.downs} of ${ENOUGH} times`; }
  hud(h: Hud) {
    const b = this.brawl; h.big = b.big; h.far = h.riding = ""; h.deadline = 0;
    if (this.phase === "fight") { h.task = this.rescue ? RESCUE.task : this.defend ? `Defend ${this.gang.area}!` : `Fight for ${this.gang.area}!`; h.far = `${b.left} still standing`; h.riding = b.downs ? this.hearts() : ""; h.duel = { name: "Them", mine: b.hp, theirs: b.mean, warn: b.hp < 30 }; }
    else if (this.phase === "boss") { const k = b.boss!; h.task = `Beat ${k.who.name}!`; h.far = k.wind > 0 ? "Move back!" : k.tired > 0 ? "Hit now!" : "Wait for the big swing"; h.duel = { name: k.who.name, mine: b.hp, theirs: k.hp, warn: k.wind > 0 }; }
    else if (this.game.tale.words) h.task = this.phase === "lost" ? "Lost" : this.phase === "talk" ? this.game.tale.name : this.game.tale.words.task; else h.task = this.phase === "lost" ? "Lost" : (this.phase === "flag" || this.phase === "won") && this.rescue ? "Krish is free" : this.phase === "flag" || this.phase === "won" ? `${this.gang.area} is ours` : this.gang.area;
  }
}

/** The road in front of the gate of Siddhivinayak. Nobody gets past the compound wall. */
export const FRONT = { v0: HALL.mid - 0.62, v1: HALL.mid + 0.56, u0: -0.15, u1: 0.225, wall: 0.267 };
function front(s: Society): Place {
  const local = (p: Point) => s.local(p), cart = { ...s.at(HALL.mid + 0.42, 0.17), r: 0.075 };
  return { middle: s.at(HALL.mid - 0.03, 0.02), cart, gone: 2.4, keep: (p) => { const { v, u } = local(p); let q = v < FRONT.v0 || v > FRONT.v1 || u < FRONT.u0 || u > FRONT.u1 ? s.at(Math.max(FRONT.v0, Math.min(FRONT.v1, v)), Math.max(FRONT.u0, Math.min(FRONT.u1, u))) : p; const e = Math.hypot(q.x - cart.x, q.z - cart.z); if (e < cart.r) q = { x: cart.x + ((q.x - cart.x) / (e || 1)) * cart.r, z: cart.z + ((q.z - cart.z) / (e || 1)) * cart.r }; return q; }, away: (p) => s.angle + (local(p).v < HALL.mid - 0.05 ? Math.PI : 0) };
}
/** The terrace of Siddhivinayak. */
export const ROOF = HALL.high + BUILDINGS.own.floors * 0.076 + 0.02;
export type Balloon = Point & { y: number; from: Point; to: Point; t: number; long: number };
const SPLASH = 0.085, FLIGHT = 0.75, FIRST_WAVE = 12;

/** Raka's revenge: water balloons from the terrace while they come down the road, then the gate, then Raka. */
export class Revenge extends Battle {
  /** Where the next balloon lands. */ aim: Point = { x: 0, z: 0 }; readonly balloons: Balloon[] = []; soaked = 0; /** Rings of water on the road. */ readonly splashes: (Point & { age: number })[] = []; private cool = 0; private talkIn = 4; private second = false; private walk = 0;
  private get s() { return this.game.town.society!; }
  protected get yaw() { return this.s.out; }
  protected set(): Brawl {
    const { game, gang, random } = this, s = game.town.society!, fighters: Fighter[] = [];
    TEAM.forEach((n, i) => fighters.push(fighter(this.friend(n, s.at(HALL.mid - 0.22 + (i % 4) * 0.115, 0.17 - Math.floor(i / 4) * 0.075), s.out + Math.PI), true, i, random)));
    NICKNAMES.slice(0, gang.count).forEach((n, i) => fighters.push(fighter(this.foe(n, i < FIRST_WAVE ? s.at(0.42 - i * 0.065, ((i * 5) % 9) * 0.03 - 0.12) : { x: 900, z: 900 }, s.angle), false, i, random, { breaks: i % 2 === 0, wait: i >= FIRST_WAVE })));
    fighters.push(this.chief({ x: 900, z: 900 }, s.angle)); Object.assign(game, s.at(HALL.mid + 0.02, 0.05)); game.heading = s.out; game.yaw = s.out + 0.35; game.height = 0;
    const b = new Brawl(game, front(s), fighters, { ammo: gang.cart, pace: gang.pace, hit: gang.hit, tough: gang.tough, shouts: REVENGE.shouts }, random); b.gate = { ...s.at(HALL.mid, FRONT.u1), left: 100, least: 100 }; return b;
  }
  begin() { const g = this.game, say = (i: number) => { const c = REVENGE.hello[i]; if (c) g.ask1(c, () => say(i + 1)); else this.climb(); }; say(0); }
  private climb() { const g = this.game, s = this.s; this.phase = "roof"; this.t = 0; g.talk = null; g.replies0(); g.mode = "brawl"; Object.assign(g, s.at(HALL.mid, HALL.u0 + 0.03)); g.height = ROOF; g.heading = g.yaw = s.out + Math.PI; this.aim = s.at(HALL.mid - 0.8, 0); this.brawl.call("To the terrace!", 1.6); }
  protected start() {
    const g = this.game, s = this.s; g.say(REVENGE.gate, 4); Object.assign(g, s.at(HALL.mid, 0.12)); g.height = 0; this.phase = "fight"; this.t = 0; this.brawl.start(this.yaw); this.brawl.call("To the gate!", 1.6); g.heading = s.out + Math.PI;
    for (const f of this.brawl.fighters) if (!f.ours && !f.wait && !f.gone) { const p = this.brawl.place.keep(f.who); f.who.x = p.x; f.who.z = p.z; f.stun = 0; f.who.lean = 0; }
  }

  options(): [Option | null, Option | null] | null { if (this.phase === "roof") return [{ id: "swing", text: "Throw a balloon" }, null]; return this.phase === "beaten" || this.phase === "flag" ? [null, null] : super.options(); }
  press(id: string) {
    if (this.phase !== "roof") return super.press(id); if (this.cool > 0) return false; this.cool = 0.5; const from = this.s.at(HALL.mid, HALL.u0 - 0.05), d = Math.hypot(this.aim.x - from.x, this.aim.z - from.z); this.balloons.push({ ...from, y: ROOF + 0.03, from, to: { ...this.aim }, t: 0, long: FLIGHT + d * 0.12 }); return true;
  }
  private roof(dt: number, input: Input) {
    const g = this.game, s = this.s, b = this.brawl; this.cool = Math.max(0, this.cool - dt); this.walk += dt;
    // Forward is away from the building, seen from the terrace.
    const size = Math.min(1, Math.hypot(input.x, input.y)); if (size > 0.1) { const a = Math.atan2(this.aim.z - g.z, this.aim.x - g.x), want = a + Math.atan2(input.x, input.y), v = 0.62 * size * dt, q = s.local({ x: this.aim.x + Math.cos(want) * v, z: this.aim.z + Math.sin(want) * v }); this.aim = s.at(Math.max(0.1, Math.min(HALL.mid + 0.2, q.v)), Math.max(-0.16, Math.min(0.2, q.u))); }
    for (let i = this.balloons.length - 1; i >= 0; i--) { const q = this.balloons[i]; q.t += dt; const k = Math.min(1, q.t / q.long); q.x = q.from.x + (q.to.x - q.from.x) * k; q.z = q.from.z + (q.to.z - q.from.z) * k; q.y = (ROOF + 0.03) * (1 - k * k) + 0.1 * k * (1 - k); if (k < 1) continue; this.balloons.splice(i, 1); this.splash(q.to); }
    if ((this.talkIn -= dt) < 0) { this.talkIn = 5.5; g.say(REVENGE.roof[Math.floor(this.random() * REVENGE.roof.length)], 2.6); }
    let there = false, any = false; b.fighters.forEach((f, i) => { if (f.ours || f.wait || f.boss) return; const a = f.who; if (f.gone) { if (a.x < 800) b.leave(a, dt); return; } any = true; if ((f.stun = Math.max(0, f.stun - dt)) > 0) { a.pace = 0; a.arms = [2.4, 2.4]; return; } a.lean = 0; a.arms = null; const { v, u } = s.local(a); go(a, s.at(v + 0.1, u + (Math.sin(this.walk * 1.3 + i * 2) * 0.12 - u) * 0.06), f.again ? 0.08 : 0.1, dt); if (v > FRONT.v0 + 0.32) there = true; });
    if (there || !any) this.start();
  }
  private splash(p: Point) {
    this.splashes.push({ ...p, age: 0 }); if (this.splashes.length > 14) this.splashes.shift(); let n = 0;
    for (const f of this.brawl.fighters) { if (f.ours || f.gone || f.wait || f.boss || Math.hypot(f.who.x - p.x, f.who.z - p.z) > SPLASH) continue; n++; if (f.again) { f.gone = true; f.who.arms = null; f.who.lean = 0; this.soaked++; } else { f.again = true; f.hp = 60; f.stun = 0.9; f.who.lean = -0.2; } }
    if (n) this.brawl.call(n > 2 ? `${n} in one!` : n > 1 ? "Two in one!" : "Splash!", 0.7);
  }
  update(dt: number, input: Input) { for (const s of this.splashes) s.age += dt; if (this.phase === "roof") { this.brawl.update(dt, input); this.t += dt; if (this.t > 1.2) this.roof(dt, input); return; } super.update(dt, input); if (this.phase === "fight" || this.phase === "boss") { this.t += dt; if (this.brawl.gate!.left <= 0) this.lost(REVENGE.boast.who, REVENGE.boast.text); } }
  protected war() {
    const b = this.brawl, s = this.s; if (!this.second && b.here <= 3) { this.second = true; this.game.say(REVENGE.more, 4); let i = 0; for (const f of b.fighters) if (f.wait && !f.boss) { f.wait = false; f.who.stick = true; Object.assign(f.who, s.at(FRONT.v1 - 0.02, -0.13 + i++ * 0.045), { heading: s.angle + Math.PI }); } }
    else if (this.second && !b.left) { Object.assign(b.boss!.who, s.at(FRONT.v0, 0), { stick: true }); this.game.say(REVENGE.raka, 4); this.boss(); }
  }
  protected words() {
    const g = this.game, s = this.s, b = this.brawl.boss!; g.speak(REVENGE.beaten.who, REVENGE.beaten.text);
    g.after(3.6, () => { b.gone = true; this.phase = "won"; Object.assign(g, s.at(HALL.mid + 0.01, 0.29)); g.heading = s.out + Math.PI; this.brawl.fighters.filter((f) => f.ours).forEach((f, i) => Object.assign(f.who, s.at(HALL.mid - 0.17 + i * 0.045 + (i > 3 ? 0.03 : 0), 0.3 + (i % 2) * 0.035), { pace: 0, pose: 0, heading: s.out + Math.PI })); this.brawl.call("Siddhivinayak is safe!", 3); this.cheer(); g.talk = null; g.after(2.6, () => { this.brawl.call(""); g.speak(REVENGE.news.who, REVENGE.news.text); g.after(4, () => { g.speak(REVENGE.next.who, REVENGE.next.text); g.after(3.4, () => g.stageDone()); }); }); });
  }
  camera(): Shot | null {
    const s = this.s; if (this.phase === "roof") { const a = s.local(this.aim); return { from: { ...s.at(HALL.mid + 0.08, HALL.u0 - 0.14), y: ROOF + 0.09 }, to: { ...s.at(a.v * 0.8 + (HALL.mid - 0.6) * 0.2, a.u * 0.6 - 0.02), y: 0.02 } }; }
    if (this.phase === "won") return { from: { ...s.at(HALL.mid + 0.16, -0.28), y: 0.2 }, to: { ...s.at(HALL.mid - 0.02, 0.3), y: 0.045 } }; if (this.phase === "flag") return null; return super.camera();
  }
  hud(h: Hud) { super.hud(h); const b = this.brawl; if (this.phase === "roof") { h.task = "Stop them on the road!"; const n = b.here; h.far = `${n} on the road`; h.riding = this.soaked ? `${this.soaked} ran home wet` : "Two hits each"; } else if (this.phase === "fight") { h.task = "Hold the gate!"; h.riding = `Gate ${Math.round(b.gate!.left)}%`; } else if (this.phase === "won") h.task = "Siddhivinayak is safe"; else if (this.phase === "talk") h.task = "Revenge night"; }
}
