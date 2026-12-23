import { expect, test } from "vitest";
import { live } from "./bot";

test("the packed local from Lower Parel, down BEST Nagar road, the aarti and the dance", { timeout: 90000 }, () => { const g = live("ganpati"); expect(g.mode).toBe("over"); expect(g.inTime).toBe(true); expect(g.festival!.claps).toBeGreaterThan(10); expect(g.stars).toBe(3); });
