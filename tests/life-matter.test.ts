import { expect, test } from "vitest";
import { FRIENDS, TALES } from "../src/data/my-life";
import { live } from "./bot";

test("the matter: sticks and fruit, then home before the police", { timeout: 90000 }, () => {
  const g = live("matter"), m = g.matter!; expect(TALES.some((t) => t.id === "matter")).toBe(true); expect(g.mode).toBe("over"); expect(m.phase).toBe("home"); expect(m.hits).toBeGreaterThan(8); expect(g.late).toBe(false); expect(g.stars).toBeGreaterThan(1);
  for (const f of FRIENDS) if (f.name !== "Rishiraj") { const a = g.cast.find((x) => x.name === f.name)!; expect(Math.hypot(a.x - g.x, a.z - g.z), f.name).toBeLessThan(0.4); } // everyone is home
});
test("whoever just stands there when the police come is caught", { timeout: 90000 }, () => { const g = live("matter", true); expect(g.mode).toBe("over"); expect(g.matter!.phase).toBe("caught"); expect(g.late).toBe(true); expect(g.stars).toBe(0); });
