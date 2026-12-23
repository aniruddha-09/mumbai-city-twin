import { expect, test } from "vitest";
import { play } from "./bot";

test("a good player is on time on a normal day", { timeout: 60000 }, () => { const g = play("normal"); expect(g.late).toBe(false); expect(g.stars).toBeGreaterThan(1); });
