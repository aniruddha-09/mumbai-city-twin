import fs from "node:fs";
import { expect, test } from "vitest";
import type { City } from "../src/sim/city";
import { HOUR } from "../src/sim/people";
import { DRIVING, IDLE, ON_TRAIN, QUEUEING, RIDING, Simulation } from "../src/sim/simulation";

const city: City = JSON.parse(fs.readFileSync("public/city.json", "utf8"));
const COUNT = 6000;
const until = (s: Simulation, hour: number) => { while (s.time < hour * HOUR) s.step(); return s; };

/** Counts kept up to date by hand must match what a fresh count gives. */
function checkBooks(s: Simulation) {
  const queued = new Int32Array(s.queueCount.length), aboard = new Int32Array(s.trainLoad.length), roads = new Int32Array(s.roadLoad.length);
  s.state.forEach((state, i) => {
    if (state === QUEUEING) queued[s.at[i]]++;
    if (state === ON_TRAIN) aboard[s.at[i]]++;
    if (state === DRIVING) roads[s.at[i]] += 4;
    if (state === RIDING) roads[s.graph.ref[s.at[i]]] += 1;
  });
  expect(queued).toEqual(s.queueCount); expect(aboard).toEqual(s.trainLoad); expect(roads).toEqual(s.roadLoad);
  s.trainLoad.forEach((n, t) => expect(n).toBeLessThanOrEqual(s.room(s.trainLine[t])));
}

test("every zone can be reached from every other zone", () => {
  const s = new Simulation(city, 1);
  expect(s.areas).toHaveLength(31);
  city.zones.forEach((goal, z) => { for (const zone of city.zones) if (zone[0] !== goal[0]) expect(s.next[z][zone[0]]).toBeGreaterThanOrEqual(0); });
});

test("everyone gets home at the end of a normal day, and the counts add up", () => {
  const s = new Simulation(city, COUNT);
  for (const hour of [8, 9.5, 14, 19]) { until(s, hour); checkBooks(s); }
  until(s, 27);
  expect(s.state.every((x) => x === IDLE)).toBe(true);
});

test("a day that is started in the afternoon looks like one that was played from the morning, and everyone gets home", () => {
  const a = new Simulation(city, COUNT), b = new Simulation(city, COUNT); b.skipTo(15.8 * 3600); until(a, 18); until(b, 18); checkBooks(b);
  const [x, y] = [a, b].map((s) => s.totals().travelling); expect(Math.abs(x - y)).toBeLessThan(x * 0.1);
  expect(b.trainPos.length).toBe(a.trainPos.length); until(b, 27); expect(b.state.every((s) => s === IDLE)).toBe(true);
});

test("the same day plays out the same way twice", () => {
  const a = until(new Simulation(city, 2000), 9), b = until(new Simulation(city, 2000), 9);
  expect(a.pos).toEqual(b.pos); expect(a.totals()).toEqual(b.totals());
});

