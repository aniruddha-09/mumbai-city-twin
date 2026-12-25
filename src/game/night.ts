import { CALL, CAUGHT, LIES, NOBODY, SOUNDS, TALK, UNSURE } from "../data/missing";
import { randomFrom } from "../sim/city";
import { EVENING_ROAD, fare, level, lookOf, NIGHT_ROAD, SLOT, slotAt, slotTime, soundsOf, wears, type Atlas, type Compass, type Look, type Mystery, type Vehicle } from "./mystery";
import type { Recording, Run } from "./recording";

export type Helper = { name: string; x: number; z: number; /** Where they are, or are going to. */ cam: number; busy: string; until: number };
/** One line in the notebook. */
export type Note = { id: number; at: number; who: string; text: string; cam?: number; slot?: number; tone?: "good" | "bad" };
/** What is known for sure about one stop of the way. */
export type Seen = { stop: number; came: boolean; went: boolean };
export type Walker = "krish" | "taker" | { suspect: string } | "other";
type Event = { at: number; run: () => void };

export const DAWN = 28 * 3600 + 5 * 60;
/** What everything costs, in minutes of the night. */
export const COST = { watch: 4, dead: 1, phone: 6, ask: 10, proof: 4, plate: 20, suspect: 4, mistake: 2, search: 15, warned: 40, fight: 35 };
const CLOSE = 2.6;

/** "a orange kurta" is wrong. */
const proper = (t: string) => t.replace(/\b([Aa]) (?=orange|auto|old)/g, "$1n ");
/** The search for Krish, from the moment his friends meet until the first local. Every action takes time. */
export class Night {
  now: number; dawn = DAWN; phase: "search" | "found" | "home" | "late" = "search"; readonly notes: Note[] = []; readonly helpers: Helper[]; readonly seen: Seen[] = []; readonly watched = new Set<string>(); readonly asked = new Set<number>(); readonly proved = new Set<number>(); readonly claims = new Map<string, "said" | "true">(); readonly out = new Set<string>();
  /** Vehicles whose plate is known, and the ones already searched for. */ readonly plates: Vehicle[] = []; readonly searched = new Set<string>(); /** Trains he is known to have taken. */ readonly rides: Run[] = []; /** Heard behind his voice. */ sounds: string[] | null = null; dogs: { cam: number; until: number } | null = null; wrong = 0; readonly tried = new Set<number>(); named = "";
  private events: Event[] = []; private ids = 0; private readonly random: () => number;
  constructor(readonly mystery: Mystery, readonly atlas: Atlas, readonly tape: Recording, private readonly areas: string[], college: { x: number; z: number }) {
    const m = mystery; this.random = randomFrom(m.seed + 17); this.now = level(m.level).start; const { home } = atlas;
    this.helpers = [...["Anand", "Vedant", "Neel"].map((name) => ({ name, x: home.x, z: home.z, cam: -1, busy: "", until: 0 })), { name: "Rishiraj", x: college.x, z: college.z, cam: -1, busy: "", until: 0 }];
    this.note("Neel", TALK.start.replace("{errand}", m.errand)); this.note("Neel", TALK.home.replace("{places}", m.first.map((c) => this.cam(c).name).join(", ")).replace("{time}", hm(this.leftHome))); this.note("Neel", TALK.wear.replace("{shirt}", m.kurta), { tone: "good" });
    this.events.push({ at: m.call, run: () => { this.sounds = m.hideouts[m.hideout].near; const hear = soundsOf(m.hideouts[m.hideout]); this.note("Krish", `${CALL.open} ${hear.length ? hear.join(", and ") : CALL.quiet}. ${CALL.close}`, { tone: "good" }); } });
  }
  /** When he went out, to the nearest five minutes. */
  get leftHome() { const s = this.mystery.stops[0], c = this.cam(s.cam), { home } = this.atlas; return Math.round((s.arrive - Math.hypot(c.x - home.x, c.z - home.z) * EVENING_ROAD) / 300) * 300; }
  cam(id: number) { return this.atlas.cams[id]; }
  get left() { return Math.max(0, this.dawn - this.now); }
  /** The last stop, once it is known which way they went from there. */
  get trailEnd() { const s = this.mystery.stops.length - 1; return this.seen.some((x) => x.stop === s && x.went) ? this.mystery.stops[s] : null; }
  /** Something is still on its way: a friend, the police, or the dogs. */
  get waiting() { return this.events.filter((e) => e.at !== this.mystery.call || this.now >= e.at).length > 0; }

