import { expect, test } from "vitest";
import { live } from "./bot";

test("from work to Ram Mandir, and Nora and Simba bring every ball back", { timeout: 60000 }, () => { const g = live("dogs"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); expect(g.fetched).toBe(5); });
