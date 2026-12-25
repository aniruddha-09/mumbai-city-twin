import { GANGS } from "../data/gangs";
import { COAT, ERRANDS, KURTAS, SOUNDS, STALLS } from "../data/missing";
import type { Seat } from "../data/sights";
import { randomFrom, type City } from "../sim/city";
import type { Recording, Run } from "./recording";

/** A place with a camera: every station, and the famous places. */
export type Cam = { id: number; name: string; x: number; z: number; station: boolean; area: string };
export type Named = [name: string, x: number, z: number, ward: number, ...rest: number[]];
export type Look = { cap: "red" | "white" | "black" | null; tall: boolean; bag: boolean; limp: boolean };
export type Suspect = { id: string; name: string; area: string; look: Look; /** Where they say they were. */ claim: { cam: number; slot: number }; honest: boolean };
export type Vehicle = { kind: "auto" | "taxi" | "tempo" | "car"; paint: string; name: string; plate: string; /** Nobody can read the plate on a video. */ muddy: boolean };
/** Away from a place: by train, by road, or on foot at the end. */
export type Way = { kind: "train"; run: Run; from: number; to: number } | { kind: "road"; vehicle: Vehicle } | { kind: "walk"; way: Compass; far: boolean };
export type Compass = "north" | "east" | "south" | "west";
export type Stop = { cam: number; arrive: number; leave: number; out: Way; /** The camera does not work. */ broken: boolean; /** The one who keeps a stall there tells a lie first. */ liar: boolean; stall: string; /** From here on Krish wears a raincoat. */ coat: boolean };
export type Hideout = { name: string; x: number; z: number; way: Compass; far: boolean; near: string[] };
export type Mystery = {
  seed: number; level: number; errand: string; kurta: string; colour: string; /** Three places he could have gone to. */ first: number[]; stops: Stop[]; suspects: Suspect[]; culprit: string; hideouts: Hideout[]; hideout: number; /** When he manages to call. */ call: number;
  /** Places where someone swears they saw him, and did not. */ rumours: number[]; /** Cameras that do not work tonight. */ dead: number[];
};

export const SLOT = 600, SLOTS = 24, FIRST_SLOT = 19 * 3600, MAX_LEVEL = 5;
export const slotAt = (t: number) => Math.max(0, Math.min(SLOTS - 1, Math.floor((t - FIRST_SLOT) / SLOT)));
export const slotTime = (slot: number) => FIRST_SLOT + slot * SLOT;
/** Seconds by road for a distance on the map: slower in the evening than at night. */
export const EVENING_ROAD = 20, NIGHT_ROAD = 12;
/** Tickets, by distance. */
export const FARES = [{ price: 5, upTo: 100 }, { price: 10, upTo: 250 }, { price: 15, upTo: Infinity }];
export const fare = (d: number) => FARES.find((f) => d <= f.upTo)!;
export const level = (l: number) => { const n = Math.max(1, Math.min(MAX_LEVEL, l)); return { hops: [3, 4, 4, 5, 5][n - 1], dead: [0.12, 0.18, 0.24, 0.28, 0.32][n - 1], liar: [0.35, 0.45, 0.5, 0.6, 0.7][n - 1], muddy: [0.2, 0.35, 0.45, 0.5, 0.6][n - 1], rumour: [3, 6, 9, 12, 15][n - 1], hideouts: [6, 7, 8, 9, 10][n - 1], start: (23 + [0, 0.15, 0.35, 0.1, 0.35][n - 1]) * 3600, coat: n >= 2, liars: n >= 3 ? 1 : 0 }; };

export function cameras(city: City, seats: Seat[], places: Named[], areas: string[]): Cam[] {
  const area = (x: number, z: number) => { let best = 0, least = Infinity; for (const p of places) { const d = (p[1] - x) ** 2 + (p[2] - z) ** 2; if (d < least) { least = d; best = p[3]; } } return areas[best] ?? ""; };
  const out: Cam[] = city.stations.map((s, i) => ({ id: i, name: s.name, x: s.x, z: s.z, station: true, area: area(s.x, s.z) }));
  for (const s of seats) if (s.kind !== "college" && !out.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < 3.5)) out.push({ id: out.length, name: s.name, x: s.x, z: s.z, station: false, area: area(s.x, s.z) });
  return out;
}

