import { CIRCLES, DAYS_LEFT, ENDINGS, LOST, MERCY, MISSED, OPENING, SAVED, SHOPPING, SKY, TAKEN, WEEK, type Circle, type EndingId } from "../data/ten-days";
import { FIRST, GANGS, gangOf, HOME_AREA } from "../data/gangs";
import { TALES, type Tale } from "../data/my-life";
import { randomFrom } from "../sim/city";
import type { DayKind } from "./journey";
import { battleTale } from "./war";

export type Bed = "goregaon" | "virar";
/** The whole story so far. Everything that is played changes something here, and this decides what comes next. */
export type Saga = {
  seed: number; day: number; part: "morning" | "evening" | "night" | "over"; bed: Bed; money: number; hearts: Record<Circle, number>; /** The day somebody was last seen. */ seen: Record<Circle, number>;
  /** Areas that are yours. */ own: string[]; /** Areas that somebody else took from you, and who. */ held: Record<string, string>; /** How angry each leader is, from 0 to 3. */ anger: Record<string, number>; /** Leaders who come to the visarjan as friends. */ guests: string[]; /** An area of yours that is attacked tonight. */ attack: { area: string; by: string } | null;
  /** Who has Krish tonight. */ taken: string; /** Krish sleeps until this day. */ away: number; taking: number[]; /** Went to the office this morning. */ worked: boolean; flowers: boolean; dhol: boolean; /** A leader who waits for an answer. */ ask: string;
  news: string[]; /** What was done on each half of a day. */ log: string[]; fights: number; end: EndingId | null; crowd: number;
};
export type Card = { id: string; name: string; note: string; time: string; /** What it brings, in a few words. */ gain: string; circles: Circle[]; tale?: Tale; /** Why it cannot be done. */ off?: string; urgent?: boolean };
export type Result = { won: boolean; stars: number; money: number; onTime: boolean };
export const CIRCLE_IDS = Object.keys(CIRCLES) as Circle[];
export const INVITE = 100, LEAST = 60, PAY = 180;
const MOST = 3, PATIENCE = 3, PLACES_TO_FIGHT = 4;

export function newSaga(seed: number): Saga {
  const random = randomFrom(seed), foes = GANGS.filter((g) => g.id !== HOME_AREA && g.id !== FIRST), pick = () => foes.splice(Math.floor(random() * foes.length), 1)[0].id;
  // Two leaders are in a bad mood from the start, so every story has other enemies.
  const anger: Record<string, number> = { [FIRST]: 1, [pick()]: 2, [pick()]: 1 };
  return { seed, day: 1, part: "morning", bed: random() < 0.5 ? "virar" : "goregaon", money: 200, hearts: { building: 2, boys: 2, rishiraj: 1, dogs: 1, office: 2 }, seen: { building: 1, boys: 1, rishiraj: 1, dogs: 1, office: 1 }, own: [HOME_AREA], held: {}, anger, guests: [], attack: null, taken: "", away: 0, taking: [4 + Math.floor(random() * 3), 8], worked: false, flowers: false, dhol: false, ask: "", news: OPENING.map((o) => `${o.who}: ${o.text}`), log: [], fights: 0, end: null, crowd: 0 };
}
/** The weather and the trains of a day. */
export function skyOf(s: Pick<Saga, "seed">, day: number): DayKind { if (day <= 1 || day >= DAYS_LEFT) return "normal"; const r = randomFrom(s.seed * 13 + day * 101)(); return r < 0.32 ? "rain" : r < 0.58 ? "bad" : "normal"; }
export const weekday = (day: number) => WEEK[day - 1];
const weekend = (day: number) => /Saturday|Sunday/.test(weekday(day));
export const krishAway = (s: Saga) => s.away >= s.day;

