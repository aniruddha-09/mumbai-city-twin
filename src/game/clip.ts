import { gangOf } from "../data/gangs";
import { randomFrom } from "../sim/city";
import { coated, slotTime, SLOT, wears, type Vehicle, type Way } from "./mystery";
import type { Night, Walker } from "./night";

/** Ten minutes of the city are shown in this many seconds. */
export const LENGTH = 30;
export type Step = { t: number; x: number; z: number };
export type Body = { who: Walker; shirt: string; trousers: string; bag: string | null; cap: string | null; tall: number; limp: boolean; /** The golden box. */ box?: boolean; /** When the raincoat goes on. */ coat?: number; path: Step[] };
export type Car = { kind: Vehicle["kind"]; paint: string; /** Comes, stops at z, and goes. */ come: number; stop: number; go: number; z: number };
export type Pass = { at: number; toward: string; colour: string };
/** One video. x runs to the right (east), z towards the camera (south), in metres. */
export type Clip = { name: string; station: boolean; bodies: Body[]; cars: Car[]; trains: Pass[]; from: number };

const EDGE = -2.7, KERB = 8.6, SHIRTS = ["#e8e4da", "#2e6fbb", "#3a9d6e", "#5a3f7a", "#34495e", "#c7d36f", "#b9553b", "#8fb3c9", "#d9c7a0", "#4a4f57", "#a7424a", "#6f8f5a"], LEGS = ["#2f3540", "#34383d", "#5a4a3a", "#2c4f7c", "#6a675f"], CAP = { red: "#d3222a", white: "#f7f7f4", black: "#111214" }, BAGS = ["#111214", "#7c1c21", "#2c4f7c", "#6b6f3a"];
/** Seconds to walk between two points of the picture. */
const steps = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z) / 3.4;

