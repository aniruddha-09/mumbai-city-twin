import { expect, test } from "vitest";
import { GANGS } from "../src/data/gangs";
import { fightFor } from "./bot";
test.each(GANGS.slice(1, 6).map((g) => g.id))("%s can be won", { timeout: 60000 }, (id) => { const g = fightFor(id), b = g.battle!; expect(g.mode).toBe("over"); expect(b.phase).toBe("won"); expect(b.flag).toBe(1); expect(b.brawl.left).toBe(0); expect(g.stars).toBeGreaterThan(0); });