/** Everyone who comes to a fight. */
export function team(s: Saga): string[] {
  const h = s.hearts, out = ["Neel"]; if (h.building > 0) out.unshift(...(krishAway(s) ? [] : ["Krish"]), "Anand", "Vedant"); if (h.boys > 0) out.push("Shahbuddin", "Parth", "Prathamesh", "Prashil"); if (h.rishiraj >= 2) out.push("Rishiraj"); return out;
}
export const angry = (s: Saga) => Object.keys(s.anger).filter((id) => s.anger[id] >= 2 && !s.guests.includes(id)).sort((a, b) => s.anger[b] - s.anger[a]);
/** Leaders who will come to the beach to stop it. */
export const rivals = (s: Saga) => angry(s).slice(0, 3);
/** Who has to be beaten for an area. */
export const holder = (s: Saga, area: string) => s.held[area] ?? area;
export const openAreas = (s: Saga) => GANGS.filter((g) => !s.own.includes(g.id) && g.next.some((n) => s.own.includes(n))).map((g) => g.id);

/** A tale with the money, the weather and the friends of today. */
const today = (s: Saga, t: Tale, more: Partial<Tale> = {}): Tale => ({ ...t, money: Math.max(LEAST, s.money), sky: skyOf(s, s.day), team: team(s), ...more });
const tale = (id: string) => TALES.find((t) => t.id === id)!;
const hour = (h: number) => `${Math.floor(((h + 11) % 12) + 1)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")} ${h % 24 < 12 ? "am" : "pm"}`;
/** A morning trip from where you slept. Bad days start earlier in the story, so that being late is not decided before you start. */
function morning(s: Saga, t: Omit<Tale, "start" | "from">, long: boolean): Tale {
  const sky = skyOf(s, s.day), start = long ? 7.25 : 8, by = start + (long ? 2.75 : 1.75) + (sky === "bad" ? 0.75 : sky === "rain" ? (long ? 0.75 : 0.5) : 0); return today(s, { ...t, start, from: s.bed, stages: [{ ...t.stages[0], by }, ...t.stages.slice(1)] } as Tale, { fight: sky !== "normal" });
}
/** The ride before a fight close to home, on a day with trouble. */
export function rideTo(s: Saga, area: string): Tale | null {
  if (skyOf(s, s.day) === "normal" || (area !== "malad" && area !== "andheri") || !(s.hearts.building > 0) || krishAway(s)) return null;
  return today(s, { id: "ride", name: `To ${gangOf(area).ground}`, note: "", start: 20.25, from: "goregaon", money: 0, done: "You are there", third: "bump into nothing on the way", after: "The others are already on the ground.", stages: [{ to: `turf:${area}`, by: 21, scooty: true, task: `Ride to ${gangOf(area).ground}` }] });
}
function fightCard(s: Saga, area: string, by: string, defend = false, late = false): Card {
  const g = gangOf(by), name = gangOf(area).area, t = battleTale(area, defend, by); t.stages[0].activity = { kind: "battle", gang: area, against: by };
  return { id: `fight:${area}`, name: defend ? `Defend ${name}` : `Fight for ${name}`, note: defend ? `${g.leader} is coming tonight. Stay away, and the area is lost.` : `${g.leader}. ${g.note}`, time: hour(21), gain: defend ? "Keep the area" : "People there never lie to you", circles: ["boys"], urgent: defend, tale: today(s, t, { late, take: !defend }) };
}
/** What can be done now. */
export function cards(s: Saga): Card[] {
  if (s.ask || s.part === "night" || s.part === "over") return [];
  if (s.day === DAYS_LEFT) return [{ id: "visarjan", name: "Visarjan", note: "Take Bappa to the sea at Aksa beach. Everybody you helped is there. Everybody you made angry too.", time: hour(18), gain: "The end of the story", circles: [], urgent: true, tale: finale(s) }];
  if (s.part === "morning") {
    const far = s.bed === "virar", out: Card[] = [], sky = skyOf(s, s.day), late = (t: Tale) => `Be there by ${hour(t.stages[0].by)}`;
    if (weekday(s.day) !== "Sunday") { const t = morning(s, tale("college"), !far); out.push({ id: "college", name: "College", note: `${far ? "Two stations from Virar" : "Goregaon to Vasai, the long way"}. Class with Sridhar Sir, then the labs. ${late(t)}.`, time: hour(t.start), gain: "Rishiraj", circles: ["rishiraj"], tale: t }); }
    if (!weekend(s.day)) { const t = morning(s, tale("office"), far); out.push({ id: "office", name: "Office", note: `${far ? "Virar to Lower Parel, the long way" : "Goregaon to Lower Parel"}. ${late(t)}.`, time: hour(t.start), gain: `₹${PAY}, and Boss is calm`, circles: ["office"], tale: { ...t, fight: true } }); }
    const d = morning(s, { ...tale("dogs"), note: "" }, far); out.push({ id: "dogs", name: "Nora and Simba", note: `Morning walk at your sister's home, Ram Mandir.${sky === "rain" ? " Wet dogs." : ""}`, time: hour(d.start), gain: "The dogs", circles: ["dogs"], tale: d });
    for (const k of ["flowers", "dhol"] as const) if (!s[k] && s.day >= 3) { const { price, tale: x } = SHOPPING[k], t = morning(s, x, far); out.push({ id: k, name: x.name, note: `${x.note} ₹${price}.`, time: hour(t.start), gain: "For the last day", circles: [], tale: t, off: s.money < price + 20 ? `You need ₹${price + 20}` : undefined }); }
    return out;
  }
  if (s.taken) return [{ id: "hunt", name: "Finding friend", note: "Rewind the evening, follow him on the cameras, and get him out before the first local.", time: hour(23), gain: "Krish", circles: ["building"], urgent: true }];
  if (s.day === 1) return [{ id: "matter", name: "The matter", note: tale("matter").note, time: hour(21), gain: "Malad", circles: ["building", "boys"], urgent: true, tale: today(s, tale("matter"), { sky: "normal" }) }];
  if (s.day === 2) return [{ id: "revenge", name: "Revenge night", note: tale("revenge").note, time: hour(21.5), gain: "Raka leaves you alone", circles: ["boys"], urgent: true, tale: today(s, tale("revenge"), { sky: "normal" }) }];
  const out: Card[] = []; if (s.attack) out.push(fightCard(s, s.attack.area, s.attack.by, true));
  if (!krishAway(s) && s.hearts.building > 0) out.push({ id: "backroad", name: "Malad back road", note: "Chai with Krish, Anand and Vedant. You drive.", time: hour(20), gain: "Krish, Anand, Vedant", circles: ["building"], tale: today(s, tale("backroad")) });
  if (!krishAway(s)) out.push({ id: "ganpati", name: "Aarti in the building", note: `The evening local ${s.worked ? "from Lower Parel" : "from Ram Mandir"}, then lamps, aarti and dancing.`, time: hour(18.5), gain: "Everybody in the building", circles: ["building", "boys"], tale: today(s, tale("ganpati"), { from: s.worked ? "office" : "sister" }) });
  if (!out.some((c) => c.circles.includes("dogs"))) out.push({ id: "dogs", name: "Nora and Simba", note: "Ball in the garden at Ram Mandir.", time: hour(18), gain: "The dogs", circles: ["dogs"], tale: today(s, tale("dogs"), { from: s.worked ? "office" : "goregaon" }) });
  for (const id of openAreas(s).sort((a, b) => (s.anger[holder(s, b)] ?? 0) - (s.anger[holder(s, a)] ?? 0) || strength(holder(s, a)) - strength(holder(s, b))).slice(0, PLACES_TO_FIGHT)) out.push(fightCard(s, id, holder(s, id)));
  return out;
}
const strength = (id: string) => { const g = gangOf(id); return g.count * g.hit * g.tough; };
/** The fight after a late ride: some of them have started already. */
export const lateFight = (s: Saga, id: string) => { const area = id.slice(6), defend = s.attack?.area === area; return fightCard(s, area, defend ? s.attack!.by : holder(s, area), defend, true).tale!; };

