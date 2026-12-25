import { expect } from "vitest";
import { cards, newSaga, skyOf, type Bed, type Saga } from "../src/game/saga";
import { day } from "./bot";

/** A morning on a day with that kind of trouble. */
export const at = (sky: string, bed: Bed, part: Saga["part"] = "morning"): Saga => { for (let seed = 1; ; seed++) if (skyOf({ seed }, 3) === sky) return { ...newSaga(seed), day: 3, bed, part, money: 400, own: ["goregaon", "malad"] }; };
export const trip = (s: Saga, id: string) => { const c = cards(s).find((x) => x.id === id)!, g = day(c.tale!), late = !g.inTime; console.log(id, s.bed, skyOf(s, s.day), c.tale!.start, c.tale!.stages[0].by, g.mode, "late", late, "stars", g.stars, "money", Math.round(g.money)); expect(g.mode, id).toBe("over"); expect(g.money).toBeGreaterThanOrEqual(0); return late; };
/** Does everything that a morning offers, and says how many of them were late. */
export const mornings = (sky: string, bed: Bed) => { const s = at(sky, bed); return cards(s).filter((c) => trip(s, c.id)).length; };
