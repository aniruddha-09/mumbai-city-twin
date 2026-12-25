import { expect, test } from "vitest";
import { PLATFORM, Town } from "../src/game/town";
import { RAKE } from "../src/game/solid";
import { blocks, city } from "./bot";

test("the tracks are straight along every platform, so that no train cuts across one", () => {
  const town = new Town(city, blocks), p = [0, 0, 0], wrong = new Set<string>(), edge = PLATFORM.off - PLATFORM.half; expect(town.stops.length).toBeGreaterThan(60);
  town.tracks.forEach((t, line) => { if (!t) return; for (let d = 0; d < t.length; d += 0.05) { t.point(d, p); for (const s of town.stops) {
    if (Math.abs(p[0] - s.x) > 1.6 || Math.abs(p[1] - s.z) > 1.6) continue; const [along, side] = town.across(s, p[0], p[1]); if (Math.abs(along) > PLATFORM.long) continue;
    // Half a train on either side of the middle of the track, up to where the platform begins. A corner of a coach may hang over the edge, as it does in Dadar.
    if (Math.abs(side) + RAKE.off + RAKE.wide > edge + 0.03) wrong.add(`${s.hub}: ${city.lines[line].id}`);
  } } });
  expect([...wrong]).toEqual([]);
}, 60_000);
