import { expect, test } from "vitest";
import { planTrip } from "../src/game/town";
import { blocks, HOME, play, town, WORK } from "./bot";

test("the way from Goregaon to Lower Parel is one Western line train", () => {
  const { steps } = planTrip(town, HOME, WORK);
  expect(steps.map((s) => (s.kind === "train" ? `${s.from.hub} to ${s.to.hub}` : s.kind))).toEqual([expect.stringMatching(/^(Goregaon|Ram Mandir|Jogeshwari) to (Lower Parel|Mahalaxmi|Prabhadevi)$/), "walk"]);
});
test("nobody can walk into a building", () => {
  const inside = (p: { x: number; z: number }) => town.clear({ ...p }, 0);
  for (let i = 0; i < blocks.length / 7; i += 701) {
    const goal = { x: blocks[i * 7] / 100, z: blocks[i * 7 + 1] / 100 }; let p = { x: goal.x + 1.3, z: goal.z + 0.4 }; if (inside(p) || !inside(goal)) continue;
    for (let k = 0; k < 120; k++) { const d = Math.hypot(goal.x - p.x, goal.z - p.z) || 1; p = town.slide(p, { x: p.x + ((goal.x - p.x) / d) * 0.02, z: p.z + ((goal.z - p.z) / d) * 0.02 }, 0.016); expect(inside(p)).toBe(false); }
  }
});
test("every platform can be reached from the road without touching a wall", () => {
  const stuck: string[] = [];
  for (const s of town.stops) for (const l of town.lanes) if (l.hub === s.hub && Math.hypot(l.stop.x - s.x, l.stop.z - s.z) < 0.15) for (const side of [0, 1]) {
    const path = town.way({ x: l.x0, z: l.z0 }, town.platform(s, side), s, side); let hit = false;
    for (let i = 0; i < path.length - 2; i += 2) for (let t = 0; t <= 1; t += 0.05) if (town.clear({ x: path[i] + (path[i + 2] - path[i]) * t, z: path[i + 1] + (path[i + 3] - path[i + 1]) * t }, 0.016)) hit = true;
    if (hit) stuck.push(`${s.hub} ${side}`);
  }
  expect(stuck).toEqual([]);
});
test("staying at home means half day", { timeout: 60000 }, () => { const g = play("normal", true); expect(g.late).toBe(true); expect(g.stars).toBe(0); });