  private note(who: string, text: string, more: Partial<Note> = {}) { this.notes.push({ id: ++this.ids, at: this.now, who, text: proper(text), ...more }); }
  private one<T>(list: readonly T[]) { return list[Math.floor(this.random() * list.length)]; }
  private words(cam: number) { return `${this.cam(cam).name}`; }
  /** Lets minutes pass. Whatever happens in between happens on time. */
  spend(minutes: number) {
    const to = this.now + minutes * 60; for (;;) { this.events.sort((a, b) => a.at - b.at); const e = this.events[0]; if (!e || e.at > to) break; this.events.shift(); this.now = Math.max(this.now, e.at); e.run(); }
    this.now = to; if (this.now >= this.dawn && this.phase === "search") { this.now = this.dawn; this.phase = "late"; }
  }
  /** Waits until somebody calls back, or a quarter of an hour. */
  wait() { const next = Math.min(...this.events.map((e) => e.at)); this.spend(Math.max(1, Math.min(15, Math.ceil((next - this.now) / 60)))); }

  // ---- Cameras -------------------------------------------------------------------------------------------------

  /** Opens ten minutes of video. False when the camera is dead. */
  watch(cam: number, slot: number) {
    if (this.phase !== "search") return false; if (this.mystery.dead.includes(cam)) { if (!this.watched.has(`${cam}:x`)) { this.watched.add(`${cam}:x`); this.spend(COST.dead); this.note("Camera", `The camera at ${this.words(cam)} has been dead since the monsoon.`, { cam, tone: "bad" }); } return false; }
    const key = `${cam}:${slot}`; if (!this.watched.has(key)) { this.watched.add(key); this.spend(COST.watch); } return this.phase === ("search" as string);
  }
  /** The stop he makes at a place, if any part of it is inside these ten minutes. */
  visit(cam: number, slot: number) { const i = this.mystery.stops.findIndex((s) => s.cam === cam), s = this.mystery.stops[i], a = slotTime(slot); return s && s.arrive < a + SLOT && s.leave >= a ? { i, stop: s, came: s.arrive >= a, went: s.leave < a + SLOT } : null; }

  /** Clicking somebody in the video. */
  point(cam: number, slot: number, who: Walker): string {
    const k = `${cam}:${slot}:${JSON.stringify(who)}`; if (typeof who === "object") { const s = this.mystery.suspects.find((x) => x.id === who.suspect)!; if (this.claims.get(s.id) === "true") return `Yes, that is ${s.name}.`; this.claims.set(s.id, "true"); this.note("Camera", `${s.name} really was at ${this.words(cam)}. It was not ${s.name}.`, { cam, slot, tone: "good" }); return `That is ${s.name}! So that story is true.`; }
    const v = this.visit(cam, slot); if (who === "other" || !v) { if (!this.watched.has(k)) this.spend(COST.mistake); return this.one(["No, that is somebody else.", "Not him. Look again.", "Wrong person. That cost a little time."]); }
    const text = this.sight(v.i, v.came, v.went); return who === "krish" ? text || "Yes, that is Krish." : text || "Yes, that is the one who took him.";
  }
  /** Writes down what a video, or somebody honest, shows about a stop. */
  private sight(i: number, came: boolean, went: boolean, who = "Camera", plate = true) {
    const s = this.mystery.stops[i], c = this.cam(s.cam); let old = this.seen.find((x) => x.stop === i); if (!old) { old = { stop: i, came: false, went: false }; this.seen.push(old); } const lines: string[] = [];
    if (came && !old.came) { old.came = true; lines.push(i ? `Krish gets here at ${hm(s.arrive)}, in a ${wears(this.mystery, i).name}. Somebody holds his arm.` : `Krish comes at ${hm(s.arrive)}, alone. Then somebody starts talking to him.`); }
    if (went && !old.went) { old.went = true; if (s.coat) lines.push("Now Krish puts on a grey raincoat. Look for that from here."); lines.push(this.leaving(i, false, plate)); if (plate && s.out.kind === "road" && !s.out.vehicle.muddy) this.learn(s.out.vehicle); if (s.out.kind === "train" && !this.rides.includes(s.out.run)) this.rides.push(s.out.run); }
    if (came && !went && !old.went && lines.length) lines.push("They are still here at the end of the video."); const text = lines.join(" "); if (text) this.note(who, `${c.name}: ${text}`, { cam: s.cam, slot: slotAt(went ? s.leave : s.arrive), tone: "good" }); return proper(text);
  }
  private leaving(i: number, talk: boolean, plate = true) { const { out, leave } = this.mystery.stops[i], t = hm(leave); if (out.kind === "train") return `${talk ? "They" : "At " + t + " they"} get into the train towards ${out.run.toward}${talk ? `, around ${t}` : ""}.`; if (out.kind === "road") return `${talk ? "They" : "At " + t + " they"} leave in ${/^a/.test(out.vehicle.name) ? "an" : "a"} ${out.vehicle.name}. ${!plate ? "I did not see the number." : out.vehicle.muddy && !talk ? "There is mud all over the number plate." : `Number ${out.vehicle.plate}.`}`; return `${talk ? "They" : "At " + t + " they"} walk away to the ${out.way}. No car, no train.`; }
  private learn(v: Vehicle) { if (!this.plates.includes(v)) this.plates.push(v); }

