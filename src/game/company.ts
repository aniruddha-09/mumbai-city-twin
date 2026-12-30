import { SPECS } from "../data/garage";
import { BOT, GROOM, clothes, COLLEGE, GANG, GUESTS, STAFF } from "../data/goregaon";
import { GATE } from "./house";
import { FLOOR, KATTA, POOL } from "./lots";
import { go, turn, type Actor, type Journey } from "./journey";
import type { Point } from "./town";

export const ROOM = 4;
const GAP = 0.03, APART = 0.075;
type Home = Point & { heading: number; pose: Actor["pose"]; arms?: [number, number] };

/** Everybody of the roleplay: Bot, Mummy, the gang, the college friends, the guards, and the people at the club. All of them can come along. Whoever comes along walks behind the player, sits on the back seat, or takes an auto. */
export class Company {
  readonly party: Actor[] = []; readonly people = new Map<string, Actor>(); readonly guests: Actor[] = []; private readonly homes = new Map<Actor, Home>(); private readonly coming: { who: Actor; left: number }[] = []; private readonly trail: Point[] = []; private hidden = false; private beat = 0;
  /** Where somebody waits when only the player may go in. */ gate: (i: number) => (Point & { heading: number }) | null = () => null;
  constructor(private readonly game: Journey, /** Bot lives at the villa. */ married = false) {
    const h = game.household!; for (const a of [h.mummy, ...h.guards]) { this.people.set(a.name, a); this.homes.set(a, { x: a.x, z: a.z, heading: a.heading, pose: a.pose }); } h.out = (a) => this.party.includes(a);
    const { town } = game, lot = (id: string) => town.lots.find((l) => l.id === id), add = (name: string, h: Home) => { const a: Actor = { name, dog: false, x: h.x, z: h.z, heading: h.heading, pace: 0, stride: 0, pose: h.pose, ball: false, look: clothes(name), soft: true, arms: h.arms ?? null }; game.cast.push(a); this.people.set(name, a); this.homes.set(a, h); return a; };
    const colony = lot("colony")!, bot = lot("bot")!, club = lot("club")!, gym = lot("gym")!, hall = lot("prabodhan"), college = town.grounds.get("college")!;
    const villa = town.villa!; add(BOT.name, { ...(married ? villa.at(GATE.v + 0.12, 0.2) : bot.at(0.05, 0.19)), heading: (married ? villa.out : bot.out) + Math.PI, pose: 0 });
    GANG.forEach((n, i) => { const sit = i < 3, v = sit ? KATTA.v - 0.06 + i * 0.06 : KATTA.v - 0.12 + (i - 3) * 0.075, u = sit ? KATTA.u + 0.045 : KATTA.u - 0.07 - (i % 2) * 0.02; add(n, { ...colony.at(v, u), heading: colony.out + (sit ? Math.PI : 0), pose: sit ? 3 : 0 }); });
    const g = college.gate, c = Math.cos(college.out), s = Math.sin(college.out); COLLEGE.forEach((n, i) => { const side = -0.3 - (i % 3) * 0.07, on = 0.02 + Math.floor(i / 3) * 0.07; add(n, { x: g.x + c * on - s * side, z: g.z + s * on + c * side, heading: college.out + Math.PI + (i - 2) * 0.35, pose: 0 }); });
    const staff: Home[] = [{ ...club.at(0.99, 2.355), heading: club.out + Math.PI, pose: 0, arms: [1.2, 2.9] }, { ...gym.at(-0.13, 0.46), heading: gym.out + Math.PI, pose: 0 }, { ...(hall ?? club).at(hall ? 0.66 : 0.6, hall ? 0.62 : 0.7), heading: club.out + Math.PI, pose: 0 }]; STAFF.forEach((p, i) => this.guests.push(add(p.name, staff[i])));
    // Half of the guests dance, the others sit at the pool.
    GUESTS.forEach((p, i) => { const dances = i < 6, at = dances ? club.at(FLOOR[0] + 0.2 + (i % 3) * 0.4, 1.8 + Math.floor(i / 3) * 0.34) : club.at(POOL.v0 + 0.3 + (i - 6) * 0.32, POOL.u0 - 0.035); this.guests.push(add(p.name, { ...at, heading: dances ? club.out + Math.PI * 0.8 + i : club.out, pose: dances ? 0 : 3 })); });
  }
  get bot() { return this.people.get(BOT.name)!; }
  with(name: string) { return this.party.some((a) => a.name === name); }
  /** Whether somebody is on the way. */ waiting(name: string) { return this.coming.some((c) => c.who.name === name); }
  /** On their feet next to the player, or where they usually are. */
  near(name: string, r: number) { const a = this.people.get(name)!; return !this.hidden && Math.hypot(a.x - this.game.x, a.z - this.game.z) < r; }
  /** Whoever stands closest. Somebody new comes before those who are along already. */
  closest(r = 0.1): Actor | null { let best: Actor | null = null, least = r; if (this.hidden) return null; for (const a of this.people.values()) { const mine = this.party.includes(a); if (!mine && this.game.storey) continue; const d = Math.hypot(a.x - this.game.x, a.z - this.game.z) - (mine ? 0 : 0.05); if (d < least) { least = d; best = a; } } return best; }
  join(name: string) { const a = this.people.get(name)!; if (this.party.includes(a)) return true; if (this.party.length + this.coming.length >= ROOM && !this.waiting(name)) return false; this.party.push(a); a.pose = 0; a.arms = null; return true; }
  /** They come by auto, wherever the player is. */
  call(name: string) { if (this.with(name) || this.waiting(name)) return true; if (this.party.length + this.coming.length >= ROOM) return false; if (this.near(name, 1)) return this.join(name); this.coming.push({ who: this.people.get(name)!, left: 5 }); return true; }
  leave(name: string) { const a = this.people.get(name)!, i = this.party.indexOf(a); if (i >= 0) this.party.splice(i, 1); this.home(a); }
  /** Back to where somebody usually is. */
  home(a: Actor) { const h = this.homes.get(a)!; Object.assign(a, { x: h.x, z: h.z, heading: h.heading, pose: h.pose, y: 0, lean: 0, arms: h.arms ?? null, pace: 0 }); }
  /** After a game: friends stand next to the player again, everybody else goes back. */
  tidy(who: Actor[]) { for (const a of who) if (this.party.includes(a)) { Object.assign(a, { pose: 0, y: 0, lean: 0, arms: null }); } else this.home(a); this.gather(); }
  /** Everybody around the player, when they get out of something. */
  gather() { const g = this.game; this.trail.length = 0; this.party.forEach((a, i) => { const wait = this.gate(i); if (wait) { Object.assign(a, wait, { pose: 0, y: 0, pace: 0 }); return; } const w = g.heading + Math.PI + (i % 2 ? 0.7 : -0.7) * (1 + Math.floor(i / 2)), p = g.town.slide(g, { x: g.x + Math.cos(w) * 0.07, z: g.z + Math.sin(w) * 0.07 }, 0.012); Object.assign(a, { x: p.x, z: p.z, heading: g.heading, pose: 0, y: 0, pace: 0 }); }); }
  /** Who the others are when only one can ride along. */
  get byAuto() { const g = this.game, k = g.wheels?.kind; return !k ? [] : this.party.slice(SPECS[k].car ? (k === "suv" ? 4 : 1) : 1); }

