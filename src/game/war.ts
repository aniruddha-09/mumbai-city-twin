import { FIRST, GANGS, gangOf, HOME_AREA } from "../data/gangs";
import type { Tale } from "../data/my-life";

/** How far the player is: which areas are theirs, whether Raka's revenge is over, and which of their areas is under attack. */
export type War = { own: string[]; revenge: boolean; wins: number; attack: string | null };
export type Standing = "own" | "attacked" | "open" | "locked";
export const newWar = (): War => ({ own: [HOME_AREA], revenge: false, wins: 0, attack: null });
/** How many areas are won before a gang tries to take one back. */
const CALM = 3;

export const won = (w: War) => w.revenge && w.own.length === GANGS.length;
/** What can be done in an area. First comes Malad, then Raka's revenge at home, and after that everything next to an own area. */
export function standing(w: War, id: string): Standing {
  if (!w.own.includes(FIRST) && !w.revenge) return id === FIRST ? "open" : id === HOME_AREA ? "own" : "locked";
  if (!w.revenge) return id === HOME_AREA ? "attacked" : w.own.includes(id) ? "own" : "locked";
  if (w.own.includes(id)) return w.attack === id ? "attacked" : "own";
  return gangOf(id).next.some((n) => w.own.includes(n)) ? "open" : "locked";
}
/** An own area that touches a gang, the one held the longest first. The player's home is left alone. */
const target = (w: War) => w.own.find((id) => id !== HOME_AREA && gangOf(id).next.some((n) => !w.own.includes(n))) ?? null;
/** The gang that attacks an area. */
export const attacker = (w: War, id: string) => gangOf(gangOf(id).next.find((n) => !w.own.includes(n)) ?? id);

/** What a fight changes. news is what the map says about it. */
export function after(w: War, id: string, victory: boolean): { war: War; news: string } {
  const own = w.own.includes(id), name = gangOf(id).area;
  if (id === HOME_AREA) return victory ? { war: { ...w, own: w.own.includes(FIRST) ? w.own : [...w.own, FIRST], revenge: true }, news: w.revenge ? "Siddhivinayak is safe." : "Raka has given up. Now every gang next to you can be attacked." } : { war: w, news: "Raka broke the gate. Try again before Raka tells everyone." };
  if (own) return !victory && w.attack === id ? { war: { ...w, own: w.own.filter((x) => x !== id), attack: null }, news: `${name} is lost. Take it back.` } : w.attack === id ? { war: { ...w, attack: null }, news: `${name} is safe.` } : { war: w, news: "" };
  if (!victory) return { war: w, news: `${gangOf(id).leader} still has ${name}.` };
  // Whoever goes on without helping an area under attack loses it.
  const gone = w.attack, next: War = { own: [...w.own.filter((x) => x !== gone), id], revenge: w.revenge, wins: w.wins + 1, attack: null }; let news = `${name} is yours!`; if (gone) news += ` But nobody defended ${gangOf(gone).area}, and it is lost.`;
  if (next.revenge && next.wins % CALM === 0 && next.own.length < GANGS.length) { next.attack = target(next); if (next.attack) news += ` ${attacker(next, next.attack).leader} is attacking ${gangOf(next.attack).area}!`; }
  return { war: next, news };
}

/** The day that is played for an area. The first two are part of the story. */
export function battleFor(w: War, id: string): { tale: string } | { gang: string; defend: boolean } {
  if (id === HOME_AREA) return { tale: "revenge" }; if (id === FIRST && !w.revenge) return { tale: "matter" };
  return { gang: id, defend: w.attack === id };
}
export function battleTale(id: string, defend: boolean, from: string): Tale {
  const g = gangOf(id); return { id: `war:${id}`, name: defend ? `Defend ${g.area}` : `Fight for ${g.area}`, note: g.note, start: 21, from: `turf:${id}`, money: 200, done: defend ? `${g.area} is safe!` : `${g.area} is yours!`, third: "never go down in the fight", stages: [{ to: `turf:${id}`, by: 24, activity: { kind: "battle", gang: id, against: defend ? from : id } }] };
}

/** The fight at the end of the search for Krish. */
export const rescueTale = (area: string, from: string): Tale => ({ id: "rescue", name: "Krish is here!", note: "", start: 21, from: `turf:${area}`, money: 200, done: "Krish is free!", third: "never go down in the fight", stages: [{ to: `turf:${area}`, by: 24, activity: { kind: "battle", gang: area, against: from, rescue: true } }] });

const KEY = "gang-war";
/** What was saved. Someone who has won the matter or the revenge before starts from there. */
export function readWar(store: Pick<Storage, "getItem"> | null): War {
  try {
    const old = store?.getItem(KEY); if (old) { const w = JSON.parse(old) as War, own = Array.isArray(w.own) ? w.own.filter((id) => GANGS.some((g) => g.id === id)) : []; return { own: [...new Set([HOME_AREA, ...own])], revenge: !!w.revenge, wins: Number(w.wins) || 0, attack: own.includes(w.attack ?? "") ? w.attack : null }; }
    const w = newWar(), has = (id: string) => Number(store?.getItem(`stars:my:${id}`)) > 0; if (has("matter") || has("revenge")) w.own.push(FIRST); w.revenge = has("revenge"); return w;
  } catch { return newWar(); }
}
export const writeWar = (store: Pick<Storage, "setItem"> | null, w: War) => { try { store?.setItem(KEY, JSON.stringify(w)); } catch { /* private window */ } };