/** What a camera saw in ten minutes. The same ten minutes always look the same. */
export function film(night: Night, cam: number, slot: number): Clip {
  const { mystery: m, tape } = night, c = night.cam(cam), from = slotTime(slot), random = randomFrom(m.seed * 31 + cam * 977 + slot * 7), pick = <T,>(a: readonly T[]) => a[Math.floor(random() * a.length)], at = (t: number) => ((t - from) / SLOT) * LENGTH, { city } = night.atlas;
  const trains: Pass[] = c.station ? tape.trainsAt(c.name, from - 40, from + SLOT + 40).map(({ run, at: t }) => ({ at: at(t), toward: run.toward, colour: city.lines[run.line].colour })) : [], bodies: Body[] = [], cars: Car[] = [], place = () => ({ x: -9 + random() * 15, z: 0 + random() * 6.5 });
  const door = (x: number) => ({ x: Math.max(-9, Math.min(7, x)), z: EDGE - 0.6 }), sides = [{ x: -15, z: 2 }, { x: -15, z: 5 }, { x: -4, z: 13 }, { x: 4, z: 13 }];

  // Everybody else: as many as there really were.
  const count = Math.min(36, 19 + Math.round(tape.near(c.x, c.z, 2.6, from + SLOT / 2).length / 6)), plain = (): Omit<Body, "path"> => ({ who: "other", shirt: pick(SHIRTS), trousers: pick(LEGS), bag: random() < 0.4 ? pick(BAGS) : null, cap: random() < 0.3 ? pick(Object.values(CAP)) : null, tall: pick([0.9, 1, 1, 1.12]), limp: random() < 0.05 });
  const wander = (body: Omit<Body, "path">) => {
    const mid = place(), kind = random(), start = random() * (LENGTH + 6) - 6, wait = random() < 0.35 ? 4 + random() * 12 : random(), train = trains.length ? pick(trains) : null; let a: { x: number; z: number }, b: { x: number; z: number }, t0 = start;
    if (train && kind < 0.35) { a = door(mid.x + random() * 4 - 2); b = random() < 0.4 ? { x: KERB, z: 1 + random() * 6 } : pick(sides); t0 = train.at + 0.3 + random(); } else if (train && kind < 0.65) { a = pick(sides); b = door(mid.x + random() * 4 - 2); const end = train.at + random() * 0.8; t0 = end - steps(a, mid) - wait - steps(mid, b); } else { a = pick(sides); b = random() < 0.3 ? { x: KERB, z: 1 + random() * 6 } : pick(sides.filter((s) => s !== a)); }
    const t1 = t0 + steps(a, mid), t2 = t1 + wait; bodies.push({ ...body, path: [{ t: t0, ...a }, { t: t1, ...mid }, { t: t2, ...mid }, { t: t2 + steps(mid, b), ...b }] });
  };
  for (let i = 0; i < count; i++) wander(plain());
  // People who look like him from far away.
  for (let i = 0; i < 2; i++) if (random() < 0.3 + m.level * 0.1) wander({ ...plain(), shirt: i && m.stops.some((s) => s.coat) ? "#8a9097" : m.colour, limp: false });

  // The six, where they say they were. Only the honest ones are there.
  for (const s of m.suspects) if (s.honest && s.claim.cam === cam && s.claim.slot === slot) { const p = place(), a = pick(sides), t = 2 + random() * 5, wait = 11 + random() * 6; bodies.push({ who: { suspect: s.id }, shirt: gangOf(s.id).colour, trousers: "#2a2c33", bag: s.look.bag ? "#111214" : null, cap: s.look.cap && CAP[s.look.cap], tall: s.look.tall ? 1.2 : 0.88, limp: s.look.limp, path: [{ t, ...a }, { t: t + steps(a, p), ...p }, { t: t + steps(a, p) + wait, ...p }, { t: t + steps(a, p) * 2 + wait, ...pick(sides) }] }); }

  // Krish, and the one with him.
  const i = m.stops.findIndex((s) => s.cam === cam), stop = m.stops[i]; if (stop && night.visit(cam, slot)) {
    const spot = randomFrom(m.seed + cam), k = { x: -6 + spot() * 9, z: 1 + spot() * 4 }, beside = { x: k.x - 0.85, z: k.z + 0.25 }, look = m.suspects.find((s) => s.id === m.culprit)!.look, a = at(stop.arrive), l = at(stop.leave), road = { x: KERB, z: 2 + spot() * 4 }, before: Way | null = i ? m.stops[i - 1].out : null, out = stop.out;
    const way = out.kind === "walk" ? { north: { x: -11.5, z: EDGE }, west: { x: -15, z: 3 }, east: { x: 15, z: 3.5 }, south: { x: 0, z: 13 } }[out.way] : out.kind === "train" ? door(k.x) : road, into = before?.kind === "train" ? door(k.x + 2) : before ? road : { x: -15, z: 3 }, shift = (p: { x: number; z: number }, by = 0.8) => ({ x: p.x - by, z: p.z + 0.2 });
    // They never walk faster than the time allows.
    const go = steps(k, way), come = steps(into, k), room = Math.max(0.2, l - a), squeeze = Math.min(1, room / (go + come + 0.6)), t1 = a + come * squeeze, t2 = l - go * squeeze, coat = coated(m, i), shirt = wears(m, i).colour;
    bodies.push({ who: "krish", shirt, trousers: "#f1ece0", bag: null, cap: null, tall: 1, limp: false, box: !coat, coat: stop.coat ? t2 - 0.8 : undefined, path: [{ t: a, ...into }, { t: t1, ...k }, { t: t2, ...k }, { t: l, ...way }] });
    const first = i ? [{ t: a, ...shift(into) }, { t: t1, ...beside }] : [{ t: t1 + (t2 - t1) * 0.15, ...pick(sides.slice(0, 2)) }, { t: t1 + (t2 - t1) * 0.6, ...beside }]; bodies.push({ who: "taker", shirt: "#23262e", trousers: "#3a3f49", bag: look.bag ? "#111214" : null, cap: look.cap && CAP[look.cap], tall: look.tall ? 1.2 : 0.88, limp: look.limp, path: [...first, { t: t2, ...beside }, { t: l, ...shift(way) }] });
    if (before?.kind === "road") cars.push({ kind: before.vehicle.kind, paint: before.vehicle.paint, come: a - 2.2, stop: a - 0.4, go: a + 2, z: road.z }); if (out.kind === "road") cars.push({ kind: out.vehicle.kind, paint: out.vehicle.paint, come: l - 4.5, stop: l - 2.6, go: l + 0.7, z: road.z });
  }
  const free = (t: number) => cars.every((x) => Math.abs((x.stop + x.go) / 2 - t) > 6), south = c.z > 62; for (let n = 0; n < 7; n++) { const t = random() * LENGTH; if (!free(t)) continue; const kind = pick(south ? (["taxi", "taxi", "car", "tempo"] as const) : (["auto", "auto", "taxi", "car", "tempo"] as const)); cars.push({ kind, paint: kind === "car" ? pick(["#b3262e", "#ffffff", "#2c4f9c", "#a9b0b5"]) : kind === "tempo" ? pick(["#f4f4f0", "#3a6fc4", "#3f9a5a"]) : "#ffffff", come: t - 2, stop: t, go: t + 1 + random() * 2.5, z: 1 + random() * 5 }); }
  return { name: c.name, station: c.station, bodies, cars, trains, from };
}
/** Where somebody is, or null when they are not in the picture. */
export function stand(b: Body, t: number): { x: number; z: number; heading: number; moving: boolean } | null {
  const p = b.path; if (t < p[0].t || t > p[p.length - 1].t) return null; let i = 0; while (i < p.length - 2 && t > p[i + 1].t) i++; const a = p[i], c = p[i + 1], k = c.t > a.t ? (t - a.t) / (c.t - a.t) : 1, dx = c.x - a.x, dz = c.z - a.z, moving = Math.hypot(dx, dz) > 0.1;
  const f = moving ? [dx, dz] : i ? [a.x - p[i - 1].x, a.z - p[i - 1].z] : [0, 1]; return { x: a.x + dx * k, z: a.z + dz * k, heading: Math.atan2(f[1], f[0]), moving };
}