/** How many people stand on the beach. */
export function crowdOf(s: Saga) { const h = s.hearts; return { ours: 8 + h.boys * 4 + h.building * 3, students: h.rishiraj * 4, office: h.office * 3, guests: s.guests.map((id) => ({ id, count: 9 })) }; }
export const crowdSize = (s: Saga) => { const c = crowdOf(s); return c.ours + c.students + c.office + c.guests.reduce((n, g) => n + g.count, 0); };
function finale(s: Saga): Tale {
  const foes = rivals(s); return today(s, { id: "visarjan", name: "Visarjan", note: "", start: 18.1, from: "beach", money: 200, done: "Ganpati Bappa Morya!", third: "never go down in the fight", stages: [{ to: "beach", by: 24, activity: { kind: "visarjan", rivals: foes, guests: s.guests, dogs: s.hearts.dogs > 0, flowers: s.flowers, dhol: s.dhol, crowd: crowdOf(s) } }] }, { sky: "normal", team: [...team(s)] });
}

// ---- What a choice changes ----------------------------------------------------------------------------------------

const copy = (s: Saga): Saga => ({ ...s, hearts: { ...s.hearts }, seen: { ...s.seen }, own: [...s.own], held: { ...s.held }, anger: { ...s.anger }, guests: [...s.guests], taking: [...s.taking], news: [], log: [...s.log] });
const warm = (s: Saga, c: Circle, by: number) => { s.hearts[c] = Math.max(0, Math.min(MOST, s.hearts[c] + by)); s.seen[c] = s.day; };
const vex = (s: Saga, id: string, by: number) => { if (s.guests.includes(id)) return; s.anger[id] = Math.max(0, Math.min(MOST, (s.anger[id] ?? 0) + by)); };
const lose = (s: Saga, area: string, to: string) => { if (area === HOME_AREA) return; s.own = s.own.filter((x) => x !== area); if (to === area) delete s.held[area]; else s.held[area] = to; };

