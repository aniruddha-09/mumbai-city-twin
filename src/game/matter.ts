import { INSPECTOR, LINES, RIVALS, THERE } from "../data/matter";
import { Brawl, fighter, FRUIT, onGround, openGround, type Fighter } from "./brawl";
import { go, metres, turn, type Actor, type Hud, type Input, type Option } from "./journey";
import { HALL } from "./society";
import type { Story } from "./story";
import type { Ground, Point } from "./town";

const WITH = ["Krish", "Anand", "Vedant"], LONG = 60, WAIT = 15, TAPRI = { f: 0.2, side: 0, r: 0.095 };

/** A matter at the Malad back road: sticks and fruit against the other group, and then the police all the way to Siddhivinayak. */
export class Matter {
  phase: "talk" | "fight" | "run" | "chase" | "home" | "caught" = "talk"; readonly brawl: Brawl; readonly fighters: Fighter[];
  /** The police, and how far behind they are. */ jeep: (Point & { heading: number; pace: number }) | null = null; gap = 99;
  private t = 0; private told = 0; private readonly track: Point[] = []; private readonly flee: { bike: number; path: Point[]; on: string[]; off: boolean; side: number }[] = [];

  constructor(private readonly game: Story, readonly ground: Ground, private readonly random: () => number) {
    const who = (n: string) => game.cast.find((a) => a.name === n)!;
    this.fighters = [...WITH, ...THERE].map((n, i) => fighter(who(n), true, i, random)).concat(RIVALS.map((r, i) => fighter(who(r.name), false, i, random)));
    this.brawl = new Brawl(game, openGround(ground, [TAPRI]), this.fighters, { ammo: FRUIT, pace: 1, hit: 1, tough: 1, shouts: LINES.shouts }, random);
  }
  /** Everyone who waits there before the player comes. */
  static places(g: Ground): [string, Point, number][] { return [...THERE.map((n, i): [string, Point, number] => [n, onGround(g, -0.26 + i * 0.085, -0.075 - (i % 2) * 0.05), g.out + Math.PI / 2]), ...RIVALS.map((r, i): [string, Point, number] => [r.name, onGround(g, -0.33 + (i % 5) * 0.095, 0.06 + (i > 4 ? 0.075 : 0) + (i % 2) * 0.02), g.out - Math.PI / 2])]; }

  /** Words first. */
  begin() {
    const g = this.game, put = (n: string, f: number, s: number) => { const a = g.cast.find((x) => x.name === n)!; Object.assign(a, onGround(this.ground, f, s), { pose: 0, pace: 0, heading: this.ground.out + Math.PI / 2 }); }; put("Krish", -0.31, -0.17); put("Anand", -0.05, -0.2); put("Vedant", -0.15, -0.21); Object.assign(g, onGround(this.ground, -0.2, -0.155)); g.heading = this.ground.out + Math.PI / 2; g.yaw = g.heading; g.height = 0.003;
    const say = (i: number) => { const c = LINES.start[i]; if (c) g.ask1(c, () => say(i + 1)); else this.start(); }; say(0);
  }
  private start() { this.phase = "fight"; this.brawl.start(this.ground.out); }
  options(): [Option | null, Option | null] { return this.brawl.options(); }
  press(id: string) { return this.brawl.press(id); }
  get hits() { return this.brawl.hits; }
  get downs() { return this.brawl.downs; }
  private call(w: string, s?: number) { this.brawl.call(w, s); }

