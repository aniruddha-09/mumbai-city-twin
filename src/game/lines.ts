/** Something that is said, in Hindi or Marathi as friends type it, in English, and in Devanagari for the voice. */
export type Line = { who: string; say: string; en: string; hi: string };
/** One of two answers. m changes the two bars of the story, mark is remembered for later chapters. */
export type Pick = { say: string; en: string; hi: string; then?: Beat[]; m?: [number, number]; money?: number; mark?: string; /** For questions: only one of the two is right. */ right?: boolean };
export type Beat = Line | { ask: Line; picks: [Pick, Pick] };
export const YOU = "You";
export const line = (who: string, say: string, en: string, hi: string): Line => ({ who, say, en, hi });
/** The name of the sound file of a line. The same words by the same person have the same file. */
export function voiceOf(l: { who: string; hi: string }): string { let h = 2166136261; for (const c of `${l.who}|${l.hi}`) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
/** How long a line stays on the screen, in seconds. */
export const readTime = (l: Line) => Math.max(2.6, 1.4 + l.say.length * 0.07);
