import type { Hud } from "./journey";
import type { Lot } from "./lots";
import type { Roam } from "./roam";

/** The New Year tree on Ani's Beach. The view goes over the sand, past the players, to the tree. */
export const TREE = { v: 0.72, u: 1.06, r: 0.15, high: 0.85 }, EYE = { v: -0.24, u: 0.1 };
const HOUR = 3600, DAY = 24 * HOUR, INDIA = 5.5 * HOUR * 1000, STAND = 0.94, /** From here to there nobody can walk off: half a minute before midnight, and a while after. */ FROM = 30, TO = -18, TRIAL = 25, SIDE = Math.SQRT1_2;
/** The first second of a year in India. */
export const start = (year: number) => Date.UTC(year, 0, 1) - INDIA;
/** The New Year that is next, or that was only just now. */
export function yearOf(now: number) { const y = new Date(now + INDIA).getUTCFullYear(); return now - start(y) < 5 * DAY * 1000 ? y : y + 1; }
/** How long there is to go, as it is written in the sky. */
export function clock(left: number) { const s = Math.max(0, Math.ceil(left)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${two(m)}:${two(s % 60)}` : s >= 60 ? `${m}:${two(s % 60)}` : `${s}`; }

/** New Year's Eve at the tree. It follows the real clock of India, so that everybody has midnight in the same second. */
export class NewYear {
  /** Midnight of a trial. */ private trial: number | null = null; /** Everybody stands at the tree and looks up. */ on = false; /** Looks up at the sky for a while, until the next step. */ look = false; private last = Infinity; private wait = 0; private t = 0; /** Counts up when the photos should open. */ album = 0; private shown = false;
  constructor(private readonly g: Roam, private readonly now: () => number = Date.now) {}
  get beach(): Lot { return this.g.town.lots.find((l) => l.kind === "beach")!; }
  get year() { return yearOf(this.now()); }
  /** Seconds until midnight. Below zero after it. */
  get left() { return ((this.trial ?? start(this.year)) - this.now()) / 1000; }
  /** A trial is running, and not the real night. */ get trying() { return this.trial !== null; }
  /** The tree stands from the week before to a few days after. */
  get tree() { const { left } = this; return this.trying || (left < 12 * DAY && left > -4 * DAY); }
  /** The night itself, with the countdown in the sky. */
  get night() { const { left } = this; return this.trying || (left < 6 * HOUR && left > -3 * HOUR); }
  get rockets() { return this.night && this.left <= 0 && this.left > (this.trying ? -60 : -300); }
  get here() { return this.g.lot === this.beach; }
  /** The hour of the day for the light. */ get hour(): number | null { return this.night ? 22.5 : null; }
  /** Whose names are in the sky. */
  get names() { const all = this.g.together; return all ? [all.me, ...[...all.friends.values()].filter((f) => f.here)].sort((a, b) => (a.id < b.id ? -1 : 1)).map((p) => p.name) : ["Ani"]; }

  private place(i: number, n: number, ahead = 0) { const side = (i - (n - 1) / 2) * 0.05, far = STAND - ahead; return this.beach.at(TREE.v - SIDE * far + SIDE * side, TREE.u - SIDE * far - SIDE * side); }
  private get facing() { return this.beach.angle + Math.PI / 4; }
  private get free() { const { g } = this; return g.together ? g.together.free : g.canCall && !g.sport && !g.talk && !g.menu; }
  /** Puts the player in front of the tree, next to the others. */
  private stand() { const { g } = this, all = g.together, ids = all ? [all.me.id, ...[...all.friends.values()].filter((f) => f.here).map((f) => f.id)].sort() : ["me"]; Object.assign(g, this.place(ids.indexOf(all?.me.id ?? "me"), ids.length), { storey: 0, height: 0, heading: this.facing, yaw: this.facing, pace: 0 }); }
  go() { const { g } = this; if (!this.tree || !this.free) return false; if (g.together?.seat) g.together.press("with:out"); g.freeHands(); this.stand(); g.company.gather(); g.say(this.night ? "The countdown is in the sky." : "The New Year tree. The countdown starts on 31 December.", 5); return true; }
  /** Stands in front of the tree and looks at the countdown. */
  gaze() { if (this.look) { this.look = false; return; } if (!this.go()) return; this.g.say("", 0); this.look = this.night; }
  /** Midnight for a try, for everybody in the room. */
  get canTry() { return this.free && this.tree && !this.trying && (this.left > 900 || this.left < -900); }
  rehearse() { if (!this.canTry) return false; this.begin(TRIAL); this.g.together?.count(TRIAL); this.go(); return true; }
  /** From this player, or from a friend who pressed the button. */
  begin(seconds: number) { if (this.trying || (this.left < 900 && this.left > -900)) return false; this.trial = this.now() + seconds * 1000; this.last = Infinity; this.shown = false; return true; }

  update(dt: number) {
    const { g } = this, { left } = this; this.t += dt; if (this.trying && left < -75) { this.trial = null; this.last = Infinity; this.on = false; return; }
    if (this.tree && !this.on && this.here && !g.vows.wedding) { const l = this.beach, p = l.local(g), v = p.v - TREE.v, u = p.u - TREE.u, d = Math.hypot(v, u); if (d < TREE.r) Object.assign(g, l.at(TREE.v + (d ? v / d : -1) * TREE.r, TREE.u + (d ? u / d : 0) * TREE.r)); }
    if (this.night) {
      const s = Math.ceil(left), was = Math.ceil(this.last); if (s !== was && s > 0 && s <= 10 && (this.here || this.on)) g.noises.push("tick");
      if (left <= 0 && this.last > 0 && left > -5 && Number.isFinite(this.last)) { g.noises.push("boom", "auld"); g.say(`Happy New Year ${this.trying ? "" : this.year}`.trim() + "!", 6); }
      if (this.rockets && this.here && (this.wait -= dt) < 0) { this.wait = 0.5 + Math.random() * 1.1; g.noises.push("boom"); }
    }
    if (this.look && (!this.night || !this.here || g.mode !== "walk" || g.pace > 0.02)) this.look = false; this.last = left; const show = this.night && left < FROM && left > TO;
    if (show && !this.on && this.here && !g.talk && !g.vows.stage && !g.together?.game) { if (g.together?.seat) g.together.press("with:out"); g.freeHands(); this.on = true; this.look = false; this.stand(); }
    if (this.on && !show) { this.on = false; g.arms = null; for (const a of g.company.party) { a.arms = null; a.y = 0; } }
    if (this.on) {
      this.stand(); const up = left <= 0 ? this.t * 6 : 0; g.arms = up ? [1.9 + Math.sin(up) * 0.9, 1.9 + Math.cos(up * 1.1) * 0.9] : null; g.company.party.forEach((a, i) => { const k = up + i * 1.7; Object.assign(a, this.place(i % 2 ? 2.2 + (i >> 1) : -2.2 - (i >> 1), 1, 0.02), { heading: this.facing, pose: 0, pace: 0, lean: 0, y: up ? Math.abs(Math.sin(k)) * 0.005 : 0, arms: up ? [1.9 + Math.sin(k) * 1, 1.9 + Math.cos(k) * 1] : null }); });
      if (left < -3 && !this.shown) { this.shown = true; this.album++; }
    }
  }
  /** Nobody can walk off in the middle of it. */ get holds() { return this.on; }
  camera() { if (!this.on && !this.look) return null; const l = this.beach, s = Math.sin(this.t * 0.15) * 0.05; return { from: { ...l.at(EYE.v + s, EYE.u - s), y: 0.046 }, to: { ...l.at(TREE.v, TREE.u), y: 0.55 } }; }
  hud(h: Hud) { if (!this.night) return; h.time = (DAY - this.left + DAY) % DAY; if (this.on || this.here) h.task = this.left > 0 ? `New Year in ${clock(this.left)}` : "Happy New Year!"; }
}
