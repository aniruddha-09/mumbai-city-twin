import { expect, test } from "vitest";
import { live } from "./bot";

test("Goregaon to the office on time, around the fight", { timeout: 60000 }, () => { const g = live("office"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); });
