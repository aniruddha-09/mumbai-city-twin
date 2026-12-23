import { expect, test } from "vitest";
import { at, play } from "./bot";

const trips = [
  [at("Mulund", 72.952, 19.172), at("BKC", 72.8655, 19.0635)],
  [at("Dadar", 72.84, 19.02), at("IIT Bombay", 72.9133, 19.1334)],
  [at("Vashi", 73.0, 19.07), at("BKC", 72.8655, 19.0635)],
];
test.each(trips.map(([home, work]) => ({ home, work })))("$home.name to $work.name can be done on time", { timeout: 60000 }, ({ home, work }) => { expect(play("normal", false, home, work).late).toBe(false); });
