import fs from "node:fs";
import { describe, expect, test } from "vitest";
import type { City } from "../src/sim/city";
import { HOUR } from "../src/sim/people";
import { DRIVING, ON_TRAIN, QUEUEING, RIDING, Simulation, type Closures, type IncidentKind } from "../src/sim/simulation";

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

const busiest = city.roads.reduce((b, r, i) => (r[4] > city.roads[b][4] && r[5] < 0 ? i : b), 0);
const at = (kind: IncidentKind, road = busiest) => { const [a, b] = city.roads[road], n = city.roadNodes; return { id: 1, kind, road, x: (n[a * 2] + n[b * 2]) / 2, z: (n[a * 2 + 1] + n[b * 2 + 1]) / 2 }; };

describe("incidents", () => {
  test("a fight shuts the road until the police have driven there and cleared it", () => {
    const s = until(new Simulation(city, COUNT), 8.8), seen = new Set<string>();
    s.close(shut({ incidents: [at("fight")] }));
    expect(s.roadShut[busiest]).toBeGreaterThan(0);
    while (s.time < 10.5 * HOUR && s.scenes()[0].phase !== "over") { s.step(); seen.add(s.scenes()[0].phase); }
    expect([...seen]).toEqual(["called", "coming", "working", "over"]);
    expect(s.scenes()[0].age).toBeGreaterThan(13);
    expect(s.roadShut[busiest]).toBe(0); checkBooks(s);
  });

  test("an accident slows the road but leaves it open", () => {
    const s = until(new Simulation(city, COUNT), 8.8), before = s.roadSpeed[busiest * 2];
    s.close(shut({ incidents: [at("accident")] })); until(s, 8.87);
    expect(s.roadSpeed[busiest * 2]).toBeLessThan(before * 0.4);
    expect(s.graph.driveCost[busiest * 2]).toBeLessThan(s.graph.length[busiest * 4] / s.roadSpeed[busiest * 2] * 5);
  });

  test("a march moves from road to road and reopens them behind it", () => {
    const s = until(new Simulation(city, COUNT), 8.8); s.close(shut({ incidents: [at("march")] }));
    const first = s.scenes()[0]; until(s, 9.3); const later = s.scenes()[0];
    expect(Math.hypot(first.x - later.x, first.z - later.z)).toBeGreaterThan(2);
    expect(s.roadShut.reduce((n, r) => n + (r ? 1 : 0), 0)).toBeLessThanOrEqual(2);
    until(s, 10.7); expect(s.scenes()[0].phase).toBe("over"); expect(s.roadShut.some((r) => r > 0)).toBe(false);
  });

  test("a train that breaks down holds up the ones behind it, then moves again", () => {
    const s = until(new Simulation(city, COUNT), 9), dadar = city.stations.find((x) => x.name === "Dadar")!;
    s.close(shut({ incidents: [{ id: 1, kind: "breakdown", road: -1, x: dadar.x, z: dadar.z }] }));
    const line = s.scenes()[0].line, still = () => s.trainMoved.reduce((n, t, i) => n + (s.trainLine[i] === line && s.trainState[i] !== 2 && s.time - t > 240 ? 1 : 0), 0);
    until(s, 9.5); expect(still()).toBeGreaterThan(3); checkBooks(s);
    until(s, 10.2); expect(s.scenes()[0].phase).toBe("over"); expect(still()).toBeLessThan(2);
  });

  test("road works stay until they are taken away", () => {
    const s = until(new Simulation(city, 1500), 8.8); s.close(shut({ incidents: [at("roadworks")] })); until(s, 12);
    expect(s.roadShut[busiest]).toBeGreaterThan(0); s.close(shut({})); expect(s.roadShut[busiest]).toBe(0);
  });
});
