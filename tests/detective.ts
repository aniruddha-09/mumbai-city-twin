import fs from "node:fs";
import { seatSights } from "../src/data/sights";
import { newNight } from "../src/game/detective";
import { cameras, surroundings, type Atlas, type Named } from "../src/game/mystery";
import { EVENING, pack, Recording, type Moment } from "../src/game/recording";
import { place } from "../src/sim/scenarios";
import { Simulation } from "../src/sim/simulation";
import { city } from "./bot";

/** Records a whole evening, as the page does. */
export function evening(people = 6000) {
  const sim = new Simulation(city, people); sim.skipTo(EVENING.from - 2.2 * 3600); const n = sim.state.length, f = { xz: new Float32Array(n * 2), angle: new Float32Array(n), kind: new Uint8Array(n), trains: new Float32Array(sim.trainLine.length * 3) }, moments: Moment[] = [];
  while (sim.time < EVENING.to) { sim.step(); if (sim.time >= EVENING.from + moments.length * EVENING.every) { sim.snapshot(f.xz, f.angle, f.kind, f.trains); moments.push(pack(f)); } }
  const tape = new Recording(city, [...sim.trainLine], { moments, homes: sim.homes() }), places = JSON.parse(fs.readFileSync("public/places.json", "utf8")) as Named[], seats = seatSights(city, place), [x, z] = place(72.83838, 19.153825);
  const atlas: Atlas = { city, cams: cameras(city, seats, places, sim.areas), places, home: { x, z }, hears: surroundings(city, places, seats) }; return { tape, atlas, areas: sim.areas, sim };
}
export type Evening = ReturnType<typeof evening>;
export const night = (e: Evening, seed: number, level: number) => { const [x, z] = place(72.82663, 19.38563); return newNight(seed, level, e.atlas, e.tape, e.areas, { x, z }); };

