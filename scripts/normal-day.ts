// Runs one full day with nothing shut and saves it, so the page can say how much worse a closure makes things.
import fs from "node:fs";
import type { City } from "../src/sim/city";
import { HOUR } from "../src/sim/people";
import { Simulation } from "../src/sim/simulation";

const sim = new Simulation(JSON.parse(fs.readFileSync("public/city.json", "utf8")) as City);
const every = 600, travelling: number[] = [], stuck: number[] = [], trip: number[] = [], areas: number[][] = [], start = sim.time;
for (let next = start; next < start + 24 * HOUR; next += every) {
  while (sim.time < next) sim.step();
  const t = sim.totals();
  travelling.push(t.travelling); stuck.push(t.stuck); trip.push(Math.round(t.trip * 10) / 10); areas.push(t.areas);
}
fs.writeFileSync("src/data/normal-day.json", JSON.stringify({ start, every, travelling, stuck, trip, areas }));
console.log("busiest", Math.max(...travelling), "most stuck", Math.max(...stuck));
