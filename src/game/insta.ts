import { ANSWERS, CAPTIONS, FANS, ME, NEWS, PASSING, POSTS, REMARKS, type Post, type Said } from "../data/insta";

/** What a photo shows. */
export type Shot = { place: string; /** Words that decide who says what: the kind of place, the ride, night, Bot, alone. */ tags: string[]; and: string[]; time: number; day: number; selfie: boolean };
export type Mine = Shot & { id: string; at: number; text: string; picture: string; likes: number; said: Said[] };
export type Saved = { followers: number; liked: string[]; mine: Mine[]; /** What the player wrote under a post, and what came back. */ talk: Record<string, { at: number; text: string; back: [string, string] }[]>; follows: string[]; seen: number; /** Remarks that were made lately. */ used: string[] };

const GIRLS = ["Tara", "Sneha", "Riya", "Pooja", "Kavya"], MOST = 9, /** Seconds from one comment to the next. */ PACE = 5;
const order = <T,>(l: T[], seed: number) => l.map((v, i) => { let h = Math.imul(i + 1, 2654435761) ^ Math.imul(seed + 7, 1597334677); h = Math.imul(h ^ (h >>> 15), 2246822519); return [(h ^ (h >>> 13)) >>> 0, v] as const; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
/** The words for a photo, from where it was taken and who is in it. */
export function tagsOf(s: { kinds: string[]; and: string[]; ride: "" | "car" | "bike"; hour: number; selfie: boolean }) {
  const t = [...s.kinds]; if (s.ride) t.push(s.ride); if (s.hour >= 20 || s.hour < 5) t.push("night"); if (s.and.includes("Bot")) t.push("Bot"); else if (s.and.some((n) => GIRLS.includes(n))) t.push("girls");
  if (!s.and.length) t.push("alone"); else if (s.and.some((n) => n !== "Bot")) t.push("gang"); if (s.selfie) t.push("selfie"); return t;
}

/** The Insta of the game: what friends post, what the player posts, and what everybody writes under it. */
export class Insta {
  readonly data: Saved;
  constructor(saved: Partial<Saved> | null, private readonly random: () => number = Math.random) { this.data = { followers: 214, liked: [], mine: [], talk: {}, follows: [], seen: 0, used: [], ...saved }; }

  /** New posts every day. Whatever the player did last comes first. */
  feed(day: number, diary: string[]): Post[] { return [...diary.filter((d) => NEWS[d]).slice(-4).reverse().map((d) => NEWS[d]), ...order(POSTS, day).slice(0, 16)]; }
  captions(tags: string[]) { const l = CAPTIONS.filter(([w]) => tags.includes(w)), any = CAPTIONS.filter(([w]) => w === "any"); return [...order(l, Math.floor(this.random() * 1e6)), ...any].slice(0, 3).map(([, t]) => t); }

  post(shot: Shot, text: string, picture: string, hearts: number, now: number): Mine {
    const d = this.data, fits = REMARKS.filter(([w, who]) => (w === "any" || shot.tags.includes(w)) && !(who === "Nora and Simba" && shot.and.length > 3)), fresh = fits.filter(([, , t]) => !d.used.includes(t)), special = this.mix(fresh.filter(([w]) => w !== "any")), any = this.mix(fresh.filter(([w]) => w === "any")), said: Said[] = [];
    for (const [, who, line] of [...special.slice(0, 5), ...any]) if (said.length < 6 && !said.some(([n]) => n === who)) said.push([who, line]);
    // Out of new words: whatever was said longest ago.
    for (const t of d.used) { const r = said.length < 4 && fits.find((f) => f[2] === t && !said.some(([n]) => n === f[1])); if (r) said.push([r[1], r[2]]); }
    const fan = PASSING.find(([w]) => shot.place.includes(w)); if (fan) said.splice(2, 0, [FANS.find((f) => f.id === fan[1])!.page, fan[2]]);
    const new0 = said.map((s) => s[1]); d.used = [...d.used.filter((t) => !new0.includes(t)), ...new0].slice(-40);
    const m: Mine = { ...shot, id: `me:${now}`, at: now, text, picture, said, likes: Math.round(d.followers * (0.3 + this.random() * 0.35) + hearts * (shot.and.includes("Bot") ? 2 : 0.5)) };
    d.mine.unshift(m); d.mine.length = Math.min(MOST, d.mine.length); d.followers += 4 + Math.floor(this.random() * 14) + (shot.and.includes("Bot") ? 9 : 0); return m;
  }
  private mix<T>(l: T[]) { return order(l, Math.floor(this.random() * 1e6)); }
  /** Comments and likes come one after the other. */
  said(m: Mine, now: number) { return m.said.slice(0, Math.max(0, Math.floor((now - m.at) / 1000 / PACE))); }
  likes(m: Mine, now: number) { return Math.round(m.likes * (1 - Math.exp(-(now - m.at) / 20000))); }
  /** Comments the player has not read yet. */
  fresh(now: number) { return this.data.mine.reduce((n, m) => n + m.said.filter((_, i) => { const t = m.at + (i + 1) * PACE * 1000; return t <= now && t > this.data.seen; }).length, 0); }
  read(now: number) { this.data.seen = now; }

  /** Likes a post, or takes it back. True when it is the first like for something of Bot's. */
  like(id: string, who: string, day: number) { const l = this.data.liked, key = `${id}@${day}`, had = l.includes(id); if (had) { l.splice(l.indexOf(id), 1); return false; } l.push(id); if (who !== "Bot" || l.includes(key)) return false; l.push(key); this.data.liked = l.slice(-160); return true; }
  /** Writes something under a post. The one who posted it answers a little later. */
  write(id: string, who: string, text: string, now: number) { const t = text.trim().slice(0, 140); if (!t) return; const l = this.data.talk[id] ??= [], pool = ANSWERS[who] ?? (FANS.some((f) => f.page === who) ? ANSWERS.fan : ANSWERS.any), last = l[l.length - 1]?.back[1], rest = pool.filter((a) => a !== last); l.push({ at: now, text: t, back: [who, rest[Math.floor(this.random() * rest.length)]] }); if (l.length > 6) l.shift(); }
  talk(id: string, now: number): Said[] { return (this.data.talk[id] ?? []).flatMap((c): Said[] => (now - c.at > 2600 ? [[ME, c.text], c.back] : [[ME, c.text]])); }
  follow(id: string) { const f = this.data.follows; if (f.includes(id)) f.splice(f.indexOf(id), 1); else f.push(id); }
}
