import { photos, type Photo } from "../data/newyear";
import { frames, isClip } from "./clip";
import { shelf } from "./shelf";

/** The photos of the player stay in this browser. They go straight to a friend whom the player picked, over the line between the two devices,
 * and that friend only keeps them until the room is over. Nothing is ever put on a server. */
export type Pic = { pic: "new"; s: string; n: number } | { pic: "want"; s: string; have: number[] } | { pic: "part"; s: string; i: number; k: number; of: number; text: string; d: string; /** It is a clip. */ m?: true } | { pic: "none" };
export const FULL = 12, WORDS = 40; const PART = 14000, PARTS = 40, SIDE = 720;
type In = { s: string; n: number; done: (Photo | null)[]; part: { i: number; k: number; text: string; d: string } | null };
type Out = { s: string; sent: number; n: number };

const whole = (v: unknown, low: number, high: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= low && v <= high;
/** Something about photos that can be used, or null. */
export function readPic(o: Record<string, unknown>): Pic | null {
  if (o.pic === "none") return { pic: "none" }; const { s } = o; if (typeof s !== "string" || !/^[a-z0-9]{4,40}$/.test(s)) return null;
  switch (o.pic) {
    case "new": return whole(o.n, 1, FULL) ? { pic: "new", s, n: o.n } : null;
    case "want": return Array.isArray(o.have) && o.have.length <= FULL && o.have.every((v) => whole(v, 0, FULL - 1)) ? { pic: "want", s, have: o.have as number[] } : null;
    case "part": { const { i, k, of, d } = o, text = typeof o.text === "string" ? [...o.text.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ")].slice(0, WORDS).join("") : ""; return whole(i, 0, FULL - 1) && whole(of, 1, PARTS) && whole(k, 0, of - 1) && typeof d === "string" && d.length <= PART && /^[A-Za-z0-9+/=]+$/.test(d) ? { pic: "part", s, i, k, of, text, d, ...(o.m === true && { m: true as const }) } : null; }
    default: return null;
  }
}
/** Smaller, and without the place where it was taken, which phones write into the file. */
async function shrink(f: File) {
  const b = await createImageBitmap(f), k = Math.min(1, SIDE / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return new Promise<File>((ok, no) => c.toBlob((x) => (x ? ok(new File([x], "", { type: "image/jpeg" })) : no(new Error("no picture"))), "image/jpeg", 0.8));
}
const text64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(",")[1] ?? ""); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const picture = (d: string) => { try { const s = atob(d); return new Blob([Uint8Array.from(s, (c) => c.charCodeAt(0))], { type: "image/jpeg" }); } catch { return null; } };
const PASS = Math.random().toString(36).slice(2, 10).padEnd(8, "0"), pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Who may see the photos, as long as the tab is open, so that loading the page again changes nothing. */
const may = { read(): string[] { try { return JSON.parse(sessionStorage.getItem("show") ?? "[]") as string[]; } catch { return []; } }, write(l: string[]) { try { sessionStorage.setItem("show", JSON.stringify(l)); } catch { /* private window */ } } };

/** What the album needs from the room. A line is null while a friend is not there. */
export type Post = { send: (to: string, p: Pic) => boolean; /** How much still waits to go out. */ waiting: (to: string) => number };
class Album {
  private readonly came = new Map<string, In>(); private readonly out = new Map<string, Out>(); private post: Post | null = null; private round = 0; private last = ""; private soon = 0; private readonly watchers = new Set<() => void>(); private count = 0;
  constructor() { shelf.subscribe(() => { const now = JSON.stringify(this.mine.map((i) => [i.key, i.name])); if (now === this.last) return; this.last = now; this.round++; this.lay(); clearTimeout(this.soon); this.soon = window.setTimeout(() => { for (const id of this.out.keys()) this.offer(id); }, 900); }); }
  subscribe = (f: () => void) => { this.watchers.add(f); return () => { this.watchers.delete(f); }; }; snapshot = () => this.count;
  private tell() { this.count++; for (const f of this.watchers) f(); }
  connect(p: Post) { this.post = p; }
  get mine() { return shelf.list("photo"); }
  private lay() { photos.use([...this.mine.map((i) => ({ url: i.url, text: i.name, moves: i.moves })), ...[...this.came.values()].flatMap((c) => c.done.filter((p) => p !== null))].slice(0, FULL)); this.tell(); }
  async add(files: File[]) {
    const room = FULL - this.mine.length; let bad = files.length > room ? `Only ${FULL} photos and clips fit.` : ""; for (const f of files.slice(0, Math.max(0, room))) { const clip = isClip(f); try { bad = (await shelf.add("photo", [clip ? await frames(f) : await shrink(f)], clip)) || bad; } catch { bad = `${f.name} cannot be opened as a ${clip ? "clip" : "photo"}.`; } }
    return bad;
  }

  // ---- To a friend -------------------------------------------------------------------------------------------------
  shows(id: string) { return this.out.get(id) ?? null; }
  /** Lets one friend see the photos, or no longer. */
  show(id: string, on: boolean) { may.write([...may.read().filter((x) => x !== id), ...(on ? [id] : [])]); if (!on) { if (this.out.delete(id)) this.post?.send(id, { pic: "none" }); } else if (!this.out.has(id)) { this.out.set(id, { s: "", sent: 0, n: 0 }); this.offer(id); } this.tell(); }
  /** Says which photos there are. The friend answers which of them are missing. Also after the line was cut. */
  offer(id: string) { let o = this.out.get(id); if (!o) { if (!may.read().includes(id)) return; o = { s: "", sent: 0, n: 0 }; this.out.set(id, o); } const n = Math.min(FULL, this.mine.length); Object.assign(o, { s: `${PASS}${this.round}`, sent: 0, n }); this.post?.send(id, n ? { pic: "new", s: o.s, n } : { pic: "none" }); this.tell(); }
  private async give(id: string, s: string, have: number[]) {
    const o = this.out.get(id); if (!o || o.s !== s) return; const list = this.mine.slice(0, o.n), here = () => this.out.get(id) === o && o.s === s; o.sent = new Set(have).size; this.tell();
    for (const [i, p] of list.entries()) {
      if (have.includes(i)) continue; const d = await text64(p.file), of = Math.ceil(d.length / PART); if (of > PARTS) continue;
      for (let k = 0; k < of; k++) { while (here() && (this.post?.waiting(id) ?? 0) > 40000) await pause(60); if (!here() || !this.post?.send(id, { pic: "part", s, i, k, of, text: p.name, d: d.slice(k * PART, (k + 1) * PART), ...(p.moves && { m: true as const }) })) return; await pause(60); } // the game goes on in between
      if (here()) { o.sent++; this.tell(); }
    }
  }

  // ---- From a friend -----------------------------------------------------------------------------------------------
  take(from: string, raw: Record<string, unknown>) {
    const m = readPic(raw); if (!m) return; if (m.pic === "want") { void this.give(from, m.s, m.have); return; } if (m.pic === "none") { this.forget(from); return; } let c = this.came.get(from);
    if (m.pic === "new") { if (c?.s !== m.s) { this.forget(from); c = { s: m.s, n: m.n, done: Array.from({ length: m.n }, () => null), part: null }; this.came.set(from, c); } c.part = null; this.post?.send(from, { pic: "want", s: m.s, have: c.done.flatMap((p, i) => (p ? [i] : [])) }); return; }
    if (!c || c.s !== m.s || m.i >= c.n || c.done[m.i]) return; if (m.k === 0) c.part = { i: m.i, k: 0, text: m.text, d: "" }; const p = c.part; if (!p || p.i !== m.i || p.k !== m.k) return; p.d += m.d; p.k++; if (p.k < m.of) return; c.part = null; const b = picture(p.d); if (!b) return; c.done[m.i] = { url: URL.createObjectURL(b), text: p.text, moves: m.m }; this.lay();
  }
  private forget(id: string) { const c = this.came.get(id); if (!c) return; this.came.delete(id); for (const p of c.done) if (p) URL.revokeObjectURL(p.url); this.lay(); }
  gone(id: string) { this.out.delete(id); this.forget(id); this.tell(); }
  /** The room is over: nobody is shown anything, and what friends showed is thrown away. */
  end(forever = false) { if (forever) may.write([]); this.out.clear(); for (const id of [...this.came.keys()]) this.forget(id); this.tell(); }
}
export const album = new Album();
