import { expect, test } from "vitest";
import { GANGS } from "../src/data/gangs";
import { fightFor } from "./bot";
test.each(GANGS.slice(6, 12).map((g) => g.id))("%s can be won", { timeout: 60000 }, (id) => { const g = fightFor(id), b = g.battle!; expect(g.mode).toBe("over"); expect(b.phase).toBe("won"); expect(b.flag).toBe(1); expect(b.brawl.left).toBe(0); expect(g.stars).toBeGreaterThan(0); });
test("an area is defended against the gang next to it", { timeout: 60000 }, () => { const g = fightFor("malad", false, "borivali"), b = g.battle!; expect(b.defend).toBe(true); expect(b.gang.leader).toBe("Leopard"); expect(b.phase).toBe("won"); });
test("standing still loses the fight", { timeout: 60000 }, () => { const g = fightFor("south", true); expect(g.battle!.phase).toBe("lost"); expect(g.stars).toBe(0); });
