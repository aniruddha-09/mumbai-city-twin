import { BACKSEAT, CHATS, DOGS, PLACES, QUESTIONS, type Activity, type Question, type Stage, type Tale } from "../data/my-life";
import { place } from "../sim/scenarios";
import { Journey, metres, turn, type Actor, type Hud, type Input, type Option, type Scooter, type View } from "./journey";
import { planTrip, type Ground, type Point, type Spot, type Town } from "./town";

export const spotOf = (key: string): Spot => { const p = PLACES[key], [x, z] = place(p.lon, p.lat); return { name: p.name, x, z }; };
const TOP = 1.0, FAST = 1.35, HOUR = 3600, QUIZ = 5;
/** Moves someone towards a point and turns them that way. Returns how far is left. */
function go(a: Actor | Scooter, to: Point, pace: number, dt: number) { const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), step = Math.min(d, pace * dt); if (d > 0.001) { a.x += (dx / d) * step; a.z += (dz / d) * step; a.heading += turn(Math.atan2(dz, dx) - a.heading) * Math.min(1, dt * 10); } if ("pace" in a) { a.pace = d > 0.01 ? pace : 0; a.stride += step; } return d - step; }

/** A day from the player's own life: trips with something to do at the end of them. Being late costs a star but does not end the day. */
export class Story extends Journey {
  private stage = 0; private doing: Activity | null = null; private speed = 0; bumps = 0; private hit = 0; private slow = 0; private readonly trail: Point[] = []; private lateOnce = false;
  private quiz: Question[] = []; private asked = 0; right = 0; private pause = 0; private next: (() => void) | null = null; private flip = false; private answer: ((first: boolean) => void) | null = null; private replies: [string, string] | null = null;
  fetched = 0; private missed = 0; private air: { dx: number; dz: number; left: number; up: number } | null = null; private carrier: Actor | null = null; private thief: Actor | null = null; private chase = 0; private wander = 0; private holding = false;

  constructor(town: Town, trainLines: number[], readonly tale: Tale, private readonly random: () => number = Math.random) {
    super(town, trainLines, spotOf(tale.from), Story.goal(town, tale.stages[0].to), "normal", { time: tale.start * HOUR, money: tale.money, deadline: tale.stages[0].by * HOUR, quiet: !tale.fight });
    this.gates = [...new Set([tale.from, ...tale.stages.map((s) => s.to)])].map((k) => ({ ...spotOf(k), ...(town.grounds.get(k)?.gate ?? {}) }));
    this.scene();
  }
  /** Where a trip ends: at the gate of the open ground if the place has one. */
  private static goal(town: Town, key: string): Spot { return { ...spotOf(key), ...(town.grounds.get(key)?.gate ?? {}) }; }
  /** Not there yet while the trip itself is being set up. */
  private get now() { return (this.tale as Tale | undefined)?.stages[this.stage] as Stage; }
  private get ground(): Ground | undefined { return this.town.grounds.get(this.now.to); }
  private actor(name: string) { return this.cast.find((a) => a.name === name)!; }
  private add(name: string, at: Point, heading: number, dog = false, pose: Actor["pose"] = 0) { this.cast.push({ name, dog, x: at.x, z: at.z, heading, pace: 0, stride: 0, pose, ball: false }); }
  private speak(who: string, text: string) { this.talk = { who, text }; }

