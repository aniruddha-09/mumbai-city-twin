import { crore, CRORE } from "../data/crore";
import { undercover, UNDERCOVER } from "../data/undercover";
import type { Tale } from "../data/my-life";
import type { Line, Pick } from "./lines";
import { randomFrom } from "../sim/city";

/** A story in chapters. What is said in one chapter decides who is there, and what they know, in the next. */
export type DramaId = "undercover" | "crore";
export type Chapter = { id: string; day: number; part: string; name: string; /** What to do, in plain English. */ note: string; /** Messages on the phone before it starts. */ inbox: Line[]; tale: Tale };
export type Ending = { title: string; say: Line; text: string };
export type Book = { name: string; intro: string; days: number; bars: [string, string]; /** What the two bars mean. */ why: [string, string]; /** The ending when a bar is empty. */ empty: [string, string]; start: [number, number]; endings: Record<string, Ending>; /** What is lost by failing a chapter. */ slip: [number, number]; money: number };
export type Drama = { id: DramaId; seed: number; at: number; bars: [number, number]; marks: string[]; money: number; /** What just changed. */ news: string; tries: number; end: string };
export type DramaResult = { won: boolean; onTime: boolean; clean: boolean; money: number; choices: Pick[]; failed?: string };

export const BOOKS: Record<DramaId, Book> = { undercover: UNDERCOVER, crore: CRORE };
export const newDrama = (id: DramaId, seed: number): Drama => ({ id, seed, at: 0, bars: [...BOOKS[id].start], marks: [], money: BOOKS[id].money, news: "", tries: 0, end: "" });
/** Something that is different in every new story. */
export const coin = (seed: number, n: number) => randomFrom(seed * 31 + n * 977)() < 0.5;
export const chapters = (s: Drama): Chapter[] => (s.id === "undercover" ? undercover(s) : crore(s));
export const chapter = (s: Drama): Chapter | null => (s.end ? null : chapters(s)[s.at] ?? null);

const keep = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
/** What a chapter changes. A chapter that went wrong is played again, but it costs something. */
export function settle(s: Drama, r: DramaResult): Drama {
  const book = BOOKS[s.id], bars: [number, number] = [...s.bars];
  if (!r.won) { bars[0] = keep(bars[0] - book.slip[0]); bars[1] = keep(bars[1] - book.slip[1]); return over({ ...s, bars, tries: s.tries + 1, news: `${r.failed || "That went wrong."} Try again.` }); }
  for (const c of r.choices) if (c.m) { bars[0] += c.m[0]; bars[1] += c.m[1]; }
  if (!r.onTime) bars[1] -= 5; if (r.clean) bars[1] += 2; bars[0] = keep(bars[0]); bars[1] = keep(bars[1]);
  const marks = [...s.marks, ...r.choices.flatMap((c) => (c.mark ? [c.mark] : []))], said = marks.find((m) => m.startsWith("end:")), next: Drama = { ...s, bars, marks, money: Math.round(r.money), at: s.at + 1, tries: 0, news: r.onTime ? "" : "You were late, and somebody noticed." };
  if (said && next.at >= chapters(next).length) return { ...next, end: said.slice(4) };
  if (marks.includes("stop")) return { ...next, end: book.empty[0] };
  return over(next);
}
function over(s: Drama): Drama { const { empty } = BOOKS[s.id]; return s.bars[0] <= 0 ? { ...s, end: empty[0] } : s.bars[1] <= 0 ? { ...s, end: empty[1] } : s; }

type Store = globalThis.Pick<Storage, "getItem" | "setItem"> | null;
export function readDrama(store: Store, id: DramaId): Drama | null {
  try { const s = JSON.parse(store?.getItem(`story:${id}`) ?? "null") as Drama | null; return s && s.id === id && Array.isArray(s.bars) && Array.isArray(s.marks) && (s.end ? s.end in BOOKS[id].endings : s.at < chapters(s).length) ? s : null; } catch { return null; }
}
export const readSeen = (store: Store, id: DramaId): string[] => { try { const a = JSON.parse(store?.getItem(`story:${id}:endings`) ?? "[]") as string[]; return Array.isArray(a) ? a.filter((e) => e in BOOKS[id].endings) : []; } catch { return []; } };
export function writeDrama(store: Store, s: Drama) { try { store?.setItem(`story:${s.id}`, JSON.stringify(s)); if (s.end) store?.setItem(`story:${s.id}:endings`, JSON.stringify([...new Set([...readSeen(store, s.id), s.end])])); } catch { /* private window */ } }
