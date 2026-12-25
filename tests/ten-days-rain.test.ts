import { expect, test } from "vitest";
import { rideTo } from "../src/game/saga";
import { day } from "./bot";
import { at, mornings, trip } from "./trips";

for (const bed of ["goregaon", "virar"] as const) test(`every morning can be done on time from ${bed}`, () => { expect(mornings("rain", bed)).toBeLessThanOrEqual(1); }, 120000);
test("the evenings, and the ride to a fight close to home", () => {
  const s = at("rain", "goregaon", "evening"); for (const id of ["ganpati", "dogs", "backroad"]) trip({ ...s, worked: id !== "backroad" }, id);
  const t = rideTo(s, "andheri"); const g = day(t!); console.log("ride", g.inTime, g.stars); expect(g.mode).toBe("over");
}, 120000);
