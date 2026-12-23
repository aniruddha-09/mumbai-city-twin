import { expect, test } from "vitest";
import { live } from "./bot";
test("revenge night: balloons from the terrace, the gate, and Raka", { timeout: 60000 }, () => { const g = live("revenge"), b = g.battle!; expect(g.mode).toBe("over"); expect(b.phase).toBe("won"); expect((b as { soaked?: number }).soaked).toBeGreaterThan(3); expect(b.brawl.gate!.least).toBeGreaterThan(50); expect(b.brawl.boss!.hp).toBe(0); expect(g.stars).toBeGreaterThan(1); expect(g.trouble.roads).toHaveLength(1); });
test("nobody holds the gate alone by standing still", { timeout: 60000 }, () => { const g = live("revenge", true); expect(g.battle!.phase).toBe("lost"); expect(g.late).toBe(true); expect(g.stars).toBe(0); });
