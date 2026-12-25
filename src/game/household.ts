import { MUMMY, PUPS, SALUTES } from "../data/bungalow";
import type { Actor, Journey, Option } from "./journey";
import { GATE, HOUSE, type House } from "./house";
import type { Line } from "./lines";
import type { Point } from "./town";

const step = (a: Actor, to: Point, pace: number, dt: number) => { const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), s = Math.min(d, pace * dt); if (d > 0.001) { a.x += (dx / d) * s; a.z += (dz / d) * s; const w = Math.atan2(dz, dx) - a.heading; a.heading += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 10); } a.pace = d > 0.01 ? pace : 0; a.stride += s; return d - s; };
const face = (a: Actor, p: Point, dt: number) => { const w = Math.atan2(p.z - a.z, p.x - a.x) - a.heading; a.heading += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); };

/** Everybody at the bungalow: Mummy, who is resting, two guards at the gate, and two dogs that come running every time. */
export class Household {
  readonly mummy: Actor; readonly guards: Actor[]; readonly dogs: Actor[]; readonly all: Actor[]; /** The dogs have said hello on this visit. */ greeted = false; said = 0; private saluted = false; private salutes = 0; private bark = 0; private happy = 0; private away = true; private readonly bed: Point; /** Asks Mummy for something else than her usual lines. */ next: (() => Line | null) | null = null; private readonly jumps = [0, 0];
  constructor(private readonly house: House, private readonly game: Journey) {
    const make = (name: string, v: number, u: number, heading: number, pose: Actor["pose"] = 0, dog = false): Actor => ({ ...house.at(v, u), name, dog, heading, pace: 0, stride: 0, pose, ball: false });
    this.bed = house.at(-0.008, 0.808); this.mummy = make("Mummy", -0.008, 0.808, house.out + Math.PI, 4); this.mummy.y = 0.026;
    this.guards = [make("Guard Sawant", GATE.v - GATE.half - 0.045, 0.262, house.out + Math.PI), make("Guard More", GATE.v + GATE.half + 0.045, 0.262, house.out + Math.PI)];
    this.dogs = PUPS.map((d, i) => make(d.name, HOUSE.door + 0.08 + i * 0.05, 0.55, house.out + Math.PI, 2, true)); this.all = [this.mummy, ...this.guards, ...this.dogs];
  }
  private near(a: Point, r: number) { return Math.hypot(a.x - this.game.x, a.z - this.game.z) < r; }
  /** What can be done with whoever is close. */
  option(): Option | null {
    const g = this.game; if (g.storey || !this.near(this.house.from, 2.4)) return null;
    if (this.near(this.bed, 0.13)) return { id: "mummy", text: "Talk to Mummy" }; const d = this.dogs.find((x) => this.near(x, 0.09)); if (d && this.greeted) return { id: "pat", text: `Pet ${d.name}` };
    return this.guards.some((x) => this.near(x, 0.1)) ? { id: "guard", text: "Ask the guard" } : null;
  }
  press(id: string) {
    const g = this.game; if (id === "mummy") { const l = this.next?.() ?? MUMMY[this.said++ % MUMMY.length]; this.speak(l); g.energy = 100; }
    if (id === "guard") this.speak(SALUTES[this.salutes++ % SALUTES.length]); if (id === "pat") { this.happy = 2.2; g.energy = Math.min(100, g.energy + 10); g.noises.push("bark"); g.fun("dog"); if (!g.meme) g.say(this.said++ % 2 ? "Laddu rolls over for more." : "Jalebi licks your whole hand."); }
  }
  private speak(l: Line) { const g = this.game; g.say(`${l.who}: ${l.say}`, 6); g.voice = l; }
  update(dt: number) {
    const g = this.game, h = this.house, far = Math.hypot(g.x - h.from.x, g.z - h.from.z); if (far > 4) { this.away = true; this.greeted = this.saluted = false; return; }
    const here = far < 1.5 || h.onPlot(g, 0.15); this.bark -= dt; this.happy = Math.max(0, this.happy - dt);
    // Mummy sits up when somebody comes to her.
    const up = !g.storey && this.near(this.bed, 0.2), m = this.mummy; m.pose = up ? 3 : 4; m.heading = up ? h.angle : h.out + Math.PI; m.y = up ? 0.006 : 0.026; const b = up ? h.at(0.012, 0.836) : this.bed; m.x = b.x; m.z = b.z;
    this.guards.forEach((a, i) => { const close = this.near(a, 0.42); if (close) face(a, g, dt); else { const w = h.out + Math.PI - a.heading; a.heading += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 2); } a.arms = close && !g.storey && !g.atHome ? [0, 2.5] : null; if (close && i === 0 && !this.saluted && g.mode !== "act") { this.saluted = true; if (!g.talk && !g.voice) this.speak(SALUTES[this.salutes++ % SALUTES.length]); } });
    this.dogs.forEach((d, i) => {
      d.y = 0; if (!here || g.storey || (g.mode !== "walk" && g.mode !== "drive")) { // back to their place by the door
        const rest = h.at(HOUSE.door + 0.08 + i * 0.05, 0.55), way = h.way(d, rest); d.pose = step(d, way.length > 2 && Math.hypot(way[1].x - d.x, way[1].z - d.z) < 0.02 ? way[2] : way[1], 0.35, dt) < 0.004 && way.length === 2 ? 2 : 0; return;
      }
      const a = g.heading + (i ? 2.1 : -2.1) + (this.happy ? Math.sin(d.stride * 9) * 0.5 : 0), side = g.mode === "drive" ? 0.11 : 0.062, mine = { x: g.x + Math.cos(a) * side, z: g.z + Math.sin(a) * side }, way = h.way(d, mine), next = way.length > 2 && Math.hypot(way[1].x - d.x, way[1].z - d.z) < 0.03 ? way[2] : way[1], left = Math.hypot(mine.x - d.x, mine.z - d.z);
      if (left > 0.03) { d.pose = 0; step(d, next, left > 0.25 ? PUPS[i].pace : 0.3, dt); const p = h.slide(d, 0, 0.012); d.x = p.x; d.z = p.z; } else { d.pace = 0; face(d, g, dt); d.pose = this.happy ? 0 : 2; }
      // Jumps for joy.
      this.jumps[i] += dt; if (this.happy && left < 0.12) d.y = Math.abs(Math.sin(this.jumps[i] * 9 + i)) * 0.016;
      if (left < 0.1 && !this.greeted) { this.greeted = true; this.happy = 3; this.bark = 0; if (this.away) { this.away = false; g.fun("dog"); if (!g.meme && !g.news) g.say("Laddu and Jalebi are so happy that you are home!", 4); } }
    });
    if (this.bark < 0 && this.happy) { this.bark = 0.55 + Math.random() * 0.4; g.noises.push("bark"); }
  }
}
