import { expect, test } from "vitest";
import { at, play } from "./bot";

const trips = [
  [at("Versova", 72.815, 19.13), at("Wilson College", 72.8101, 18.9565)],
  [at("Kandivali", 72.8726, 19.2062), at("VJTI", 72.8564, 19.021)],
];
test.each(trips.map(([home, work]) => ({ home, work })))("$home.name to $work.name can be done on time", { timeout: 60000 }, ({ home, work }) => { expect(play("normal", false, home, work).late).toBe(false); });