  // ---- People --------------------------------------------------------------------------------------------------

  /** Phones somebody who really was there at that time, from the recording. */
  phone(cam: number, slot: number) {
    if (this.phase !== "search") return; const c = this.cam(cam), key = `phone:${cam}:${slot}`; if (this.watched.has(key)) return; this.watched.add(key); this.spend(COST.phone); const near = this.tape.near(c.x, c.z, CLOSE, slotTime(slot) + SLOT / 2), v = this.visit(cam, slot);
    if (!near.length && !v) { this.note("Phone", `Nobody was at ${c.name} from ${hm(slotTime(slot))} to ${hm(slotTime(slot) + SLOT)} who picks up.`, { cam, slot }); return; }
    const i = near.length ? near[Math.floor(this.random() * near.length)] : 7, who = `Passenger from ${this.areas[this.tape.home(i)] ?? "Mumbai"}`; if (!v) { this.note(who, `${c.name}, ${hm(slotTime(slot))}: ${this.one(UNSURE)} But nobody was held by the arm like that.`, { cam, slot }); return; }
    this.sight(v.i, v.came, v.went, who, false); this.note(who, `And the other one: ${this.trait()}.`, { cam, slot });
  }
  /** One thing somebody remembers about the one who took him. */
  private trait() { const l = this.mystery.suspects.find((s) => s.id === this.mystery.culprit)!.look, all = lookOf(l); return this.one(all); }

