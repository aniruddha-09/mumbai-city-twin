import { RING, VOWS } from "../data/wedding";
import { turn, type Actor, type Hud, type Option } from "./journey";
import { GATE } from "./house";
import { HEART, type Lot } from "./lots";
import type { Roam } from "./roam";
import { Dance } from "./sports";

export const RING_PRICE = 3000, SHOES = 501, ROUNDS = 7;
/** Where the wedding tent stands on the beach, with the fire in the middle. */
export const MANDAP = { v: 0.72, u: 0.86, half: 0.15 };
const LANE = { v: 0.02, u: 0.5 }, GANG = ["Krish", "Anand", "Vedant", "Neel", "Rishiraj", "Mummy"];
/** The proposal, then the ride, the dance, seven rounds round the fire, and the photo of the whole family. */
export type Stage = "" | "ask" | "yes" | "ride" | "dance" | "phere" | "family";

/** From the ring to the wedding. Nothing of it has to be done. */
export class Vows {
  stage: Stage = ""; /** In wedding clothes. */ dressed = false; /** Friends who are here for this, and go home later. */ readonly crowd: Actor[] = []; round = 0; private angle = 0; private t = 0; private hold = 0; private wait = 25; private line: Hud["talk"] = null; private slow = 0;
  constructor(private readonly g: Roam) {}
  private get done() { return this.g.memory.vow; }
  private has(id: string) { return this.done.includes(id); }
  private mark(id: string) { if (!this.has(id)) this.done.push(id); }
  get beach(): Lot { return this.g.town.lots.find((l) => l.kind === "beach")!; }
  get married() { return this.has("married"); }
  /** The ceremony, and not only the way to it. */ get wedding() { return this.stage === "ride" || this.stage === "dance" || this.stage === "phere" || this.stage === "family"; }
  /** Rockets over the sea. */ get rockets() { return this.stage === "yes" || this.stage === "family"; }
  /** The hour of the day while something happens here: the sun goes down for it. */
  get hour(): number | null { return this.stage === "ask" ? 18.2 : this.stage === "dance" ? 18.05 : this.stage === "phere" ? 18.4 : this.rockets ? 19.2 : null; }

  // ---- The ring --------------------------------------------------------------------------------------------------
  buy() { const g = this.g; if (this.has("ring")) { g.say("You have the ring already.", 4); return false; } if (g.memory.hearts < 100) { g.say(`The ring waits for 100 hearts. You have ${g.memory.hearts}.`, 5); return false; } if (g.money < RING_PRICE) return false; g.pay(RING_PRICE); this.mark("ring"); g.say("The ring is in your pocket. Bot must not see it.", 6); return true; }
  /** What the phone shows about it. */
  get plan(): { title: string; note: string; steps: { text: string; done: boolean }[]; button: string } {
    const g = this.g, has = (id: string) => this.has(id); if (this.wedding) return { title: "Your wedding", note: this.stage === "ride" ? "Ride to Ani's Beach. Everybody is waiting." : "It is happening now.", steps: [], button: this.stage === "ride" ? "Not today" : "" };
    if (this.married) return { title: "Married", note: "Bot lives at Ani's Villa now.", steps: [], button: g.canCall ? "Live the wedding again" : "" }; if (has("yes")) return { title: "The wedding", note: "The answer was yes. Everybody is ready when you are.", steps: [], button: g.canCall ? "Start the wedding" : "" };
    return { title: "The big question", note: g.memory.hearts < 100 && !has("ring") ? `It needs 100 hearts. You have ${g.memory.hearts}.` : "In secret, whenever you like.", steps: [{ text: `Buy a ring at Dil Se Gifts, ₹${RING_PRICE}`, done: has("ring") }, { text: "Show it to Mummy", done: has("mummy") }, { text: "Tell Krish the plan", done: has("krish") }, { text: "Ask Bot at the big red heart on Ani's Beach", done: false }], button: "" };
  }
  options(): Option[] {
    const { g } = this, c = g.company, out: Option[] = []; if (this.stage === "ride" && g.lot === this.beach) return [{ id: "vow:dance", text: "Dance into your wedding" }]; if (this.stage || !this.has("ring") || this.has("yes")) return out; const heard = c.with("Bot") || g.nearBot;
    for (const [id, name, text] of [["mummy", "Mummy", "Show Mummy the ring"], ["krish", "Krish", "Tell Krish the plan"]]) if (!this.has(id) && c.near(name, 0.12) && !(id === "mummy" && g.storey === 0 && !g.atHome && !c.with("Mummy"))) out.push({ id: `vow:${id}`, text, ...(heard ? { off: "Bot can hear you" } : {}) });
    const h = this.beach.at(HEART.v, HEART.u - 0.15); if (c.with("Bot") && Math.hypot(h.x - g.x, h.z - g.z) < 0.4) { const need = !this.has("mummy") ? "Show Mummy the ring first" : !this.has("krish") ? "Tell Krish the plan first" : ""; out.unshift({ id: "vow:ask", text: "Ask the big question", ...(need ? { off: need } : {}) }); } return out;
  }
  press(id: string) {
    const { g } = this; if (id === "vow:mummy" || id === "vow:krish") { const who = id.slice(4) as "mummy" | "krish"; g.tell(VOWS[who], () => { this.mark(who); g.noises.push("coin"); g.say(this.has("mummy") && this.has("krish") ? "Everything is ready. Take Bot to the big red heart." : who === "mummy" ? "Now tell Krish." : "Now show Mummy the ring.", 6); }); return true; }
    if (id === "vow:ask") { this.ask(); return true; } if (id === "vow:dance") { this.dance(); return true; } return false;
  }

