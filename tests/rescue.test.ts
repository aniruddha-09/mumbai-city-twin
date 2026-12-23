import { expect, test } from "vitest";
import { GANGS } from "../src/data/gangs";
import { rescueFrom } from "./bot";

test.each(GANGS.filter((g) => g.id !== "goregaon").map((g, i, all) => [g.id, all[(i + 2) % all.length].id]))("Krish can be freed in %s from %s", { timeout: 60_000 }, (area, gang) => {
  const g = rescueFrom(area, gang), b = g.battle!; expect(b.rescue).toBe(true); expect(b.phase).toBe("won"); expect(b.brawl.fighters.some((f) => f.who.name === "Krish")).toBe(false); expect(g.stars).toBeGreaterThan(0);
});
test("standing still loses the fight", { timeout: 60_000 }, () => { expect(rescueFrom("malad", "worli", true).battle!.phase).toBe("lost"); });
