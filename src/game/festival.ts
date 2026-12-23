import { JOBS, NEIGHBOURS } from "../data/home";
import { go, type Actor, type Option } from "./journey";
import { HALL, type Society } from "./society";
import type { Story } from "./story";
import type { Point } from "./town";

/** The aarti: how many claps, and how many make a star. */
export const CLAPS = 14, GOOD = 10;
const BEST = 0.8, MOVES = 12, FRIENDS = ["Krish", "Anand", "Vedant"];
const M = HALL.mid;
/** Along the road and away from it, for everything in the hall. */
export const SPOT = { door: [M, HALL.u0 + 0.12], table: [HALL.v0 + 0.13, 0.71], murti: [M, 0.83], left: [M - 0.16, 0.8], right: [M + 0.16, 0.8], centre: [M, 0.7] } as const;
type Step = "hello" | "table" | "murti" | "left" | "right" | "ready" | "aarti" | "after" | "dance" | "end";
const TASK: Partial<Record<Step, [string, string]>> = { hello: ["Go into the hall", "Ground floor of Siddhivinayak"], table: ["Take the modaks from the table", ""], murti: ["Offer the modaks to Bappa", ""], left: ["Light the lamp on the left", ""], right: ["Light the lamp on the right", ""], ready: ["Stand in front for the aarti", ""] };

/** Ganpati in the hall of the player's building: help, sing the aarti, eat, and dance with the friends. */
export class Festival {
  step: Step = "hello"; /** The plate is in the player's hands, or in front of the murti. */ plate: "table" | "hands" | "murti" = "table"; readonly lamps = [false, false]; claps = 0; beat = 0; hit = false; word = ""; /** Where the mark is, from 0 to 1. */ meter = 0; moves = 0; hop = 0; spin = 0;
  private wordLeft = 0; private t = 0; private danced = 0; private readonly base = new Map<Actor, Point & { heading: number }>();
  constructor(readonly society: Society, private readonly game: Story) {}
  at(k: keyof typeof SPOT): Point { return this.society.at(...(SPOT[k] as unknown as [number, number])); }
  /** Where everyone stands before the player comes. */
  static places(): [string, number, number][] { return [["Krish", M - 0.07, 0.6], ["Anand", M + 0.075, 0.62], ["Vedant", M + 0.02, 0.55], ...NEIGHBOURS.map((n, i): [string, number, number] => [n.name, ...([[M - 0.2, 0.62], [HALL.v0 + 0.15, 0.62], [M + 0.2, 0.6], [M - 0.17, 0.52], [M + 0.24, 0.68], [M - 0.13, 0.7], [M + 0.15, 0.52], [M + 0.27, 0.9]] as [number, number][])[i]])]; }
  target(): Point { return this.at(this.step === "hello" ? "door" : this.step === "table" || this.step === "murti" || this.step === "left" || this.step === "right" ? this.step : "centre"); }
  private close(k: keyof typeof SPOT, r = 0.075) { const p = this.at(k); return Math.hypot(p.x - this.game.x, p.z - this.game.z) < r; }
  private near() { const g = this.game; return g.cast.find((a) => NEIGHBOURS.some((n) => n.name === a.name) && Math.hypot(a.x - g.x, a.z - g.z) < 0.06); }

  options(): [Option | null, Option | null] {
    if (this.step === "aarti") return [{ id: "clap", text: "Clap" }, null]; if (this.step === "dance") return [{ id: "jump", text: "Jump" }, { id: "spin", text: "Spin" }]; if (this.game.mode !== "walk") return [null, null];
    const n = this.near(), talk = n ? { id: "greet", text: `Talk to ${n.name}` } : null, job = this.step === "table" && this.close("table") ? "Take the plate of modaks" : this.step === "murti" && this.close("murti") ? "Offer the modaks" : (this.step === "left" && this.close("left")) || (this.step === "right" && this.close("right")) ? "Light the lamp" : this.step === "ready" && this.close("centre", 0.1) ? "Start the aarti" : "";
    return job ? [{ id: "job", text: job }, talk] : [talk, null];
  }
  press(id: string): boolean {
    const g = this.game;
    if (id === "greet") { const a = this.near(), n = NEIGHBOURS.find((x) => x.name === a?.name); if (n) g.say(`${n.name}: ${n.line}`, 4); return true; }
    if (id === "clap") { if (this.hit) return false; this.hit = true; const off = Math.abs(this.meter - BEST) * this.period; if (off < 0.13) { this.claps++; this.call("On the beat!"); } else this.call(this.meter < BEST ? "Too early" : "Too late"); this.t = 0.2; return true; }
    if (id === "jump" || id === "spin") { if (this.hop > 0 || this.spin > 0) return false; if (id === "jump") this.hop = 0.5; else this.spin = 0.5; this.moves++; return true; }
    if (id !== "job") return false;
    if (this.step === "table") { this.plate = "hands"; g.arms = [1.2, 1.2]; this.then("murti"); g.say(JOBS.modak, 4); }
    else if (this.step === "murti") { this.plate = "murti"; g.arms = null; this.then("left"); g.say(JOBS.lamps, 4); }
    else if (this.step === "left") { this.lamps[0] = true; this.then("right"); }
    else if (this.step === "right") { this.lamps[1] = true; this.then("ready"); g.say(JOBS.ready, 5); }
    else if (this.step === "ready") this.start();
    return true;
  }
  private then(s: Step) { this.step = s; this.game.refresh(); }
  private call(w: string) { this.word = w; this.wordLeft = 0.6; }
  /** One clap takes this long. It gets faster, as it always does. */
  get period() { return 1.25 - Math.min(0.4, this.beat * 0.032); }
  private start() { const g = this.game, p = this.at("centre"); this.step = "aarti"; g.mode = "festival"; g.pace = 0; g.x = p.x; g.z = p.z; g.heading = g.yaw = this.society.out; this.beat = 0; this.meter = 0; this.hit = false; this.gather(); g.news = ""; this.call("Sukhkarta Dukhharta..."); this.wordLeft = 1.4; }
  /** Friends beside the player, the others behind them. */
  private gather() { const s = this.society; this.game.cast.forEach((a, i) => { const f = FRIENDS.indexOf(a.name), p = f >= 0 ? s.at(M + [-0.055, 0.055, 0.11][f], 0.69) : s.at(M - 0.17 + ((i * 0.053) % 0.36), 0.56 + (i % 2) * 0.055); this.base.set(a, { ...p, heading: s.out }); }); }

