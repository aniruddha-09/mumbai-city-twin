import { gangOf, NICKNAMES } from "../data/gangs";
import type { Activity } from "../data/my-life";
import { FINALE } from "../data/ten-days";
import { Battle } from "./battle";
import { Brawl, CART, fighter, onGround, openGround, type Fighter } from "./brawl";
import type { Hud, Input, Option } from "./journey";

export type Party = Extract<Activity, { kind: "visarjan" }>;
/** Where Bappa waits on the truck, and where the water begins. */
export const TRUCK = { f: 0.17, side: 0.26, r: 0.085 }, SHORE = 0.31;
const CHANT = 2.8, MOST_FOES = 14, MOST_FRIENDS = 12;

/** The last evening: everybody on the beach, whoever is still angry, and Bappa going into the sea. */
export class Visarjan extends Battle {
  /** How far Bappa is, from 0 on the truck to 1 under water. */ walk = 0; private said = 0;
  get party() { return this.game.tale.stages[0].activity as Party; }
  get calm() { return !this.party.rivals.length; }
  protected get yaw() { return this.ground.out + 0.5; }
  protected set(): Brawl {
    const { ground: g, gang, game, party, random } = this, fighters: Fighter[] = [], { rivals } = party; gang.area = "Aksa beach"; gang.id = "beach";
    const spot = (i: number) => onGround(g, -0.1 + (i % 2 ? 1 : -1) * (0.085 + Math.floor((i % 6) / 2) * 0.075), -0.05 - Math.floor(i / 6) * 0.075);
    (game.tale.team ?? ["Neel"]).forEach((n, i) => fighters.push(fighter(this.friend(n, spot(i), g.out + Math.PI / 2), true, i, random)));
    for (const id of party.guests.slice(0, MOST_FRIENDS - fighters.length)) { const x = gangOf(id), a = this.actor(x.leader, spot(fighters.length), g.out + Math.PI / 2, { shirt: x.colour, trousers: "#2a2c33" }); a.rival = false; fighters.push(fighter(a, true, fighters.length, random)); }
    const n = rivals.length ? Math.min(MOST_FOES, 5 + rivals.length * 3, fighters.length * 2 + 2) : 0;
    NICKNAMES.slice(0, n).forEach((name, i) => { const a = this.foe(name, onGround(g, -0.32 + (i % 5) * 0.09, 0.1 + Math.floor(i / 5) * 0.07), g.out - Math.PI / 2); a.look = { shirt: gangOf(rivals[i % rivals.length]).colour, trousers: "#2a2c33" }; fighters.push(fighter(a, false, i, random)); });
    // The other leaders fight with their boys. The angriest one waits until the end.
    rivals.slice(1).forEach((id, i) => { const x = gangOf(id), a = this.actor(x.leader, onGround(g, -0.24 + i * 0.12, 0.32), g.out - Math.PI / 2, { shirt: "#17181a", trousers: x.colour }); a.rival = true; fighters.push(fighter(a, false, i, random, { hp: 150 })); });
    const boss = this.chief(rivals.length ? onGround(g, -0.1, 0.04) : { x: 900, z: 900 }, g.out - Math.PI / 2); if (!rivals.length) boss.gone = true; fighters.push(boss);
    if (party.dogs) ["Nora", "Simba"].forEach((d, i) => game.add(d, onGround(g, -0.4, -0.16 - i * 0.07), g.out, true, 2));
    Object.assign(game, onGround(g, -0.1, -0.05)); game.heading = game.yaw = g.out + Math.PI / 2; game.height = 0.003;
    const mild = (v: number) => Math.min(1.3, v); return new Brawl(game, openGround(g, [TRUCK], CART), fighters, { ammo: gang.cart, pace: mild(gang.pace), hit: mild(gang.hit), tough: mild(gang.tough), shouts: FINALE.shouts }, random);
  }
  begin() {
    const g = this.game, { hello } = FINALE; if (this.calm) { g.ask1({ ...hello, then: ["All for Bappa.", "After. First the sea."] }, () => { g.speak(FINALE.calm.who, FINALE.calm.text); g.after(3.6, () => this.ready()); }); return; }
    g.ask1(hello, () => { g.speak(this.gang.leader, FINALE.threat); g.after(2.6, () => this.start()); });
  }
  protected start() { super.start(); this.game.say(`Neel: ${FINALE.guard}`, 4); }
  protected words() { const g = this.game, b = this.brawl.boss!; g.speak(b.who.name, FINALE.beaten); g.after(3.2, () => { g.speak(FINALE.yes.who, FINALE.yes.text); g.after(2.8, () => { b.gone = true; this.ready(); }); }); }
  protected lost(who: string) { super.lost(who, FINALE.boast); }
  /** Everybody at the edge of the water. */
  private ready() {
    const { ground: m, game: g } = this; this.phase = "flag"; this.t = 0; g.talk = null; g.replies0();
    this.brawl.fighters.filter((f) => f.ours).forEach((f, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); Object.assign(f.who, onGround(m, 0.05 - (k % 2) * 0.075, TRUCK.side + s * (0.095 + k * 0.05)), { pose: 0, pace: 0, lean: 0, heading: m.out, arms: null }); });
    g.cast.filter((a) => a.dog).forEach((a, i) => Object.assign(a, onGround(m, -0.04, TRUCK.side - 0.075 - i * 0.05), { heading: m.out })); Object.assign(g, onGround(m, 0.0, TRUCK.side)); g.heading = m.out;
  }
  options(): [Option | null, Option | null] | null { return this.phase === "flag" ? [this.t || this.said >= FINALE.chants.length ? null : { id: "flag", text: FINALE.chants[this.said] }, null] : super.options(); }
  press(id: string) {
    if (id !== "flag") return this.brawl.press(id); if (this.t || this.said >= FINALE.chants.length) return false; const g = this.game; this.t = 0.001; g.talk = null; this.brawl.call(FINALE.answers[this.said], 2.2); this.cheer();
    g.after(CHANT, () => { this.said++; this.t = 0; for (const f of this.brawl.fighters) f.who.arms = null; g.arms = null; if (this.said < FINALE.chants.length) return; g.speak(FINALE.home.who, FINALE.home.text); g.after(4, () => this.end()); }); return true;
  }
  update(dt: number, input: Input) {
    super.update(dt, input); if (this.phase !== "flag") return; const to = (this.said + Math.min(1, this.t / CHANT)) / FINALE.chants.length; this.walk += (to - this.walk) * Math.min(1, dt * 3);
    if (this.t) { const up = 2.6 + Math.sin(this.t * 10) * 0.4; this.game.arms = [up, up]; this.brawl.fighters.forEach((f, i) => { if (f.ours) { const k = 2.5 + Math.sin(this.t * 10 + i) * 0.5; f.who.arms = [k, 5 - k]; } }); }
  }
  camera() { if (this.phase === "flag" || this.phase === "won") return { from: { ...onGround(this.ground, -0.5 + this.walk * 0.06, TRUCK.side - 0.17), y: 0.2 }, to: { ...onGround(this.ground, 0.4, TRUCK.side + 0.02), y: 0.04 } }; return super.camera(); }
  hud(h: Hud) { super.hud(h); if (this.phase === "fight") h.task = FINALE.guard; else if (this.phase === "flag" || this.phase === "won") h.task = FINALE.task; else if (this.phase === "talk") h.task = "Visarjan"; }
}
