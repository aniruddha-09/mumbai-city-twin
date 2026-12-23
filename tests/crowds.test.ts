import fs from "node:fs";
import { describe, expect, test } from "vitest";
import type { City } from "../src/sim/city";
import { HOUR } from "../src/sim/people";
import { DRIVING, ON_TRAIN, QUEUEING, RIDING, Simulation, type Closures } from "../src/sim/simulation";

const city: City = JSON.parse(fs.readFileSync("public/city.json", "utf8"));
const COUNT = 6000;
const until = (s: Simulation, hour: number) => { while (s.time < hour * HOUR) s.step(); return s; };
const shut = (c: Partial<Closures>): Closures => ({ incidents: [], stations: [], lines: [], floods: [], roads: [], ...c });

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

const stadium = { name: "Wankhede Stadium", x: -67.5, z: 179.3, crowd: 500 }, best = { x: -53.7, z: -59.8 };

describe("crowds and trips", () => {
  test("a match fills up, empties, and everyone who came gets home", () => {
    const s = until(new Simulation(city, 3000, 800), 14);
    expect(s.gather(stadium, "in")).toBe(true); expect(s.crowds()[0].coming).toBe(500);
    until(s, 17.5); const full = s.crowds()[0]; expect(full.inside).toBeGreaterThan(470); expect(full.coming + full.inside).toBe(500); checkBooks(s);
    s.gather(stadium, "out"); until(s, 18.2); expect(s.crowds()[0].leaving).toBeGreaterThan(20); checkBooks(s);
    until(s, 23); expect(s.crowds()).toHaveLength(0);
  });

  test("a college can get over without having started, and the same people can be called again", () => {
    const s = until(new Simulation(city, 1000, 300), 13), college = { ...stadium, name: "College", crowd: 300 };
    s.gather(college, "out"); expect(s.crowds()[0].leaving).toBe(300); expect(s.gather({ ...college, name: "Other" }, "in")).toBe(false);
    until(s, 18); expect(s.crowds()).toHaveLength(0); expect(s.gather({ ...college, name: "Other" }, "in")).toBe(true);
  });

  test("calling no crowd leaves the day exactly as it was", () => {
    const a = until(new Simulation(city, 2000), 9), b = until(new Simulation(city, 2000, 500), 9);
    expect(b.pos.slice(0, 2000)).toEqual(a.pos); expect(b.totals()).toEqual(a.totals());
  });

  test("a trip is planned both ways, gets longer when its line stops, and agrees with the travel time map", () => {
    const s = until(new Simulation(city, COUNT), 9), before = s.plan(best, stadium);
    expect(before.transit!.legs.some((l) => l.mode === "train")).toBe(true); expect(before.drive!.legs.every((l) => l.mode === "drive")).toBe(true);
    expect(before.transit!.minutes).toBeGreaterThan(35); expect(before.transit!.minutes).toBeLessThan(120);
    const node = s.nearestNode(best.x, best.z), road = city.roads.findIndex(([a, b]) => a === node || b === node);
    expect(Math.abs(s.reach(stadium)[road] - before.transit!.minutes)).toBeLessThan(12);
    s.close(shut({ lines: [city.lines.findIndex((l) => l.id === "western")] }));
    expect(s.plan(best, stadium).transit!.minutes).toBeGreaterThan(before.transit!.minutes + 5);
  });
});