  /** Puts everyone in their place at the start. */
  private scene() {
    if (this.now.scooty) {
      this.stands.splice(0, this.stands.length, ...this.stands.filter((s) => Math.hypot(s.x - this.x, s.z - this.z) > 1.2)); // room for the scooties
      const k = this.town.kerb(this.x, this.z, 0.42), r = this.town.nearestRoad(k.x, k.z), into = Math.atan2(r.z - k.z, r.x - k.x), way = this.heading, dir = Math.cos(way - k.angle) >= 0 ? k.angle : k.angle + Math.PI;
      for (const [i, on] of [["Krish"], ["Anand", "Vedant"]].entries()) this.scooters.push({ x: k.x + Math.cos(into) * 0.055 - Math.cos(dir) * i * 0.17, z: k.z + Math.sin(into) * 0.055 - Math.sin(dir) * i * 0.17, heading: dir, on: i ? on : [] });
      ["Krish", "Anand", "Vedant"].forEach((n, i) => this.add(n, { x: k.x - Math.cos(into) * 0.02 - Math.cos(dir) * (i * 0.075 - 0.02), z: k.z - Math.sin(into) * 0.02 - Math.sin(dir) * (i * 0.075 - 0.02) }, into + Math.PI)); this.scooters[1].on = [];
      this.heading = this.yaw = Math.atan2(this.scooters[0].z - this.z, this.scooters[0].x - this.x); this.speak("Krish", "There you are! Your turn to drive.");
    }
    for (const s of this.tale.stages) {
      const g = this.town.grounds.get(s.to); if (!g || !s.activity) continue; const at = (f: number, side: number) => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side });
      if (s.activity.kind === "study") this.add(s.activity.friend, at(-0.02, 0.075), g.out - Math.PI / 2);
      if (s.activity.kind === "fetch") DOGS.forEach((d, i) => this.add(d.name, at(-0.35, i ? 0.08 : -0.08), g.out + Math.PI, true, 2));
    }
  }

  target(): Point { if (this.now?.scooty && this.mode === "walk" && !this.doing) return this.scooters[0]; const g = this.doing && this.ground; return g ? g : super.target(); }

  get quietGoal() { return !!this.doing; }
  protected arrive() { if (this.doing || (this.now.scooty && this.mode === "walk")) return; this.reach(); }
  protected tooLate() { if (this.doing) return; this.lateOnce = true; this.say(this.now.to === "college" ? "The first lecture has started without you." : "You are late now. Keep going.", 6); }
  /** The end of a trip. */
  private reach() {
    const a = this.now.activity, g = this.ground; this.pace = 0; if (!a || !g) { this.nextStage(); return; }
    this.doing = a; const at = (f: number, side: number) => ({ x: g.x + Math.cos(g.out) * f - Math.sin(g.out) * side, z: g.z + Math.sin(g.out) * f + Math.cos(g.out) * side }), put = (p: Point) => { this.x = p.x; this.z = p.z; };
    if (a.kind === "study") {
      put(at(-0.02, -0.085)); this.heading = g.out + Math.PI / 2; this.yaw = this.heading + 0.5; this.mode = "act"; this.speak(a.friend, "Finally! Exam is on Monday. I ask, you answer."); this.quiz = [...QUESTIONS].sort(() => this.random() - 0.5).slice(0, QUIZ); this.after(2.6, () => this.ask());
    } else if (a.kind === "fetch") {
      put(at(-0.45, 0)); this.heading = this.yaw = g.out; this.holding = true; this.mode = "walk"; this.say("Nora and Simba have seen you!", 4);
    } else {
      this.mode = "act"; this.speed = 0; put(at(-0.12, 0)); this.heading = g.out; this.yaw = g.out + 0.45; this.scooters.forEach((s, i) => { Object.assign(s, at(-0.4, i ? 0.22 : -0.22)); s.heading = g.out + 0.6; s.on = []; });
      for (const [i, n] of ["Krish", "Anand", "Vedant"].entries()) { const p = at([-0.06, 0.03, -0.06][i], [-0.1, 0, 0.1][i]), f = this.actor(n); f.x = p.x; f.z = p.z; f.pose = 0; f.heading = Math.atan2(this.z - p.z, this.x - p.x); f.pace = 0; }
      this.replies = [`Order four cutting chai, ₹${a.price}`, "Only talk"]; this.speak("Krish", "Parked! Smell that chai?"); this.answer = (first) => { if (first && this.money >= a.price) { this.money -= a.price; this.energy = 100; this.speak("Krish", "Four cutting, extra adrak!"); } else this.speak("Krish", "Fine, fine. Saving money, are we?"); this.after(1.8, () => this.chat(0)); };
    }
  }
  private nextStage() {
    this.doing = null; this.talk = null; this.replies = null; this.answer = null; this.ball = null;
    if (this.stage === this.tale.stages.length - 1) { this.finish(true); return; }
    this.stage++; const s = this.now, to = Story.goal(this.town, s.to); this.work = { name: to.name, ...(({ x, z }) => ({ x, z }))(this.town.grounds.has(s.to) ? to : this.town.kerb(to.x, to.z)) }; this.deadline = s.by * HOUR; this.steps.splice(0, this.steps.length, ...planTrip(this.town, this, this.work).steps); this.step = 0; this.mode = "walk"; this.replan = 0; this.ticket = false;
  }
  protected finish(onTime: boolean) {
    super.finish(onTime); this.late = false; const s = this.tale.id, third = s === "college" ? this.right >= 4 : s === "office" ? this.money >= 120 : s === "dogs" ? this.missed === 0 : this.bumps === 0; this.stars = 1 + (this.lateOnce ? 0 : 1) + (third ? 1 : 0);
  }
  get inTime() { return !this.lateOnce; }

  // ---- Talking -----------------------------------------------------------------------------------------------------

  private after(seconds: number, then: () => void) { this.pause = seconds; this.next = then; }
  private ask() {
    const q = this.quiz[this.asked]; this.flip = this.random() < 0.5; this.replies = this.flip ? [q.wrong, q.right] : [q.right, q.wrong]; this.speak("Rishiraj", q.ask);
    this.answer = (first) => {
      const ok = first !== this.flip; if (ok) this.right++; this.speak("Rishiraj", `${ok ? "Correct!" : `No, it is ${q.right}.`} ${q.after}`); this.asked++;
      this.after(2.4, () => { if (this.asked < this.quiz.length) this.ask(); else { this.speak("Rishiraj", this.right >= 4 ? "You are ready. Canteen?" : "One more round after the canteen."); this.after(2.6, () => this.nextStage()); } });
    };
  }
  private chat(i: number) {
    const c = CHATS[i]; if (!c) { this.speak("Vedant", "Chalo, it is getting late. Home?"); this.after(2, () => this.nextStage()); return; }
    this.speak(c.who, c.text); this.replies = c.replies; this.answer = (first) => { this.speak(c.who, c.then[first ? 0 : 1]); this.after(1.9, () => this.chat(i + 1)); };
  }

  // ---- Every frame -------------------------------------------------------------------------------------------------

  protected more(dt: number, input: Input) {
    if (this.next && (this.pause -= dt) < 0) { const f = this.next; this.next = null; f(); }
    if (this.mode === "scooty") this.drive2(dt, input);
    if (this.doing?.kind === "fetch") this.play(dt);
    for (const a of this.cast) if (!a.dog && !this.doing && a.pose === 0 && Math.hypot(a.x - this.x, a.z - this.z) < 0.6) a.heading += turn(Math.atan2(this.z - a.z, this.x - a.x) - a.heading) * Math.min(1, dt * 4);
  }

  /** The scooty: forward and back for speed, left and right to steer. */
  private drive2(dt: number, input: Input) {
    const road = this.town.onRoad(this.x, this.z), top = (input.run ? FAST : TOP) * (road ? 1 : 0.35), want = input.y > 0.1 ? top * Math.min(1, input.y) : input.y < -0.1 ? -0.15 : 0; this.speed += (want - this.speed) * Math.min(1, dt * (want < this.speed ? 3.2 : 1.1));
    this.heading += input.x * dt * 2.3 * Math.min(1, Math.abs(this.speed) * 4) * (this.speed < 0 ? -1 : 1); this.yaw += turn(this.heading - this.yaw) * Math.min(1, dt * 4);
    const step = this.speed * dt, to = { x: this.x + Math.cos(this.heading) * step, z: this.z + Math.sin(this.heading) * step }, p = this.town.slide(this, to, 0.03); this.hit = Math.max(0, this.hit - dt); const back = this.scooters[0].on[1];
    if (Math.hypot(p.x - to.x, p.z - to.z) > 0.004) { if (Math.abs(this.speed) > 0.45) this.bump(); this.speed *= 0.4; }
    for (const v of this.vehicles) { const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz); if (d < 0.075) { p.x = v.x + (dx / (d || 1)) * 0.075; p.z = v.z + (dz / (d || 1)) * 0.075; if (this.speed > 0.35) this.bump(); this.speed *= 0.5; } }
    this.pace = Math.abs(this.speed); this.stride += Math.abs(step); this.x = p.x; this.z = p.z; this.height = 0;
    this.slow = road ? 0 : this.slow + dt; if (this.slow > 2.5) { this.slow = -4; this.say(`${back}: ${BACKSEAT.off}`, 3); }
    const s = this.scooters[0]; s.x = p.x; s.z = p.z; s.heading = this.heading;
    // The second scooty follows in the same tracks.
    const last = this.trail.at(-1); if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 0.03) this.trail.push({ x: p.x, z: p.z });
    const f = this.scooters[1]; let pace = Math.max(0, Math.hypot(f.x - p.x, f.z - p.z) - 0.2) * 5; pace = Math.min(pace, 1.6); while (this.trail.length > 1 && Math.hypot(this.trail[0].x - f.x, this.trail[0].z - f.z) < 0.035) this.trail.shift(); if (pace > 0.02 && this.trail.length) go(f, this.trail[0], pace, dt);
    for (const c of this.scooters) c.on.forEach((n) => { if (n) { const a = this.actor(n); a.x = c.x; a.z = c.z; a.heading = c.heading; } });
    if (Math.hypot(this.work.x - this.x, this.work.z - this.z) < 0.3 && this.speed < 0.75) { this.speed = 0; for (const a of this.cast) a.pose = 0; this.reach(); }
  }
  private bump() { if (this.hit) return; this.hit = 1.5; this.bumps++; this.say(`${this.scooters[0].on[1]}: ${BACKSEAT.bump[(this.bumps - 1) % BACKSEAT.bump.length]}`, 3); }

  /** The dogs run after the ball. Now and then Simba keeps it and has to be caught. */
  private play(dt: number) {
    const g = this.ground!, dogs = this.cast.filter((a) => a.dog), away = Math.hypot(this.x - g.x, this.z - g.z), keep = <T extends Point>(p: T) => { const d = Math.hypot(p.x - g.x, p.z - g.z), k = g.r - 0.05; if (d > k) { p.x = g.x + ((p.x - g.x) / d) * k; p.z = g.z + ((p.z - g.z) / d) * k; } return p; };
    if (away > g.r - 0.02) { this.x = g.x + ((this.x - g.x) / away) * (g.r - 0.02); this.z = g.z + ((this.z - g.z) / away) * (g.r - 0.02); }
    if (this.air && this.ball) { const a = this.air; a.left -= dt; this.ball.x += a.dx * dt; this.ball.z += a.dz * dt; a.up -= dt * 0.62; this.ball.y += a.up * dt; if (this.ball.y < 0.008) { this.ball.y = 0.008; a.up = Math.abs(a.up) * 0.45; a.dx *= 0.6; a.dz *= 0.6; } keep(this.ball); if (a.left < 0) { this.air = null; this.ball.y = 0.008; } }
    this.wander += dt;
    for (const [i, d] of dogs.entries()) {
      const speed = DOGS[i].pace, beside = { x: this.x + Math.cos(this.heading + (i ? 0.7 : -0.7)) * 0.11, z: this.z + Math.sin(this.heading + (i ? 0.7 : -0.7)) * 0.11 }; d.pose = 0;
      if (this.thief === d) {
        const from = Math.atan2(d.z - this.z, d.x - this.x), near = Math.hypot(d.x - this.x, d.z - this.z), edge = Math.hypot(d.x - g.x, d.z - g.z) > g.r - 0.14; this.chase += dt;
        const angle = edge ? Math.atan2(g.z - d.z, g.x - d.x) + (Math.sin(from) > 0 ? 0.9 : -0.9) : from + Math.sin(this.chase * 3) * 0.7; if (near < 0.32) { go(d, keep({ x: d.x + Math.cos(angle) * 0.2, z: d.z + Math.sin(angle) * 0.2 }), 0.27, dt); keep(d); } else { d.pace = 0; d.pose = 2; d.heading += turn(Math.atan2(this.z - d.z, this.x - d.x) - d.heading) * Math.min(1, dt * 6); }
        if (near < 0.075) { d.ball = false; this.thief = null; this.holding = true; this.fetched++; this.say("Got the ball! Simba thinks that was the best part.", 4); }
        else if (this.chase > 14) { d.ball = false; this.thief = null; this.holding = true; this.fetched++; this.missed++; this.say("Simba got bored and dropped the ball at your feet.", 4); }
      } else if (this.carrier === d) {
        if (go(d, beside, speed * 0.8, dt) < 0.02) { d.ball = false; this.carrier = null; this.holding = true; this.fetched++; this.say(`${d.name} brings the ball back. ${["Good dog!", "Again!", "So fast!"][this.fetched % 3]}`, 3); }
      } else if (this.ball) {
        const left = go(d, this.ball, speed * (0.9 + 0.2 * Math.sin(this.fetched * 2.4 + i * 3)), dt);
        if (left < 0.025 && this.ball.y < 0.05) { d.ball = true; this.ball = null; this.air = null; if (i === 1 && this.fetched % 2 === 1) { this.thief = d; this.chase = 0; this.say("Simba will not give the ball back. Catch Simba!", 5); } else this.carrier = d; }
      } else if (go(d, beside, Math.hypot(d.x - beside.x, d.z - beside.z) > 0.2 ? speed * 0.7 : 0.16, dt) < 0.01) { d.pose = this.holding && Math.sin(this.wander * 0.7 + i * 2) > 0.2 ? 2 : 0; d.heading += turn(Math.atan2(this.z - d.z, this.x - d.x) - d.heading) * Math.min(1, dt * 6); }
    }
    const a = this.doing; if (a?.kind === "fetch" && this.fetched >= a.throws && !this.next && this.holding) { this.holding = false; this.say("Both dogs drop down next to you, out of breath.", 4); this.after(2.8, () => this.nextStage()); }
  }

  // ---- The two buttons -----------------------------------------------------------------------------------------------

  options(view: View): [Option | null, Option | null] {
    if (this.mode === "over") return [null, null];
    if (this.doing) {
      if (this.doing.kind !== "fetch") return this.replies && !this.next ? [{ id: "first", text: this.replies[0] }, { id: "second", text: this.replies[1] }] : [null, null];
      const dog = this.cast.find((a) => a.dog && !a.ball && Math.hypot(a.x - this.x, a.z - this.z) < 0.16); return [this.holding ? { id: "throw", text: "Throw the ball" } : null, dog && this.holding ? { id: "pet", text: `Pet ${dog.name}` } : null];
    }
    if (this.mode === "scooty") return [null, null];
    if (this.now.scooty) return this.far() < 0.2 ? [{ id: "ride", text: "Get on the scooty" }, null] : [null, null];
    return super.options(view);
  }
  press(id: string, view: View) {
    if (!this.options(view).some((o) => o?.id === id && !o.off)) return false;
    switch (id) {
      case "first": case "second": { const f = this.answer; this.answer = null; this.replies = null; f?.(id === "first"); return true; }
      case "throw": this.holding = false; this.ball = { x: this.x + Math.cos(this.yaw) * 0.03, z: this.z + Math.sin(this.yaw) * 0.03, y: 0.05 }; this.heading = this.yaw; this.air = { dx: Math.cos(this.yaw) * 0.75, dz: Math.sin(this.yaw) * 0.75, left: 1.3, up: 0.3 }; return true;
      case "pet": { const o = this.options(view)[1]!.text.slice(4); this.energy = Math.min(100, this.energy + 10); this.say(o === "Nora" ? "Nora leans on your leg." : "Simba rolls over for more.", 3); return true; }
      case "ride": this.mode = "scooty"; this.speed = 0; this.x = this.scooters[0].x; this.z = this.scooters[0].z; this.heading = this.yaw = this.scooters[0].heading; this.trail.length = 0; this.scooters[0].on = ["", "Krish"]; this.scooters[1].on = ["Anand", "Vedant"]; for (const a of this.cast) a.pose = 1; this.talk = null; this.replan = 0; this.say(`Krish: ${BACKSEAT.start}`, 3); return true;
    }
    return super.press(id, view);
  }
  hud(view: View): Hud {
    const h = super.hud(view); if (this.doing) { h.far = ""; h.riding = ""; h.deadline = 0; }
    if (this.doing?.kind === "study") { h.task = "Study with Rishiraj"; h.far = `Question ${Math.min(this.asked + 1, QUIZ)} of ${QUIZ}, ${this.right} right`; }
    else if (this.doing?.kind === "chai") h.task = "Chill with Krish, Anand and Vedant";
    else if (this.doing?.kind === "fetch") { h.task = this.thief ? "Catch Simba!" : "Play with Nora and Simba"; h.far = `${this.fetched} of ${this.doing.throws} throws`; }
    else if (this.now.scooty) { h.task = this.mode === "scooty" ? this.now.task ?? `Ride to ${this.work.name}` : "Go to the scooty"; h.far = metres(this.far()); h.riding = this.mode === "scooty" ? `${Math.round(this.pace * 36)} km/h` : ""; }
    return h;
  }
}