/** After something was played, or skipped with null. */
export function settle(old: Saga, id: string, r: Result | null): Saga {
  const s = copy(old), say = (t: string) => s.news.push(t), three = r?.stars === 3; if (r && !id.startsWith("fight") && !["hunt", "matter", "revenge", "visarjan"].includes(id)) s.money = Math.max(0, r.money - (Math.max(LEAST, old.money) - old.money));
  if (old.part === "morning") s.worked = false;
  if (id === "visarjan") { s.end = ending(s, !!r?.won); s.crowd = crowdSize(s); s.part = "over"; s.log.push(id); return s; }
  if (id === "college" && r) { warm(s, "rishiraj", three ? 2 : 1); say(r.onTime ? "Rishiraj: Good class. Call me if you need help with anything. Anything." : "Rishiraj: You were late, but you came. That counts."); }
  if (id === "office" && r) { s.worked = true; warm(s, "office", r.onTime ? 1 : 0); s.money += r.onTime ? PAY : PAY / 2; if (r.onTime) vex(s, "worli", -1); say(r.onTime ? `Boss: On time? Good. ₹${PAY} for today.` : `Boss: This is a half day. ₹${PAY / 2}.`); }
  if (id === "dogs" && r) { warm(s, "dogs", three ? 2 : 1); say("Your sister: They are both asleep. Upside down."); }
  if (id === "backroad" && r) { warm(s, "building", three ? 2 : 1); say("Anand: Same road, same chai, same people. Perfect."); }
  if (id === "ganpati" && r) { warm(s, "building", 1); warm(s, "boys", three ? 2 : 1); say("Naik aunty: You clap very well. Come again tomorrow."); }
  if ((id === "flowers" || id === "dhol") && r) { s[id] = true; s.money = Math.max(0, s.money - SHOPPING[id].price); say(id === "dhol" ? "Drummer from Lalbaug: We will be at Aksa. Bring cotton for your ears." : "Neel: The whole building smells of marigold!"); }
  if (id === "matter") { warm(s, "building", r?.won ? 1 : 0); warm(s, "boys", r?.won ? 1 : -1); if (r?.won) { s.own.push(FIRST); vex(s, FIRST, 1); say("Malad is yours. But Raka knows where you live now."); } else { vex(s, FIRST, 2); say("Parth: They still have the back road. And Raka is laughing about us."); } }
  if (id === "revenge") { if (r?.won) { warm(s, "boys", 1); s.anger[FIRST] = 0; if (!s.own.includes(FIRST)) s.own.push(FIRST); say("Raka gives up. Now all of Mumbai knows your name, and not everybody likes it."); } else { warm(s, "boys", -1); s.anger[FIRST] = 3; lose(s, FIRST, FIRST); s.money = Math.max(0, s.money - 100); say("The gate is broken. Everybody in the building pays ₹100, and Raka has Malad."); } }
  if (id.startsWith("fight:")) {
    const area = id.slice(6), defend = old.attack?.area === area, by = defend ? old.attack!.by : holder(old, area), g = gangOf(by), name = gangOf(area).area; s.fights++; if (defend) s.attack = null;
    if (r?.won) { warm(s, "boys", 1); if (!defend) { s.own.push(area); delete s.held[area]; if (!s.guests.includes(by)) s.ask = by; say(`${name} is yours.`); } else { vex(s, by, -1); say(`${name} is safe. ${g.leader} went home.`); } }
    else if (defend) { lose(s, area, by); vex(s, by, -1); warm(s, "boys", 0); say(`${name} is lost. ${g.leader}'s flag is up.`); } else { s.money = Math.max(0, s.money - 50); warm(s, "boys", 0); say(`${g.leader} still has ${name}. Bandages for everybody, ₹50.`); }
  }
  if (id === "hunt") { const by = s.taken; s.taken = ""; s.anger[by] = Math.max(0, (s.anger[by] ?? 0) - 2); if (r?.won) { warm(s, "building", 2); say(SAVED); if (r.stars === 3) { warm(s, "boys", 1); say(`Neel: And ${gangOf(by).leader} will think twice now.`); } } else { warm(s, "building", -1); s.away = s.day + 2; say(LOST); } }
  if (!r && !["matter", "revenge", "hunt"].includes(id) && !id.startsWith("fight:")) say(old.part === "morning" ? "You slept until noon. It was wonderful." : "A quiet evening at home. The fan, the rain, and old songs.");
  if (old.attack && s.attack && old.part === "evening") { const { area, by } = old.attack; lose(s, area, by); s.attack = null; vex(s, by, -1); say(`Nobody was there to defend ${gangOf(area).area}. It belongs to ${gangOf(by).leader} now.`); }
  s.log.push(id); s.part = old.part === "morning" ? "evening" : "night"; if (s.part === "evening") dusk(s); return s;
}
/** What the city does before the evening. */
function dusk(s: Saga) {
  const random = randomFrom(s.seed * 31 + s.day * 7);
  if (s.taking.includes(s.day) && !krishAway(s) && s.day > 2) { const foes = angry(s); if (foes.length || s.day < 8) { const by = foes[0] ?? GANGS.filter((g) => g.id !== HOME_AREA && !s.guests.includes(g.id))[Math.floor(random() * (GANGS.length - 1 - s.guests.length))].id; s.taken = by; s.attack = null; s.news.push(`${TAKEN.who}: ${TAKEN.text.replace("{leader}", "Somebody")}`); return; } }
  if (s.day < 3) return; const by = angry(s).find((id) => target(s, id)); if (by && random() < 0.35 + s.anger[by] * 0.15) { const area = target(s, by)!; s.attack = { area, by }; s.news.push(`Neel: ${gangOf(by).leader} is coming for ${gangOf(area).area} tonight!`); }
}
const target = (s: Saga, by: string) => gangOf(by).next.find((n) => n !== HOME_AREA && s.own.includes(n));