  // ---- The police ----------------------------------------------------------------------------------------------------
  private siren() {
    const g = this.game, { ground } = this; this.phase = "run"; this.t = 0; this.brawl.stop(); this.call("POLICE!", 2.4); g.height = 0;
    g.stageDone(); g.say(LINES.siren, 5); g.heading = g.yaw = ground.out + Math.PI;
    // They come from the side that does not lead home.
    const home = g.town.route(ground.gate, g.work).path, k = Math.min(home.length - 2, 4), dir = Math.atan2(home[k + 1] - ground.gate.z, home[k] - ground.gate.x), from = g.town.kerb(ground.gate.x - Math.cos(dir) * 5, ground.gate.z - Math.sin(dir) * 5), way = g.town.route(from, ground.gate).path;
    this.jeep = { x: way[0], z: way[1], heading: Math.atan2(way[3] - way[1], way[2] - way[0]), pace: 0 }; this.track.length = 0; for (let i = 2; i < way.length; i += 2) this.track.push({ x: way[i], z: way[i + 1] }); this.track.push({ ...ground.gate });
    const path: Point[] = []; for (let i = 0; i < home.length; i += 2) path.push({ x: home[i], z: home[i + 1] }); ([["Anand", "Vedant"], ["Neel", "Shahbuddin"], ["Parth", "Prathamesh"], ["Prashil"]]).forEach((on, i) => this.flee.push({ bike: i + 1, on, off: false, path: [{ ...ground.gate }, ...path], side: (i % 2 ? 1 : -1) * 0.03 }));
  }
  /** On the scooty. */
  ride() { this.phase = "chase"; this.t = 0; this.game.say(LINES.ride, 3.5); }
  /** The others split up and take their own way home. */
  private run(dt: number) {
    const g = this.game, krish = this.fighters[0].who; if (this.phase === "run" && krish.pose === 0) { const s = g.scooters[0]; if (go(krish, { x: s.x - Math.cos(s.heading) * 0.05, z: s.z - Math.sin(s.heading) * 0.05 }, 0.34, dt) < 0.01) krish.pace = 0; }
    for (const f of this.flee) {
      const b = g.scooters[f.bike], who = f.on.map((n) => g.cast.find((a) => a.name === n)!);
      if (!f.off) { let all = true; for (const a of who) if (a.pose !== 1) { if (go(a, b, 0.36, dt) < 0.02) a.pose = 1; else all = false; } if (all) { f.off = true; b.on = f.on; } continue; }
      if (!f.path.length) continue; if (go(b, f.path[0], 1.45, dt) < 0.03) f.path.shift(); for (const a of who) { a.x = b.x; a.z = b.z; a.heading = b.heading; }
      if (Math.hypot(b.x - g.x, b.z - g.z) > 5 || !f.path.length) { f.path.length = 0; this.park(f.bike, who); }
    }
  }
  /** Already home, behind the wall of Siddhivinayak. */
  private park(i: number, who: Actor[]) { const s = this.game.town.society!, b = this.game.scooters[i]; Object.assign(b, s.at(HALL.mid + (i % 2 ? 0.2 : -0.2) + (i > 2 ? (i % 2 ? 0.1 : -0.1) : 0), 0.33), { heading: s.out + Math.PI, on: [] }); for (const a of who) { const n = this.fighters.findIndex((f) => f.who === a); Object.assign(a, s.at(HALL.mid - 0.13 + n * 0.037, 0.32 + (n % 2) * 0.035), { pose: 0, pace: 0, heading: s.out + Math.PI }); } }
  private drive(dt: number) {
    const g = this.game, j = this.jeep!, chase = this.phase === "chase", last = this.track.at(-1); if (chase && (!last || Math.hypot(last.x - g.x, last.z - g.z) > 0.04)) this.track.push({ x: g.x, z: g.z });
    let gap = 0, p: Point = j; for (const q of this.track) { gap += Math.hypot(q.x - p.x, q.z - p.z); p = q; } this.gap = gap; const want = chase ? 0.87 + Math.max(-0.08, Math.min(0.4, (gap - 1.4) * 0.13)) : (5 / WAIT) * 1.1; j.pace += (want - j.pace) * Math.min(1, dt * 2);
    let step = j.pace * dt; while (this.track.length && step > 0) { const q = this.track[0], d = Math.hypot(q.x - j.x, q.z - j.z); if (d > 0.004) j.heading += turn(Math.atan2(q.z - j.z, q.x - j.x) - j.heading) * Math.min(1, dt * 9); if (d <= step) { j.x = q.x; j.z = q.z; step -= d; this.track.shift(); } else { j.x += ((q.x - j.x) / d) * step; j.z += ((q.z - j.z) / d) * step; step = 0; } }
    if (chase) { const near = gap < 0.7; if ((this.told -= dt) < 0) { if (near) { this.told = 5; g.say(LINES.close[Math.floor(this.random() * 3)], 2.4); } else if (gap > 3) { this.told = 9; g.say(LINES.away, 2.4); } } }
    if (Math.hypot(j.x - g.x, j.z - g.z) < 0.13 || (!chase && !this.track.length)) this.take();
  }
  private take() {
    const g = this.game, j = this.jeep!; this.phase = "caught"; j.pace = 0; this.call("Caught!", 2); g.begin("talk"); const at = { x: j.x + Math.cos(j.heading + 1.5) * 0.07, z: j.z + Math.sin(j.heading + 1.5) * 0.07 }, cop = g.cast.find((a) => a.name === INSPECTOR.name)!; Object.assign(cop, at, { heading: Math.atan2(g.z - at.z, g.x - at.x) }); g.yaw = Math.atan2(at.z - g.z, at.x - g.x) + 0.4; g.speak(LINES.caught.who, LINES.caught.text); g.after(4.5, () => g.stageDone());
  }
  /** In through the gate of Siddhivinayak. */
  safeHome() {
    const g = this.game, s = g.town.society!; this.phase = "home"; this.t = 0; g.begin("talk"); this.flee.forEach((f) => { f.path.length = 0; f.off = true; this.park(f.bike, f.on.map((n) => g.cast.find((a) => a.name === n)!)); }); const me = s.at(HALL.mid + 0.01, 0.29), krish = this.fighters[0].who; Object.assign(krish, s.at(HALL.mid - 0.05, 0.29), { pose: 0, pace: 0, heading: s.out + Math.PI }); Object.assign(g.scooters[0], s.at(HALL.mid - 0.28, 0.33), { on: [], heading: s.out + Math.PI }); g.x = me.x; g.z = me.z; g.heading = s.out + Math.PI; g.yaw = g.heading; g.height = 0;
    // The police drive on along the road.
    this.track.length = 0; const a = s.at(HALL.mid - 1.3, 0.05), b = s.at(HALL.mid + 2.2, 0.05), j = this.jeep!; Object.assign(j, a); j.heading = s.angle; this.track.push(b); g.speak(LINES.hide.who, LINES.hide.text);
    g.after(4.2, () => { this.call("We won!", 3); g.speak(LINES.home.who, LINES.home.text); for (const f of this.fighters) if (f.ours) f.who.arms = [2.9, 2.9]; g.arms = [2.9, 2.9]; g.after(3.4, () => { g.speak(LINES.last.who, LINES.last.text); g.after(3, () => g.stageDone()); }); });
  }