  /** How long a friend needs to a place at night, in minutes. */
  ride(from: { x: number; z: number }, to: { x: number; z: number }) { return Math.round((Math.hypot(from.x - to.x, from.z - to.z) * 1.2 * NIGHT_ROAD) / 60) + 3; }
  /** Sends a friend to ask the one who keeps the stall there. */
  send(name: string, cam: number) {
    const h = this.helpers.find((x) => x.name === name)!, c = this.cam(cam); if (h.busy || this.phase !== "search") return; const minutes = this.ride(h, c) + COST.ask; h.busy = `Going to ${c.name}`; h.cam = cam; h.until = this.now + minutes * 60; const from = { x: h.x, z: h.z }, begin = this.now; this.trips.set(name, { from, begin });
    this.events.push({ at: h.until, run: () => { h.x = c.x; h.z = c.z; h.busy = ""; this.trips.delete(name); this.ask(h, cam); } });
  }
  readonly trips = new Map<string, { from: { x: number; z: number }; begin: number }>();
  /** Where a friend is right now. */
  where(h: Helper) { const t = this.trips.get(h.name); if (!t) return { x: h.x, z: h.z }; const c = this.cam(h.cam), k = Math.min(1, (this.now - t.begin) / Math.max(60, h.until - COST.ask * 60 - t.begin)); return { x: t.from.x + (c.x - t.from.x) * k, z: t.from.z + (c.z - t.from.z) * k }; }
  private ask(h: Helper, cam: number) {
    const m = this.mystery, i = m.stops.findIndex((s) => s.cam === cam), s = m.stops[i], from = `${h.name}, ${this.cam(cam).name}`; if (this.asked.has(cam)) { this.note(from, "I am here. Nothing new.", { cam }); return; } this.asked.add(cam);
    if (!s) { if (m.rumours.includes(cam)) { const run = this.tape.runs[Math.floor(this.random() * this.tape.runs.length)]; this.note(`${from}`, `"Yes, yes! A boy in a ${m.kurta} kurta, around ${hm(slotTime(3 + Math.floor(this.random() * 14)))}. ${this.random() < 0.5 ? `They went towards ${run.toward}` : "They left in a car, very fast"}." I do not know if I believe it.`, { cam }); } else this.note(from, `"${this.one(NOBODY).replace("{shirt}", m.kurta)}"`, { cam }); return; }
    if (s.liar && !this.proved.has(cam)) { this.note(from, `${s.stall} says: "${this.one(LIES)}"`, { cam }); return; } this.honest(i, from);
  }
  private honest(i: number, from: string) {
    const s = this.mystery.stops[i], c = this.cam(s.cam); let more = ""; if (s.out.kind === "train") { const goal = this.cam(s.out.to), f = fare(Math.hypot(goal.x - c.x, goal.z - c.z)); more = `They bought ₹${f.price} tickets, so ${f.upTo < 250 ? "less than 10 km" : f.upTo < 1000 ? "10 to 25 km" : "more than 25 km"}.`; }
    else if (s.out.kind === "road") { this.learn(s.out.vehicle); more = `The driver asked the way to ${this.cam(this.mystery.stops[i + 1].cam).area}. The number is ${s.out.vehicle.plate}.`; } else more = s.out.far ? "It is far, he said they had a long walk, more than a kilometre." : "They said it is close, less than a kilometre.";
    this.sight(i, true, true, from); this.note(from, `${s.stall} says: "Around ${hm(Math.round(s.leave / 600) * 600)}. ${this.leaving(i, true)}" ${more} The other one: ${this.trait()}.`, { cam: s.cam, slot: slotAt(s.leave), tone: "good" }); if (s.out.kind === "walk") this.distance = true;
  }
  /** The dogs do not come tonight. */ noDogs = false;
  /** Whether it is known how far they walked at the end. */ distance = false;
  /** A lie can be broken when a friend stands there and a video shows the truth. */
  canProve(cam: number) { const i = this.mystery.stops.findIndex((s) => s.cam === cam); return this.phase === "search" && i >= 0 && this.mystery.stops[i].liar && this.asked.has(cam) && !this.proved.has(cam) && this.seen.some((s) => s.stop === i) && this.helpers.some((h) => h.cam === cam && !h.busy); }
  prove(cam: number) { if (!this.canProve(cam)) return; this.proved.add(cam); this.spend(COST.proof); const i = this.mystery.stops.findIndex((s) => s.cam === cam), h = this.helpers.find((x) => x.cam === cam)!; this.note(`${h.name}, ${this.cam(cam).name}`, `I showed the video. "${this.one(CAUGHT)}"`, { cam }); this.honest(i, `${h.name}, ${this.cam(cam).name}`); }

  /** A friend of Shinde uncle in the traffic police looks for a number plate, and calls back. */
  search(plate: string) {
    const v = this.plates.find((x) => x.plate === plate); if (!v || this.searched.has(plate) || this.phase !== "search") return; this.searched.add(plate); this.spend(1); this.note("Shinde uncle", `My friend in the traffic police is checking ${plate}. It takes ${COST.plate} minutes.`);
    const i = this.mystery.stops.findIndex((s) => s.out.kind === "road" && s.out.vehicle === v), next = this.mystery.stops[i + 1]; this.events.push({ at: this.now + COST.plate * 60, run: () => this.note("Traffic police", `${plate} was seen at ${this.cam(next.cam).name} at ${hm(next.arrive)}.`, { cam: next.cam, slot: slotAt(next.arrive), tone: "good" }) });
  }
  /** Asks one of the six where they were. */
  confront(id: string) { const s = this.mystery.suspects.find((x) => x.id === id)!; if (this.claims.has(id) || this.phase !== "search") return; this.claims.set(id, "said"); this.spend(COST.suspect); this.note(s.name, `"Me? At ${hm(slotTime(s.claim.slot))} I was at ${this.cam(s.claim.cam).name}. Look at the camera."`, { cam: s.claim.cam, slot: s.claim.slot }); }
  /** Nora and Simba can smell which way he walked. They can only be taken to one place. */
  bring(cam: number) {
    if (this.dogs || this.noDogs || this.phase !== "search") return; const c = this.cam(cam), at = this.now + (this.ride(this.atlas.home, c) + 5) * 60; this.dogs = { cam, until: at }; this.note("Your sister", `Nora and Simba are in the auto. We are coming to ${c.name}.`, { cam });
    this.events.push({ at, run: () => { const i = this.mystery.stops.length - 1, s = this.mystery.stops[i]; if (s.cam !== cam || s.out.kind !== "walk") { this.note("Your sister", TALK.dogs.no, { cam, tone: "bad" }); return; } this.distance = true; const old = this.seen.find((x) => x.stop === i); if (old) old.went = old.came = true; else this.seen.push({ stop: i, came: true, went: true }); this.note("Your sister", TALK.dogs.yes.replace("{way}", way(s.out.way)).replace("{far}", s.out.far ? "far, more than a kilometre" : "close, less than a kilometre"), { cam, tone: "good" }); } });
  }

