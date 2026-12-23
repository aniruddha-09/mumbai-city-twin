import { expect, test } from "vitest";
import { live } from "./bot";

test("the scooties get to the Malad back road and home again", { timeout: 60000 }, () => { const g = live("backroad"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); expect(g.money).toBe(140); });
