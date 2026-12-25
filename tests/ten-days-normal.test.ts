import { expect, test } from "vitest";
import { rideTo } from "../src/game/saga";
import { at, mornings, trip } from "./trips";

for (const bed of ["goregaon", "virar"] as const) test(`every morning can be done on time from ${bed}`, () => { expect(mornings("normal", bed)).toBeLessThanOrEqual(0); }, 120000);
test("the evenings, and the ride to a fight close to home", () => {
  const s = at("normal", "goregaon", "evening"); for (const id of ["ganpati", "dogs", "backroad"]) trip({ ...s, worked: id !== "backroad" }, id);
  const t = rideTo(s, "andheri"); expect(t).toBeNull();
}, 120000);