  // ---- The question ----------------------------------------------------------------------------------------------
  private place(name: string, v: number, u: number, heading: number, more: Partial<Actor> = {}) { const { g } = this, a = g.company.people.get(name)!; if (name !== "Bot" && g.company.with(name)) g.company.leave(name); Object.assign(a, { ...this.beach.at(v, u), heading, pose: 0, pace: 0, y: 0, lean: 0, arms: null, ...more }); if (name !== "Bot" && !this.crowd.includes(a)) this.crowd.push(a); return a; }
  private alone() { const { g } = this; for (const a of [...g.company.party]) if (a.name !== "Bot") g.company.leave(a.name); }
  private ask() {
    const { g } = this, l = this.beach; this.alone(); this.stage = "ask"; GANG.forEach((n, i) => this.place(n, -1.0 + i * 0.09, 0.5, l.out)); Object.assign(g, l.at(HEART.v - 0.026, HEART.u - 0.26), { heading: l.angle, yaw: l.out, pace: 0, kneel: true }); this.place("Bot", HEART.v + 0.026, HEART.u - 0.26, l.angle + Math.PI);
    g.tell(VOWS.ask, () => this.yes());
  }
  private yes() {
    const { g } = this, l = this.beach; this.stage = "yes"; g.kneel = false; g.noises.push("dhol", "bell"); GANG.forEach((n, i) => this.place(n, HEART.v + (i % 2 ? 1 : -1) * (0.1 + (i >> 1) * 0.055), HEART.u - 0.24 + (i >> 1) * 0.02, l.out + Math.PI));
    this.mark("yes"); g.love(100); g.wrote("proposal"); g.tell(VOWS.yes, () => { this.hold = 6; g.noises.push("dhol"); });
  }

