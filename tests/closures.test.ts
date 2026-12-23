import fs from "node:fs";
import { describe, expect, test } from "vitest";
import type { City } from "../src/sim/city";
import { HOUR } from "../src/sim/people";
import { SCENARIOS } from "../src/sim/scenarios";
import { DRIVING, IDLE, ON_TRAIN, QUEUEING, RIDING, Simulation, type Closures } from "../src/sim/simulation";

const city: City = JSON.parse(fs.readFileSync("public/city.json", "utf8"));
const COUNT = 6000;
const until = (s: Simulation, hour: number) => { while (s.time < hour * HOUR) s.step(); return s; };
const shut = (c: Partial<Closures>): Closures => ({ incidents: [], stations: [], lines: [], floods: [], roads: [], ...c });
const station = (name: string) => city.stations.findIndex((s) => s.name === name);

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

describe("closures", () => {
  test("nobody boards or waits at a shut station, and it works again after it opens", () => {
    const s = until(new Simulation(city, COUNT), 8.8), dadar = station("Dadar");
    s.close(shut({ stations: [dadar] })); until(s, 9.2);
    const waiting = () => s.queueCount.reduce((n, count, q) => n + (s.graph.platformHub[q >> 1] === dadar ? count : 0), 0);
    expect(waiting()).toBe(0); checkBooks(s);
    s.close(shut({}));
    let most = 0; while (s.time < 9.7 * HOUR) { s.step(); most = Math.max(most, waiting()); }
    expect(most).toBeGreaterThan(0);
  });

  test("a stopped line empties, and people find another way", () => {
    const s = until(new Simulation(city, COUNT), 9), riders = () => s.trainLoad.reduce((n, load, t) => n + (s.trainLine[t] === 0 ? load : 0), 0);
    const following = Array.from(s.state.keys()).filter((i) => s.state[i] === ON_TRAIN && s.trainLine[s.at[i]] === 0);
    expect(riders()).toBeGreaterThan(20);
    s.close(shut({ lines: [0] })); until(s, 9.6);
    expect(riders()).toBe(0); checkBooks(s);
    until(s, 14);
    expect(following.filter((i) => s.state[i] === IDLE).length / following.length).toBeGreaterThan(0.95);
  });

  test("a flood keeps new traffic out and slows the trains that cross it", () => {
    const s = until(new Simulation(city, COUNT), 8.5);
    s.close(SCENARIOS[0].make(city));
    expect(s.roadShut.reduce((a, b) => a + b, 0)).toBeGreaterThan(40);
    expect(s.hopFlooded.reduce((a, b) => a + b, 0)).toBeGreaterThan(6);
    until(s, 10); checkBooks(s);
    const wet = Array.from(s.state.keys()).filter((i) => s.state[i] === RIDING && s.roadShut[s.graph.ref[s.at[i]] >> 1]);
    expect(wet.length).toBeLessThan(5);
  });

  test("the way someone plans to travel avoids what has shut", () => {
    const s = until(new Simulation(city, COUNT), 8.9), western = 0;
    const rider = Array.from(s.state.keys()).find((i) => s.state[i] === QUEUEING && s.graph.platformLine[s.at[i] >> 1] === western)!;
    expect(s.journey(rider).some((leg) => leg.line === western)).toBe(true);
    s.close(shut({ lines: [western] })); until(s, 9.2);
    expect(s.journey(rider).some((leg) => leg.line === western)).toBe(false);
  });
});