  update(dt: number, input: Input) {
    this.brawl.update(dt, input); if (this.phase === "fight" && (this.brawl.left <= 1 || this.brawl.t > LONG)) this.siren(); if (this.phase === "run" || this.phase === "chase") { this.run(dt); this.drive(dt); }
    if (this.phase === "home") { this.t += dt; const j = this.jeep!, q = this.track[0], d = Math.hypot(q.x - j.x, q.z - j.z); if (d > 0.05) { j.x += ((q.x - j.x) / d) * dt * 0.75; j.z += ((q.z - j.z) / d) * dt * 0.75; } }
  }
  camera(): { from: Point & { y: number }; to: Point & { y: number } } | null {
    const g = this.game, c = Math.cos(g.yaw), s = Math.sin(g.yaw); if (this.phase === "fight") return { from: { x: g.x - c * 0.42, z: g.z - s * 0.42, y: 0.35 }, to: { x: g.x + c * 0.07, z: g.z + s * 0.07, y: 0.02 } };
    if (this.phase === "home") { const h = g.town.society!; return { from: { ...h.at(HALL.mid + 0.16, -0.28), y: 0.2 }, to: { ...h.at(HALL.mid - 0.02, 0.3), y: 0.045 } }; } return null;
  }
  hud(h: Hud) {
    h.big = this.brawl.big; if (this.phase === "run" || this.phase === "chase") h.deadline = -1; if (this.phase === "fight") { h.task = "Fight!"; h.far = `${this.brawl.left} of ${RIVALS.length} still standing`; h.duel = { name: "Them", mine: this.brawl.hp, theirs: this.brawl.mean, warn: this.brawl.hp < 30 }; }
    else if (this.phase === "run") { h.task = "Run to the scooty!"; h.far = `Police ${metres(this.gap)} away`; } else if (this.phase === "chase") { h.task = "Reach Siddhivinayak!"; h.riding = `Police ${metres(this.gap)} behind`; } else { h.task = this.phase === "home" ? "Home, Siddhivinayak" : this.phase === "caught" ? "Caught" : "The matter"; h.far = h.riding = ""; }
  }
}
