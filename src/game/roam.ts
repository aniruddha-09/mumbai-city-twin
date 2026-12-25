import { ERRAND, TOUR } from "../data/bungalow";
import { place } from "../sim/scenarios";
import { GATE, HOUSE } from "./house";
import { Journey, type Hud, type Input, type Option, type View } from "./journey";
import type { Point, Town } from "./town";

/** A day at one's own bungalow: the dogs, Mummy's jalebi, and then Mumbai with whatever stands in the garage. */
export class Roam extends Journey {
  stage: "dogs" | "ask" | "stall" | "back" | "tour" = "dogs"; seenPlaces = 0; private readonly stall: Point; private readonly places: { name: string; x: number; z: number }[];
  constructor(town: Town, trainLines: number[]) {
    const v = town.villa!, gate = { name: "Yadav Villa", ...v.at(GATE.v, 0.05) }; super(town, trainLines, gate, gate, "normal", { time: 9 * 3600, money: 500, deadline: 0, quiet: true });
    const from = v.at(GATE.v, 0.16); this.x = from.x; this.z = from.z; this.heading = this.yaw = v.out; this.gates = []; this.stall = this.stands.filter((s) => s.kind === "food" && s.name === "Goregaon").sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
    this.places = TOUR.map((t) => { const [x, z] = place(t.lon, t.lat), k = town.kerb(x, z); return { name: t.name, x: k.x, z: k.z }; });
    this.household!.next = () => { if (this.stage === "ask") { this.to("stall"); return ERRAND.ask; } if (this.stage === "back") { this.money += ERRAND.gift; this.noises.push("coin"); this.to("tour"); return ERRAND.thanks; } return null; }; this.to("dogs");
  }
  private to(stage: Roam["stage"]) {
    this.stage = stage; const v = this.town.villa!, bed = { name: "Mummy", ...v.at(0.05, 0.83) }; this.work = stage === "dogs" ? { name: "the front door", ...v.at(HOUSE.door, 0.5) } : stage === "stall" ? { name: "the stall at Goregaon station", x: this.stall.x, z: this.stall.z } : stage === "tour" ? this.places[this.seenPlaces] : bed; this.byRoad(); this.replan = 0;
  }
  protected newWay() { this.byRoad(); }
  protected get stays() { return this.stage === "tour"; }
  protected arrive() { /* every stage ends with something to do */ }
  protected more(dt: number, input: Input) {
    super.more(dt, input); if (this.stage === "dogs" && this.household!.greeted && this.far() < 0.45) { this.to("ask"); this.say("Laddu and Jalebi missed you! Mummy is resting inside. Go and say hello.", 7); }
    if (this.stage === "tour" && this.far() < (this.mode === "drive" ? 0.55 : 0.3)) { const here = this.places[this.seenPlaces++]; this.noises.push("coin"); if (this.seenPlaces === this.places.length) { this.finish(true); this.stars = 1 + (this.bumps <= 12 ? 1 : 0) + (this.bumps <= 5 ? 1 : 0); return; } this.to("tour"); this.say(`${here.name}, done! Next: ${this.work.name}.`, 6); }
  }
  options(view: View): [Option | null, Option | null] {
    const [a, b] = super.options(view); if (this.stage !== "stall" || this.mode !== "walk" || Math.hypot(this.x - this.stall.x, this.z - this.stall.z) > 0.24) return [a, b]; return [{ id: "jalebi", text: `Buy hot jalebi, ₹${ERRAND.price}` }, a];
  }
  press(id: string, view: View) {
    if (id !== "jalebi") return super.press(id, view); if (this.options(view)[0]?.id !== id) return false; this.money -= ERRAND.price; this.noises.push("coin"); this.fun("food", true); this.to("back"); this.say("Half a kilo of jalebi, still hot. Home, before it gets cold!", 6); return true;
  }
  hud(view: View): Hud {
    const h = super.hud(view); if (this.mode !== "walk" && this.mode !== "drive") return h; const go = this.mode === "drive" ? "Drive" : "Walk";
    h.task = this.stage === "dogs" ? "Your dogs are waiting at the door" : this.stage === "ask" ? "Say hello to Mummy" : this.stage === "stall" ? (this.mode === "walk" && this.town.villa!.onPlot(this) ? "Take anything from the garage" : `${go} to the jalebi stall`) : this.stage === "back" ? "Bring Mummy the hot jalebi" : `${this.seenPlaces + 1} of ${this.places.length}: ${this.mode === "drive" ? "drive" : "go"} to ${this.work.name}`; return h;
  }
}