  update(dt: number, playing: Actor[]) {
    const g = this.game; this.beat += dt; this.guests.forEach((a, i) => { if (i < 3 || i >= 9 || playing.includes(a) || this.party.includes(a)) return; a.arms = [1.2 + Math.sin(this.beat * 6 + i) * 1.3, 1.2 + Math.cos(this.beat * 6 + i * 2) * 1.3]; a.y = Math.abs(Math.sin(this.beat * 6 + i)) * 0.003; a.heading += Math.sin(this.beat * 1.5 + i * 2) * dt * 1.4; }); const dj = this.people.get(STAFF[0].name)!; if (!this.party.includes(dj)) dj.arms = [1.2, 2.7 + Math.sin(this.beat * 6) * 0.35];
    for (const c of [...this.coming]) if ((c.left -= dt) < 0 && !this.riding) { this.coming.splice(this.coming.indexOf(c), 1); this.party.push(c.who); Object.assign(c.who, { arms: null, pose: 0 }); this.gather(); g.noises.push("horn"); g.say(`${c.who.name} got out of an auto.`, 4); }
    if (this.riding) { // on the seats, or behind in an auto
      const w = g.mode === "drive" ? g.wheels : null, pillion = w && !SPECS[w.kind!].car ? this.party[0] : null; if (w) { const me = g.woman ? (g.dressed ? "#c4152fw" : "#ffc917w") : g.dressed ? GROOM : ""; w.on = pillion ? [me, pillion.name] : [me]; } for (const a of this.party) if (a === pillion) Object.assign(a, { x: g.x, z: g.z, pose: 1 }); else { a.x = a.z = 900; } this.hidden = true; return;
    }
    if (this.hidden) { this.hidden = false; this.gather(); }
    const end = this.trail.at(-1); if (!end || Math.hypot(end.x - g.x, end.z - g.z) > GAP) { this.trail.push({ x: g.x, z: g.z }); if (this.trail.length > 40) this.trail.shift(); }
    this.party.forEach((a, i) => {
      if (playing.includes(a)) return; const wait = this.gate(i); if (wait) { a.pose = 0; a.y = 0; if (go(a, wait, 0.3, dt) < 0.01) a.heading += turn(wait.heading - a.heading) * Math.min(1, dt * 4); return; } const lot = g.town.lots.find((l) => l.on(a, 0.1)); a.y = g.storey ? g.height : lot?.wet(a) ? -0.026 : 0; const far = Math.hypot(a.x - g.x, a.z - g.z), want = APART * (i * 0.75 + 1), goal = this.trail[Math.max(0, this.trail.length - 1 - Math.round(want / GAP))];
      if (far > 1.6 || !goal) { if (far > 1.6) this.gather(); return; } if (a.pose === 3 && g.pace < 0.01) return; a.pose = 0; const side = i % 2 ? 0.022 : -0.022, h = Math.atan2(g.z - a.z, g.x - a.x), to = { x: goal.x - Math.sin(h) * side, z: goal.z + Math.cos(h) * side }, left = Math.hypot(to.x - a.x, to.z - a.z);
      if (far > want * 0.9 && left > 0.02) go(a, to, far > want + 0.12 ? 0.46 : 0.21, dt); else { a.pace = 0; a.heading += turn(Math.atan2(g.z - a.z, g.x - a.x) - a.heading) * Math.min(1, dt * 4); }
    });
  }
  private get riding() { const m = this.game.mode; return m === "drive" || m === "auto" || m === "bus" || m === "train"; }
}