/** What can be heard at a place, from what is really close to it. null when it is hard to say. */
export function surroundings(city: City, places: Named[], seats: Seat[]) {
  const { box } = city, edge = (x: number, z: number) => Math.min(x - box.x0, box.x1 - x, z - box.z0, box.z1 - z) < 3;
  const line = (path: number[], x: number, z: number, skip = false) => { let least = Infinity; for (let i = 0; i + 3 < path.length; i += 2) { const ax = path[i], az = path[i + 1], bx = path[i + 2], bz = path[i + 3]; if (skip && edge(ax, az) && edge(bx, bz)) continue; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < least) least = d; } return Math.sqrt(least); };
  const named = (words: RegExp) => { const list = places.filter((p) => words.test(p[0])); return (x: number, z: number) => list.reduce((n, p) => Math.min(n, Math.hypot(p[1] - x, p[2] - z)), Infinity); }, rails = city.lines.filter((l) => l.kind === "local").map((l) => l.path), shore = city.land.flat();
  const bells = named(/mandir|temple/i), prayer = named(/masjid|dargah|mosque/i), church = named(/church/i), siren = named(/hospital/i), buses = named(/depot/i), machines = named(/midc|industrial|factory|\bmills?\b/i), market = named(/market|mandai/i), holy = seats.filter((s) => s.kind === "temple" && !/church|dargah|pagoda/i.test(s.name));
  const wild = [...city.green.filter((g) => /park|colony|hills/i.test(g.name) && g.name !== "Shivaji Park"), ...city.lakes].map((g) => g.ring);
  const all: [string, number, (x: number, z: number) => number][] = [["train", 3, (x, z) => Math.min(...rails.map((p) => line(p, x, z)))], ["sea", 6, (x, z) => Math.min(...shore.map((r) => line(r, x, z, true)))], ["plane", 16, (x, z) => Math.min(...city.runways.map((r) => line(r, x, z)))], ["bells", 3, (x, z) => Math.min(bells(x, z), ...holy.map((s) => Math.hypot(s.x - x, s.z - z)))], ["siren", 3, siren], ["frogs", 5, (x, z) => Math.min(...wild.map((r) => line(r, x, z)))], ["buses", 3, buses], ["prayer", 3, prayer], ["church", 3, church], ["machines", 3, machines], ["market", 3, market]];
  return (x: number, z: number): string[] | null => { const out: string[] = []; for (const [key, r, far] of all) { const d = far(x, z); if (d <= r) out.push(key); else if (d < r * 1.35) return null; } return out; };
}
export type Atlas = { city: City; cams: Cam[]; places: Named[]; home: { x: number; z: number }; hears: (x: number, z: number) => string[] | null };

/** The way from one point to another, or null when it is too close to call. */
export function compass(dx: number, dz: number): Compass | null { const a = Math.abs(dx), b = Math.abs(dz); if (Math.max(a, b) < 1.4 * Math.min(a, b)) return null; return a > b ? (dx > 0 ? "east" : "west") : dz > 0 ? "south" : "north"; }
/** A walk of more than a kilometre is far. */
const FAR = 10;

const CAPS: Look["cap"][] = ["red", "white", "black", null];
const PAINTS: Record<Vehicle["kind"], [string, string][]> = { auto: [["auto", "#ffffff"]], taxi: [["black and yellow taxi", "#ffffff"]], tempo: [["white tempo", "#f4f4f0"], ["blue tempo", "#3a6fc4"], ["green tempo", "#3f9a5a"]], car: [["red car", "#b3262e"], ["white car", "#ffffff"], ["blue car", "#2c4f9c"], ["silver car", "#a9b0b5"]] };

