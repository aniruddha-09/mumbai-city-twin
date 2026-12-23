import { expect, test } from "vitest";
import { at, play } from "./bot";

const trips = [
  [at("Ghatkopar", 72.915, 19.088), at("Patkar College", 72.8456, 19.1686)],
  [at("Sion", 72.862, 19.04), at("Fort", 72.834, 18.935)],
];
test.each(trips.map(([home, work]) => ({ home, work })))("$home.name to $work.name can be done on time", { timeout: 60000 }, ({ home, work }) => { expect(play("normal", false, home, work).late).toBe(false); });