/** What happens to a leader who lost. */
export function answer(old: Saga, invite: boolean): Saga {
  const s = copy(old), id = old.ask, { leader } = gangOf(id); s.ask = ""; if (invite && s.money >= INVITE) { s.money -= INVITE; s.guests.push(id); s.anger[id] = 0; for (const g of GANGS) if (!s.own.includes(g.id) && holder(s, g.id) === id) { s.own.push(g.id); delete s.held[g.id]; } /* what a friend has is yours too */ s.news.push(MERCY.invited.replace("{leader}", leader)); } else { vex(s, id, 2); warm(s, "boys", 1); s.news.push(MERCY.shamed.replace("{leader}", leader)); } return s;
}
/** Sleep, and the next day. Whoever has waited too long for you loses a heart. */
export function sleep(old: Saga, bed: Bed): Saga {
  const s = copy(old); s.day++; s.part = "morning"; s.bed = bed; s.worked = false; s.attack = null;
  for (const c of CIRCLE_IDS) if (s.day - s.seen[c] >= PATIENCE && s.hearts[c] > 0) { s.hearts[c]--; s.seen[c] = s.day; s.news.push(MISSED[c][s.hearts[c] ? 0 : 1]); }
  if (!s.hearts.office && !s.guests.includes("worli")) s.anger.worli = Math.max(2, s.anger.worli ?? 0);
  if (s.away && s.away < s.day) { s.away = 0; s.news.push("Krish: I am awake! What did I miss?"); }
  if (s.day < DAYS_LEFT) { const sky = SKY[skyOf(s, s.day)]; if (sky !== SKY.normal) s.news.push(`Radio: ${sky.name}. ${sky.note}`); } else { const foes = rivals(s).map((id) => gangOf(id).leader); s.news.push(foes.length ? `Neel: It is today. ${listed(foes)} will be at the beach. Not to dance.` : "Neel: It is today. And nobody is angry with us. Nobody!"); }
  return s;
}
export const listed = (n: string[]) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`);

function ending(s: Saga, won: boolean): EndingId {
  if (!won) return "sea"; const calm = !rivals(s).length; if (calm && s.guests.length >= 4) return "all"; if (calm) return "peace"; if (s.own.length >= 8) return "king"; if (s.guests.length >= 2) return "friends"; if (team(s).length <= 4) return "alone"; return "bappa";
}
/** What became of everybody. */
export function epilogue(s: Saga): string[] {
  const h = s.hearts, say = (c: Circle, texts: [string, string, string]) => texts[h[c] === 0 ? 0 : h[c] < MOST ? 1 : 2];
  return [
    say("building", ["Krish, Anand and Vedant watched it on their phones.", "Krish danced until his slipper broke. Anand found it, Vedant filmed it.", "Krish, Anand and Vedant carried you on their shoulders. The chai was on them."]),
    say("rishiraj", ["Rishiraj passed the exam. With somebody else.", "You both passed NLP. Just.", "You and Rishiraj got the best marks in NLP. Sridhar Sir smiled, and somebody has a photo."]),
    say("office", ["Boss gave your chair to a plant.", "Boss saw you on the news and asked for a report about it.", "Boss came with the whole office, and danced. Nobody will ever speak of it."]),
    say("dogs", ["Nora and Simba stayed at home. You have to say sorry with chicken.", "Nora and Simba were afraid of the drums, and stayed close to you.", "Simba stole eleven modaks. Nora told him where they were."]),
    s.guests.length ? `${listed(s.guests.map((id) => gangOf(id).leader))} walked with you.` : "No other gang walked with you.",
  ];
}
export const endingOf = (s: Saga) => ENDINGS[s.end ?? "bappa"];

const KEY = "ten-days";
export function readSaga(store: Pick<Storage, "getItem"> | null): Saga | null {
  try { const s = JSON.parse(store?.getItem(KEY) ?? "null") as Saga | null; return s && s.day >= 1 && s.day <= DAYS_LEFT && s.hearts && CIRCLE_IDS.every((c) => Number.isFinite(s.hearts[c])) && Array.isArray(s.own) && s.own.every((id) => gangOf(id)) && Array.isArray(s.guests) && s.held ? s : null; } catch { return null; }
}
export const writeSaga = (store: Pick<Storage, "setItem"> | null, s: Saga) => { try { store?.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };
export type EndingSeen = EndingId[];
/** The endings that were seen before. */
export function readEndings(store: Pick<Storage, "getItem"> | null): EndingId[] { try { return (JSON.parse(store?.getItem(`${KEY}:endings`) ?? "[]") as EndingId[]).filter((e) => e in ENDINGS); } catch { return []; } }
export const writeEnding = (store: Storage | null, e: EndingId) => { try { store?.setItem(`${KEY}:endings`, JSON.stringify([...new Set([...readEndings(store), e])])); } catch { /* private window */ } };