  update(dt: number) {
    const g = this.game; this.wordLeft -= dt; if (this.wordLeft < 0) this.word = ""; this.t = Math.max(0, this.t - dt);
    if (this.step === "hello" && g.mode === "walk" && this.society.inHall(g) && this.close("door", 0.13)) { g.begin("talk"); const k = g.cast.find((a) => a.name === "Krish")!; g.heading = Math.atan2(k.z - g.z, k.x - g.x); g.yaw = g.heading; g.ask1(JOBS.hello, () => { g.back(); this.then("table"); }); }
    for (const [a, p] of this.base) { if (go(a, p, 0.22, dt) < 0.003) a.heading = p.heading; }
    if (this.step === "aarti") {
      this.meter += dt / this.period; const clap = this.meter > BEST - 0.1 && this.meter < BEST + 0.08; for (const a of g.cast) a.arms = clap ? [1.5, 1.5] : [1.15, 1.15]; g.arms = this.t > 0 ? [1.5, 1.5] : [1.1, 1.1];
      if (this.meter >= 1) { this.meter = 0; this.hit = false; this.beat++; if (this.beat >= CLAPS) this.sung(); }
    }
    if (this.step === "dance") this.dance(dt);
  }
  private sung() { const g = this.game; this.step = "after"; g.arms = null; for (const a of g.cast) a.arms = null; g.begin("talk"); g.ask1(JOBS.prasad, () => { g.energy = 100; g.ask1(JOBS.dance, () => { this.step = "dance"; this.danced = 0; g.mode = "festival"; g.talk = null; this.ring(); }); }); }
  /** A ring to dance in, round the rangoli. */
  private ring() { const s = this.society; this.game.cast.forEach((a, i) => { const f = FRIENDS.indexOf(a.name), n = this.game.cast.length - 4; if (a.name === "Tillu") { this.base.set(a, { ...s.at(M + 0.27, 0.9), heading: s.out + Math.PI }); return; } const w = f >= 0 ? Math.PI * (0.62 + f * 0.38) : 0, p = f >= 0 ? s.at(M + Math.sin(w) * 0.075, 0.69 + Math.cos(w) * 0.075) : s.at(M + ((i - 3) / n - 0.45) * 0.52, i % 2 ? 0.5 : 0.545); this.base.set(a, { ...p, heading: f >= 0 ? s.out + Math.PI : s.out }); }); }
  private dance(dt: number) {
    const g = this.game, bob = (k: number) => (k > 0 ? Math.sin((1 - k / 0.5) * Math.PI) : 0); this.danced += dt; this.hop = Math.max(0, this.hop - dt); this.spin = Math.max(0, this.spin - dt); g.height = 0.003 + bob(this.hop) * 0.028; g.heading = this.society.out + (this.spin ? (1 - this.spin / 0.5) * Math.PI * 2 : 0); const up = 2.5 + Math.sin(this.danced * 11) * 0.5; g.arms = [up, 5 - up];
    g.cast.forEach((a, i) => { const f = FRIENDS.includes(a.name); if (a.name === "Tillu") { a.arms = [1.1 + Math.sin(this.danced * 18) * 0.4, 1.1 - Math.sin(this.danced * 18) * 0.4]; return; } a.y = f ? bob(Math.min(0.5, this.hop + 0.05)) * (this.hop > 0 ? 0.026 : 0) + Math.abs(Math.sin(this.danced * 6 + i)) * 0.004 : Math.abs(Math.sin(this.danced * 6 + i)) * 0.004; if (f && this.spin) a.heading = this.society.out + (1 - this.spin / 0.5) * Math.PI * 2; const w = 2.5 + Math.sin(this.danced * 11 + i) * 0.5; a.arms = f ? [w, 5 - w] : [1.5 + Math.sin(this.danced * 11) * 0.25, 1.5 + Math.sin(this.danced * 11) * 0.25]; });
    if ((this.moves < MOVES || this.hop || this.spin) && this.danced < 20) return;
    this.step = "end"; g.arms = null; g.height = 0; for (const a of g.cast) { a.arms = null; a.y = 0; } g.begin("talk"); g.ask1(JOBS.end, () => { g.stageDone(); });
  }
  task(): [string, string] | null { return this.step === "aarti" ? ["Aarti", `Clap ${Math.min(CLAPS, this.beat + 1)} of ${CLAPS}, ${this.claps} on the beat`] : this.step === "dance" ? ["Dance!", `${Math.min(MOVES, this.moves)} of ${MOVES} steps`] : this.game.mode === "walk" ? TASK[this.step] ?? null : ["Ganpati at Siddhivinayak", ""]; }
}
