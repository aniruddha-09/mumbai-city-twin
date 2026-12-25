import { expect, test } from "vitest";
import { chapter, newDrama, settle } from "../src/game/drama";
import { day } from "./bot";

test("the whole story can be played", () => {
  for (const second of [false]) {
    let s = newDrama("undercover", 2); while (!s.end) {
      const c = chapter(s)!, g = day(c.tale, false, Array.from({ length: 12 }, () => second)); expect(g.mode, c.id).toBe("over"); expect(g.failed, c.id).toBe(""); expect(g.late, c.id).toBe(false); expect(g.inTime, `${c.id} on time`).toBe(true); if (c.tale.drama) expect(g.choices.length + (c.tale.stages.some((x) => x.activity!.kind === "scene") ? 0 : 1), c.id).toBeGreaterThan(0);
      s = settle(s, { won: true, onTime: g.inTime, clean: g.clean, money: g.money, choices: g.choices });
    } expect(s.end).toBe("hero");
  }
}, 240000);
test("standing still is not enough", () => { for (const id of ["seth", "flyover"]) { let s = newDrama("undercover", 2); while (chapter(s)!.id !== id) s = { ...s, at: s.at + 1 }; const g = day(chapter(s)!.tale, true); expect(g.failed, id).not.toBe(""); } }, 120000);
