import { expect, test } from "vitest";
import { gangOf, GANGS } from "../src/data/gangs";
import { place } from "../src/sim/scenarios";
import { newNight, solve } from "../src/game/detective";
import { evening } from "./detective";

test("in the story the angry leader is the one, friendly areas help, and every night can be solved", () => {
  const e = evening(), [x, z] = place(72.82663, 19.38563), foes = GANGS.filter((g) => g.id !== "goregaon"); let short = 999;
  for (let i = 0; i < 44; i++) {
    const culprit = foes[i % foes.length].id, ours = ["malad", "andheri", "dadar"].flatMap((id) => gangOf(id).parts), without = [["Rishiraj"], ["Anand", "Vedant", "Rishiraj"], []][i % 3], n = newNight(i * 17 + 3, i % 2 ? 4 : 2, e.atlas, e.tape, e.areas, { x, z }, { culprit, ours, without, noDogs: i % 4 === 0 }), m = n.mystery;
    expect(m.culprit).toBe(culprit); expect(n.helpers.some((h) => without.includes(h.name))).toBe(false); for (const s of m.stops) if (ours.includes(n.cam(s.cam).area)) expect(s.liar).toBe(false); if (i % 4 === 0) { n.bring(m.stops.at(-1)!.cam); expect(n.dogs).toBeFalsy(); } solve(n); expect(n.phase, `night ${i}`).toBe("found"); expect(n.right).toBe(true); short = Math.min(short, n.left / 60);
  } expect(short).toBeGreaterThan(30);
}, 120000);