  // ---- The wedding -----------------------------------------------------------------------------------------------
  /** The button in the phone. */
  start() {
    const { g } = this; if (this.wedding) { this.stop(); g.say("Another day, then.", 4); return; } if (!this.has("yes") || !g.canCall) return; g.freeHands(); for (const a of [...g.company.party]) g.company.leave(a.name); this.home(); this.stage = "ride"; this.dressed = true;
    const v = g.town.villa!, at = v.at(GATE.v, -0.02); Object.assign(g, at, { heading: v.out + Math.PI, yaw: v.out + Math.PI, storey: 0 }); g.bring("bullet"); const bike = g.garage.find((b) => b.kind === "bullet")!, off = Math.atan2(at.z - bike.z, at.x - bike.x); Object.assign(g, { x: bike.x + Math.cos(off) * 0.07, z: bike.z + Math.sin(off) * 0.07, heading: off + Math.PI, yaw: off + Math.PI }); g.company.join("Krish"); g.company.gather(); const m = g.company.people.get("Mummy")!; Object.assign(m, { x: g.x + Math.cos(off + 0.9) * 0.06, z: g.z + Math.sin(off + 0.9) * 0.06, heading: off + 0.9 + Math.PI, pose: 0, y: 0 }); this.crowd.push(m); g.tell(VOWS.ride, () => g.goTo("beach"));
  }
  private stop() { this.stage = ""; this.dressed = false; this.g.kneel = false; this.home(); }
  private home() { for (const a of this.crowd) if (!this.g.company.with(a.name)) this.g.company.home(a); this.crowd.length = 0; }
  /** The guests: some dance, the others wait at the tent. */
  private guests() {
    const l = this.beach, all = [...this.g.company.people.keys()].filter((n) => n !== "Bot"), M = MANDAP; this.alone(); this.place("Bot", M.v + 0.06, M.u + 0.05, l.out + Math.PI); let i = 0;
    for (const n of ["Krish", ...all.filter((x) => x !== "Krish")]) { const dances = i < 10, k = i - 10, side = k % 2 ? 1 : -1; if (dances) this.place(n, LANE.v + ((i % 5) - 2) * 0.075 + (i > 4 ? 0.03 : 0), LANE.u + (i > 4 ? 0.17 : 0.085), l.out + Math.PI); else this.place(n, M.v + side * (0.24 + (Math.floor(k / 2) % 2) * 0.07), M.u - 0.17 + Math.floor(k / 2) * 0.042, l.angle + (side > 0 ? Math.PI : 0)); i++; }
  }
  private dance() { const { g } = this; this.guests(); this.stage = "dance"; const l = this.beach; g.begin(() => new Dance(g, l, LANE.v, LANE.u, Math.random, "baraat"), []); g.noises.push("dhol"); }
  /** After the dance. */
  phere() { const { g } = this; this.stage = "phere"; this.round = 0; this.angle = 0; this.line = null; this.circle(0); g.noises.push("bell"); g.tell(VOWS.phere, () => { g.pay(SHOES); this.family(); }); }
  private family() {
    const { g } = this, l = this.beach, back = l.out + Math.PI; this.stage = "family"; Object.assign(g, l.at(HEART.v - 0.024, HEART.u - 0.34), { heading: back, yaw: l.out, pace: 0, arms: null }); this.place("Bot", HEART.v + 0.024, HEART.u - 0.34, back);
    const rest = [...g.company.people.keys()].filter((n) => n !== "Bot" && n !== "Mummy" && n !== "Krish"); this.place("Mummy", HEART.v + 0.078, HEART.u - 0.335, back); this.place("Krish", HEART.v - 0.078, HEART.u - 0.335, back); rest.forEach((n, i) => { const row = i % 2, k = i >> 1; this.place(n, HEART.v + (k % 2 ? 1 : -1) * (0.135 + (k >> 1) * 0.058 - row * 0.03), HEART.u - 0.31 + row * 0.055, back); });
    g.noises.push("dhol", "bell"); g.tell(VOWS.family, () => { this.mark("married"); g.wrote("wedding"); g.noises.push("dhol"); this.hold = 8; });
  }
  private circle(dt: number) {
    const { g } = this, l = this.beach, bot = g.company.bot, put = (a: Point & { heading: number; pace: number; stride: number }, at: number) => { Object.assign(a, l.at(MANDAP.v + Math.cos(at) * 0.062, MANDAP.u + Math.sin(at) * 0.062), { heading: l.angle + at + Math.PI / 2, pace: this.slow, stride: a.stride + this.slow * dt }); };
    put(g, this.angle); put(bot, this.angle - 0.85); g.yaw = l.out; Object.assign(bot, { pose: 0, y: 0, arms: null });
  }
  update(dt: number) {
    const { g } = this; this.t += dt; if (!this.stage && this.crowd.length && g.lot !== this.beach) { this.home(); this.dressed = false; }
    // Bot notices something once.
    if (!this.stage && this.has("ring") && !this.has("yes") && !this.has("close") && g.company.with("Bot") && g.mode === "walk" && !g.talk && !g.menu && (this.wait -= dt) < 0) { this.mark("close"); g.tell(VOWS.close); }
    if (this.stage === "phere") { if (g.talk && g.talk !== this.line) { this.line = g.talk; this.round = Math.min(ROUNDS, this.round + 1); } const left = this.round * Math.PI * 2 - this.angle, want = left > 0.02 ? Math.min(0.13, 0.03 + left * 0.03) : 0; this.slow += (want - this.slow) * Math.min(1, dt * 4); this.angle += (this.slow / 0.062) * dt; this.circle(dt); }
    if (this.stage === "ride" && g.mode === "walk" && !g.talk) g.arms = null;
    if (this.stage === "dance" || this.rockets) this.crowd.forEach((a, i) => { if (this.stage === "dance" && i >= 10) { a.arms = Math.sin(this.t * 7 + i) > 0 ? [1.5, 1.5] : [1.2, 1.2]; return; } const k = this.t * 6 + i * 1.7; a.arms = [1.7 + Math.sin(k) * 1.2, 1.7 + Math.cos(k * 1.1) * 1.2]; a.y = Math.abs(Math.sin(k)) * 0.005; });
    if (this.rockets && !g.talk) g.arms = [0.3, 2.8]; if (this.stage === "ask") { g.heading += turn(this.beach.angle - g.heading); }
    if (this.hold > 0 && (this.hold -= dt) <= 0) { const wed = this.stage === "family"; this.stage = ""; g.arms = null; for (const a of this.crowd) { a.arms = null; a.y = 0; } if (!g.company.with("Bot")) g.company.join("Bot"); g.say(wed ? "Married. Bot lives at Ani's Villa now." : "Bot said yes! The phone has the wedding, under Diary.", 7); }
  }
  /** Nobody can walk off in the middle of it. */ get holds() { return this.hold > 0 || this.stage === "ask" || this.stage === "phere"; }
  camera() {
    const l = this.beach, at = (v: number, u: number, y: number) => ({ ...l.at(v, u), y }), M = MANDAP; switch (this.stage) {
      case "ask": return { from: at(HEART.v + 0.05, HEART.u - 0.6, 0.075), to: at(HEART.v, HEART.u, 0.115) };
      case "yes": return { from: at(HEART.v + 0.04, HEART.u - 0.86, 0.11), to: at(HEART.v, HEART.u, 0.2) };
      case "phere": { const a = -Math.PI / 2 + Math.sin(this.t * 0.12) * 0.45; return { from: at(M.v + Math.cos(a) * 0.36, M.u + Math.sin(a) * 0.36, 0.135), to: at(M.v, M.u, 0.045) }; }
      case "family": return { from: at(HEART.v + 0.03, HEART.u - 1.02, 0.12), to: at(HEART.v, HEART.u, 0.2) };
      default: return null;
    }
  }
  hud(h: Hud) { if (this.stage === "ride") { h.task = this.g.lot === this.beach ? "Everybody is here" : "Ride to your own wedding"; } else if (this.stage === "phere") { h.task = `Round ${Math.max(1, this.round)} of ${ROUNDS}`; } else if (this.stage) h.task = "Ani's Beach"; const hour = this.hour; if (hour !== null) h.time = hour * 3600; }
}
type Point = { x: number; z: number };
export { RING };
