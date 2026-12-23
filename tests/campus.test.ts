import { expect, test } from "vitest";
import { STOREYS } from "../src/data/college";
import { Campus, LIFTS } from "../src/game/campus";
import type { Point } from "../src/game/town";
import { town } from "./bot";

const DT = 0.05, ground = town.grounds.get("college")!;
/** Follows the dots to a room, on foot and by lift, the way a player would. Returns how long it took. */
function goTo(c: Campus, me: Point, floor: number, room: number) {
  for (let t = 0; t < 90; t += DT) {
    const p = c.local(me), spot = c.spot(room); if (c.floor === floor && !c.riding(p) && Math.hypot(p.u - spot.u, p.v - spot.v) < 0.045) return t;
    const car = c.riding(p); if (car && car.y !== floor && car.to === car.y) car.to = floor; if (c.floor !== floor && c.atLift(p) && !c.waiting() && !c.coming()) c.call(p);
    const [, next] = c.way(me, floor, room); if (next) { const d = Math.hypot(next.x - me.x, next.z - me.z), step = Math.min(d, 0.2 * DT); if (d > 0.001) Object.assign(me, c.slide(me, { x: me.x + ((next.x - me.x) / d) * step, z: me.z + ((next.z - me.z) / d) * step })); }
    c.update(DT, c.local(me));
  }
  return -1;
}

test("the college is as it should be: four floors, five classes on each, two lifts, the labs in corners and the council on top", () => {
  expect(STOREYS).toHaveLength(4); expect(LIFTS).toHaveLength(2); const corner = (i: number) => [0, 3, 4, 7].includes(i), at = (f: number, kind: string) => STOREYS[f].rooms.findIndex((r) => r.kind === kind);
  for (const s of STOREYS) expect(s.rooms.filter((r) => r.kind === "class")).toHaveLength(5);
  expect(corner(at(2, "physics"))).toBe(true); expect(corner(at(2, "chemistry"))).toBe(true); expect(at(3, "council")).toBeGreaterThanOrEqual(0); expect(STOREYS[2].rooms.filter((r) => r.kind === "class").every((r) => r.name.includes("Computer"))).toBe(true);
});
test("every room can be reached from the gate, and from the room before it", () => {
  const c = new Campus(ground), me = { ...c.world({ u: -1.25, v: 0 }) };
  for (const f of [2, 0, 3, 1]) for (let r = 0; r < 8; r++) expect(goTo(c, me, f, r), `floor ${f}, room ${r}`).toBeGreaterThanOrEqual(0);
});
test("nobody walks through walls, desks or shut lift doors", () => {
  const c = new Campus(ground); for (let f = 0; f < 4; f++) { c.floor = f; let me = c.world({ u: 0.11, v: 0 }), a = 1; for (let i = 0; i < 6000; i++) { if (i % 40 === 0) a = Math.sin(i * 12.9898 + f) * 43758; me = c.slide(me, { x: me.x + Math.cos(a) * 0.02, z: me.z + Math.sin(a) * 0.02 }); const p = c.local(me); if (f) expect(c.inside(p)).toBe(true); for (const [v0, v1, u0, u1] of c.blocks(f)) expect(p.v > v0 && p.v < v1 && p.u > u0 && p.u < u1).toBe(false); } }
});