/** What the story of the ten days asks for. */
export type Wish = { /** Who did it. */ culprit?: string; /** Areas where people tell the truth and cameras work. */ ours?: string[] };
/** Makes up a whole night. The same seed gives the same night; every new game takes a new one. */
export function invent(seed: number, l: number, atlas: Atlas, tape: Recording, wish: Wish = {}): Mystery {
  for (let round = 0; round < 400; round++) { const m = attempt(seed, round, l, atlas, tape, wish); if (m) return m; }
  throw new Error("No night could be made");
}
function attempt(seed: number, round: number, l: number, { cams, places, home, hears }: Atlas, tape: Recording, wish: Wish): Mystery | null {
  const ours = (cam: number) => !!wish.ours?.includes(cams[cam].area);
  const random = randomFrom(seed * 7919 + round), rule = level(l), int = (n: number) => Math.floor(random() * n), pick = <T,>(a: readonly T[]) => a[int(a.length)], shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const closeBy = shuffle(cams.filter((c) => { const d = apart(c, home); return d > 6 && d < 48; })).slice(0, 3); if (closeBy.length < 3) return null; const start = pick(closeBy);

  // The way they took him, on trains that really ran.
  const kinds = shuffle<"train" | "road">(["train", "road", ...Array.from({ length: rule.hops - 2 }, () => pick(["train", "train", "road"] as const))]), stops: Stop[] = [], used = new Set<number>(closeBy.map((c) => c.id)); let cam = start, now = (19 + 20 / 60 + random() * 0.7) * 3600;
 
  for (let h = 0; h <= rule.hops; h++) {
    const stop: Stop = { cam: cam.id, arrive: now, leave: 0, out: null!, broken: h > 0 && random() < rule.dead * 1.5 && !ours(cam.id), liar: false, stall: pick(STALLS), coat: false }; stops.push(stop); if (h === rule.hops) break;
    if (kinds[h] === "train") {
      if (!cam.station) return null; const options = tape.trainsAt(cam.name, now + 150, now + 14 * 60).flatMap(({ run, call, at }) => run.calls.slice(call + 2, call + 10).flatMap((c) => { const goal = cams.find((x) => x.station && x.name === c.hub)!; return used.has(goal.id) || apart(goal, cam) < 14 || c.at > 22.75 * 3600 ? [] : [{ run, at, goal, there: c.at }]; })); if (!options.length) return null;
      const o = pick(options); stop.leave = o.at; stop.out = { kind: "train", run: o.run, from: cam.id, to: o.goal.id }; cam = o.goal; now = o.there;
    } else {
      const wantStation = kinds[h + 1] === "train", options = cams.filter((c) => { const d = apart(c, cam); return !used.has(c.id) && d > 16 && d < 75 && (!wantStation || c.station); }); if (!options.length) return null;
      const goal = pick(options), kind = pick(["auto", "taxi", "tempo", "tempo", "car", "car"] as const); if (kind === "auto" && Math.max(goal.z, cam.z) > 62) return null; // no autos in the south
      const [name, paint] = pick(PAINTS[kind]), letters = "ABCDEFGHJKLMNPRSTUVWXYZ", vehicle: Vehicle = { kind, paint, name, plate: `MH ${pick(["01", "02", "03", "04", "47", "48"])} ${pick([...letters])}${pick([...letters])} ${1000 + int(9000)}`, muddy: random() < rule.muddy };
      stop.leave = now + 180 + random() * 480; stop.out = { kind: "road", vehicle }; now = stop.leave + (apart(goal, cam) * 1.25 + 4) * EVENING_ROAD; cam = goal;
    }
    used.add(cam.id); if (now > 22.72 * 3600) return null;
  }
  if (Math.max(...stops.map((x) => apart(cams[x.cam], home))) < 55 + l * 8) return null; // not all of it around the corner
  const last = stops[stops.length - 1], end = cams[last.cam]; last.leave = last.arrive + 120 + random() * 420; if (last.leave > 22.9 * 3600) return null;

  // The hiding place, and others that fit almost as well.
  const about = shuffle(places.filter((p) => { const d = Math.hypot(p[1] - end.x, p[2] - end.z); return d > 4 && d < 26 && !(d > FAR * 0.88 && d < FAR * 1.14) && p[0].length < 34; })).flatMap((p): Hideout[] => { const way = compass(p[1] - end.x, p[2] - end.z), near = way && hears(p[1], p[2]); return way && near ? [{ name: p[0], x: p[1], z: p[2], way, far: Math.hypot(p[1] - end.x, p[2] - end.z) > FAR, near }] : []; });
  const spread: Hideout[] = []; for (const p of about) if (!spread.some((q) => apart(p, q) < 2.2 || q.name === p.name)) spread.push(p);
  const key = (p: Hideout) => `${p.way}${p.far}${p.near.join()}`, alike = (a: Hideout, b: Hideout) => (a.way === b.way ? 1.5 : 0) + (a.far === b.far ? 1 : 0) + (a.near.join() === b.near.join() ? 1.5 : 0) + random() * 0.8, truth = spread.find((p) => p.near.length) ?? spread[0]; if (!truth) return null;
  const others = spread.filter((p) => p !== truth && key(p) !== key(truth)).sort((a, b) => alike(b, truth) - alike(a, truth)).slice(0, rule.hideouts - 1); if (others.length < rule.hideouts - 1 || !others.some((o) => o.way === truth.way) || !others.some((o) => o.near.join() === truth.near.join())) return null;
  const hideouts = shuffle([truth, ...others]); last.out = { kind: "walk", way: truth.way, far: truth.far };

  // Six people who could have done it. The others look a little like the one who did.
  const gangs = shuffle(GANGS.filter((g) => g.id !== "goregaon")).sort((a, b) => Number(b.id === wish.culprit) - Number(a.id === wish.culprit)).slice(0, 6), look: Look = { cap: pick(CAPS), tall: random() < 0.5, bag: random() < 0.5, limp: random() < 0.4 }, same = (a: Look, b: Look) => a.cap === b.cap && a.tall === b.tall && a.bag === b.bag && a.limp === b.limp, looks: Look[] = [look];
  for (let tries = 0; looks.length < 6 && tries < 200; tries++) { const n: Look = { ...look }; for (const k of shuffle(["cap", "tall", "bag", "limp"] as (keyof Look)[]).slice(0, 1 + int(2))) if (k === "cap") n.cap = pick(CAPS.filter((c) => c !== look.cap)); else n[k] = !look[k]; if (!looks.some((x) => same(x, n))) looks.push(n); } if (looks.length < 6) return null;
  const taken = new Set(stops.map((s) => s.cam)), free = shuffle(cams.filter((c) => !taken.has(c.id) && !closeBy.includes(c))), liar = 1 + int(5), suspects = shuffle(gangs.map((g, i): Suspect => ({ id: g.id, name: g.leader, area: g.area, look: looks[i], claim: { cam: free[i].id, slot: slotAt(stops[0].leave) + 1 + int(6) }, honest: i > 0 && !(rule.liars && i === liar) })));

  // Whoever tells a lie can be proved wrong, and where no camera works people tell the truth.
  const dead = [...free.slice(6).filter((c) => random() < rule.dead && !ours(c.id)).map((c) => c.id), ...stops.filter((s) => s.broken).map((s) => s.cam)]; if (stops.filter((s) => s.broken).length > 2 || (last.broken && random() < 0.7)) return null;
  for (const [i, s] of stops.entries()) { s.liar = !s.broken && random() < rule.liar && !ours(s.cam); if (rule.coat && i > 0 && !s.broken && !stops.some((x) => x.coat) && i < stops.length - 1 && random() < 0.55) s.coat = true; }
  const kurta = pick(KURTAS); return { seed, level: Math.max(1, Math.min(MAX_LEVEL, l)), errand: pick(ERRANDS), kurta: kurta[0], colour: kurta[1], first: closeBy.map((c) => c.id), stops, suspects, culprit: gangs[0].id, hideouts, hideout: hideouts.indexOf(truth), call: rule.start + (75 + random() * 45) * 60, rumours: free.slice(6, 6 + rule.rumour).map((c) => c.id), dead };
}
/** Whether Krish wears the raincoat at a stop. He gets it just before he leaves. */
export const coated = (m: Mystery, stop: number) => m.stops.findIndex((s) => s.coat) >= 0 && stop > m.stops.findIndex((s) => s.coat);
export const wears = (m: Mystery, stop: number) => (coated(m, stop) ? COAT : { name: `${m.kurta} kurta`, colour: m.colour });
export const lookOf = (l: Look) => [l.cap ? `${l.cap} cap` : "no cap", l.tall ? "tall" : "short", l.bag ? "black backpack" : "no bag", l.limp ? "limps" : "walks normally"];
export const soundsOf = (h: Hideout) => h.near.map((k) => SOUNDS[k].hear);
