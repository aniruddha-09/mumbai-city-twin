import type { Memory } from "../game/roam";

/** One's own life, kept in this browser from one day to the next. */
const KEY = "life";
export const life = { read(): Partial<Memory> | null { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Memory> | null; } catch { return null; } }, write(m: Memory) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private window */ } } };
