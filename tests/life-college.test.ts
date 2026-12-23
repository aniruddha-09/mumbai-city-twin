import { expect, test } from "vitest";
import { live } from "./bot";

test("Virar to college by train, and five questions with Rishiraj", { timeout: 60000 }, () => { const g = live("college"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); expect(g.right).toBe(5); expect(g.stars).toBe(3); });
