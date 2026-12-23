import { expect, test } from "vitest";
import { GANGS, gangOf, NICKNAMES } from "../src/data/gangs";
import { after, attacker, battleFor, newWar, readWar, standing, won, writeWar, type War } from "../src/game/war";
import { city, town } from "./bot";

const towns = [...city.wards.map((w) => w.name), ...city.zones.filter((z) => z[1] < 0).map((z) => z[4]!)];
test("every part of the map belongs to exactly one gang", () => { expect(GANGS.flatMap((g) => g.parts).sort()).toEqual([...towns].sort()); });
test("neighbours know each other, and all areas can be reached", () => {
  for (const g of GANGS) { for (const n of g.next) expect(gangOf(n).next, `${g.id} and ${n}`).toContain(g.id); expect(g.count).toBeLessThanOrEqual(NICKNAMES.length); }
  const seen = new Set(["goregaon"]); for (const id of seen) gangOf(id).next.forEach((n) => seen.add(n)); expect(seen.size).toBe(GANGS.length);
});
test("every gang has open ground of its own", () => { for (const g of GANGS) if (g.id !== "goregaon") { const p = town.grounds.get(`turf:${g.id}`)!; for (const [k, o] of town.grounds) if (o !== p) expect(Math.hypot(o.x - p.x, o.z - p.z), `${g.id} and ${k}`).toBeGreaterThan(o.r + p.r); for (const s of town.stops) expect(Math.hypot(s.x - p.x, s.z - p.z), `${g.id} and ${s.hub}`).toBeGreaterThan(1.5); } });

test("the war starts with Malad, then Raka's revenge, and then everything next to an own area", () => {
  let w = newWar(); expect(standing(w, "malad")).toBe("open"); expect(standing(w, "andheri")).toBe("locked"); expect(battleFor(w, "malad")).toEqual({ tale: "matter" });
  w = after(w, "malad", false).war; expect(w.own).toEqual(["goregaon"]);
  w = after(w, "malad", true).war; expect(standing(w, "goregaon")).toBe("attacked"); expect(standing(w, "andheri")).toBe("locked"); expect(battleFor(w, "goregaon")).toEqual({ tale: "revenge" });
  w = after(w, "goregaon", true).war; expect(standing(w, "goregaon")).toBe("own"); expect(standing(w, "andheri")).toBe("open"); expect(standing(w, "south")).toBe("locked"); expect(battleFor(w, "andheri")).toEqual({ gang: "andheri", defend: false });
});
const start: War = { own: ["goregaon", "malad"], revenge: true, wins: 1, attack: null };
test("after every third win a gang attacks, and an area nobody defends is lost", () => {
  let w = after(after(start, "andheri", true).war, "bandra", true).war; expect(w.wins).toBe(3); expect(w.attack).toBe("malad"); expect(standing(w, "malad")).toBe("attacked"); expect(w.own).not.toContain(attacker(w, "malad").id);
  expect(after(w, "malad", true).war).toMatchObject({ attack: null, own: w.own }); expect(after(w, "malad", false).war.own).not.toContain("malad"); expect(after(w, "kurla", false).war).toEqual(w);
  w = after(w, "kurla", true).war; expect(w.own).toContain("kurla"); expect(w.own).not.toContain("malad"); expect(standing(w, "malad")).toBe("open"); expect(battleFor(w, "malad")).toEqual({ gang: "malad", defend: false });
});
test("all of Mumbai can be won", () => { let w = start; for (let i = 0; i < 60 && !won(w); i++) { const id = w.attack ?? GANGS.find((g) => standing(w, g.id) === "open")!.id; w = after(w, id, true).war; } expect(won(w)).toBe(true); expect(w.attack).toBe(null); });
test("the war is saved, and days won before count", () => {
  const box = new Map<string, string>(), store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } }; expect(readWar(store)).toEqual(newWar()); expect(readWar(null)).toEqual(newWar());
  box.set("stars:my:matter", "2"); expect(readWar(store).own).toEqual(["goregaon", "malad"]); writeWar(store, start); expect(readWar(store)).toEqual(start); box.set("gang-war", "{oops"); expect(readWar(store)).toEqual(newWar()); box.set("gang-war", '{"own":["malad","moon"],"attack":"moon"}'); expect(readWar(store)).toEqual({ own: ["goregaon", "malad"], revenge: false, wins: 0, attack: null });
});
