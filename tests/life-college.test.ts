import { expect, test } from "vitest";
import { live } from "./bot";

test("Virar to college by train, up in the lift to class, five questions, both labs and the council", { timeout: 60000 }, () => { const g = live("college"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); expect(g.right).toBe(5); expect(g.stars).toBe(3); });
