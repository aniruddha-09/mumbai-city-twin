import { expect, test } from "vitest";
import { play } from "./bot";

test("a good player can still make it in the rain", { timeout: 60000 }, () => { const g = play("rain"); expect(g.late).toBe(false); });
