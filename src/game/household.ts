import { MUMMY, PUPS, SALUTES } from "../data/bungalow";
import type { Actor, Journey, Option } from "./journey";
import { GATE, HOUSE, type House } from "./house";
import type { Line } from "./lines";
import type { Point } from "./town";

const face = (a: Actor, p: Point, dt: number) => { const w = Math.atan2(p.z - a.z, p.x - a.x) - a.heading; a.heading += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); };

/** Everybody at the bungalow: Mummy, who is resting, two guards at the gate, and two dogs who stay by the door. */
export class Household {
  readonly mummy: Actor; readonly guards: Actor[]; readonly dogs: Actor[]; readonly all: Actor[]; said = 0; private salutes = 0; private bark = 0; private happy = 0; private readonly bed: Point; private readonly jumps = [0, 0]; /** Who is out with the player, and not at home. */ out: (a: Actor) => boolean = () => false;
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
    if (this.near(this.bed, 0.13) && !this.out(this.mummy)) return { id: "mummy", text: "Talk to Mummy" }; const d = this.dogs.find((x) => this.near(x, 0.09)); if (d) return { id: "pat", text: `Pet ${d.name}` };
    return this.guards.some((x) => this.near(x, 0.1) && !this.out(x)) ? { id: "guard", text: "Ask the guard" } : null;
  }
  press(id: string) {
    const g = this.game; if (id === "mummy") { this.speak(MUMMY[this.said++ % MUMMY.length]); g.energy = 100; }
    if (id === "guard") this.speak(SALUTES[this.salutes++ % SALUTES.length]); if (id === "pat") { this.happy = 2.2; g.energy = Math.min(100, g.energy + 10); g.noises.push("bark"); g.say(this.said++ % 2 ? "Nora rolls over for more." : "Simba licks your whole hand."); }
  }
  private speak(l: Line) { const g = this.game; g.say(`${l.who}: ${l.say}`, 6); g.voice = l; }
  update(dt: number) {
    const g = this.game, h = this.house; if (!this.near(h.from, 4)) return; this.bark -= dt; this.happy = Math.max(0, this.happy - dt);
    // Mummy sits up when somebody comes to her.
    if (!this.out(this.mummy)) { const up = !g.storey && this.near(this.bed, 0.2), m = this.mummy; m.pose = up ? 3 : 4; m.heading = up ? h.angle : h.out + Math.PI; m.y = up ? 0.006 : 0.026; const b = up ? h.at(0.012, 0.836) : this.bed; m.x = b.x; m.z = b.z; }
    for (const a of this.guards) { if (this.out(a)) continue; const close = this.near(a, 0.42); if (close) face(a, g, dt); else { const w = h.out + Math.PI - a.heading; a.heading += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 2); } a.arms = close && !g.storey && !g.atHome ? [0, 2.5] : null; }
    // The dogs jump for joy when they are petted, and lie by the door otherwise.
    this.dogs.forEach((d, i) => { this.jumps[i] += dt; const joy = this.happy > 0 && this.near(d, 0.3); d.pose = joy ? 0 : 2; d.y = joy ? Math.abs(Math.sin(this.jumps[i] * 9 + i)) * 0.016 : 0; if (joy) face(d, g, dt); });
    if (this.bark < 0 && this.happy) { this.bark = 0.55 + Math.random() * 0.4; g.noises.push("bark"); }
  }
}