  /** What Neel would do now, from what everybody knows. */
  advice(): string {
    const m = this.mystery, last = m.stops.length - 1, known = [...this.seen].sort((a, b) => b.stop - a.stop)[0]; if (!known) return `Look at the cameras of the three places, a little after ${hm(this.leftHome)}. Find the ${m.kurta} kurta, and click Krish.`;
    const s = m.stops[known.stop], name = this.cam(s.cam).name; if (!known.went) return `He was still at ${name} at the end of that video. Look at the next ten minutes.`;
    if (known.stop < last) {
      if (s.out.kind === "train") return `Follow the train. Pick a station after ${name} and look at the camera when that train stops there. A friend at ${name} can ask about the ticket, so you know how far they went.`; if (s.out.kind !== "road") return "";
      const { vehicle: v } = s.out; if (this.notes.some((n) => n.who === "Traffic police" && n.text.startsWith(v.plate))) return "The police found the car. Look at the camera there at that time."; if (this.searched.has(v.plate)) return "The police will call back. Use the time: ask the six about their evening, or send somebody ahead."; if (this.plates.includes(v)) return `You have the number ${v.plate}. Let the traffic police look for it.`; return this.canProve(s.cam) ? "That was a lie. Show them the video!" : `We need the number of that ${v.name}. Send a friend to ${name} to ask.`;
    }
    if (!this.sounds) return "Krish may call. When he does, listen to what is behind his voice. Send a friend to find out how far they walked."; if (!this.distance) return `Send a friend to ${name}, or Nora and Simba. They can tell how far he walked.`; return "You know the direction, the distance and the sounds. Only one house fits all three.";
  }

  // ---- The end -------------------------------------------------------------------------------------------------

  /** Everyone goes to one house. who is the one they think took him. */
  raid(hideout: number, who: string) {
    if (this.phase !== "search" || this.tried.has(hideout) || !this.trailEnd) return; const m = this.mystery, h = m.hideouts[hideout]; this.tried.add(hideout); this.named = who; this.spend(this.raidTime(hideout)); if (this.phase !== ("search" as string)) return;
    if (hideout === m.hideout) { this.phase = "found"; this.note("Neel", `${h.name}. He is here! And ${m.suspects.find((s) => s.id === m.culprit)!.name} is at the door.`, { tone: "good" }); return; }
    this.wrong++; this.dawn -= COST.warned * 60; this.note("Neel", `${h.name}: ${this.one(TALK.wrong)} ${TALK.warned.replace("{minutes}", String(COST.warned))}`, { tone: "bad" }); this.at = { x: h.x, z: h.z }; this.spend(0);
  }
  /** Where the player waits: at home, or at the last house that was empty. */ at: { x: number; z: number } | null = null;
  raidTime(hideout: number) { return this.ride(this.at ?? this.atlas.home, this.mystery.hideouts[hideout]) + COST.search; }
  /** After the fight at the door. */
  fought(won: boolean) { if (this.phase !== "found") return; if (won) { this.phase = "home"; return; } this.now += COST.fight * 60; if (this.now >= this.dawn) { this.now = this.dawn; this.phase = "late"; } }
  get right() { return this.named === this.mystery.culprit; }
  /** One for bringing him home, one for the right name, one for finding him with no wrong house. */
  get stars() { return this.phase === "home" ? 1 + (this.right ? 1 : 0) + (this.wrong ? 0 : 1) : 0; }
}
export const hm = (t: number) => { const m = Math.floor(t / 60) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
const way = (w: Compass) => `to the ${w}`;
export type { Look };
export const near = (keys: string[]) => (keys.length ? keys.map((k) => SOUNDS[k].near).join(", ") : "nothing special");
