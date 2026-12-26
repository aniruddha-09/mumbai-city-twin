import { Insta, type Saved, type Shot } from "../game/insta";

/** The player's own page is kept in this browser, pictures and all. */
const KEY = "insta";
const read = (): Partial<Saved> | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null; } catch { return null; } };
export const insta = new Insta(read());
export const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(insta.data)); } catch { /* private window, or full */ } };
/** A photo that was taken and not posted yet. */
export type Draft = { shot: Shot; picture: string };
