import { expect, test } from "vitest";
import { play } from "./bot";

test("a good player can still make it on a bad day", { timeout: 60000 }, () => { const g = play("bad"); expect(g.late).toBe(false); });
