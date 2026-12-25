import { expect, test } from "vitest";
import { cards, newSaga, type Saga } from "../src/game/saga";
import { Visarjan } from "../src/game/visarjan";
import { day } from "./bot";

const last = (more: Partial<Saga>): Saga => ({ ...newSaga(11), day: 10, ...more }), play = (s: Saga, sleepy = false) => { const g = day(cards(s)[0].tale!, sleepy), b = g.battle as Visarjan; console.log("visarjan", b.party.rivals.join(), "won", b.phase, "downs", b.brawl.downs, "stars", g.stars, "minutes", Math.round((g.time / 60) % 1440)); return { g, b }; };
test("with nobody angry there is no fight, and Bappa reaches the sea", () => { const { g, b } = play(last({ anger: {}, guests: ["dadar", "worli"] })); expect(b.phase).toBe("won"); expect(b.brawl.on).toBe(false); expect(b.walk).toBeGreaterThan(0.95); expect(g.cast.some((a) => a.name === "Nora")).toBe(true); });
test("angry leaders come with their boys and can be beaten", () => { const { b } = play(last({ anger: { south: 3, worli: 2, dadar: 2 }, hearts: { building: 3, boys: 3, rishiraj: 3, dogs: 0, office: 2 }, guests: ["kurla"] })); expect(b.party.rivals.length).toBe(3); expect(b.phase).toBe("won"); expect(b.walk).toBeGreaterThan(0.95); });
test("alone it is small but can be won, and doing nothing loses", () => { const s = last({ anger: { worli: 3 }, hearts: { building: 0, boys: 0, rishiraj: 0, dogs: 0, office: 0 } }); expect(play(s).b.phase).toBe("won"); expect(play(s, true).b.phase).toBe("lost"); });
