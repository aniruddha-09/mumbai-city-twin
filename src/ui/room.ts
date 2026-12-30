import type { DataConnection, Peer } from "peerjs";
import type { Roam } from "../game/roam";
import { album, type Post } from "./album";
import { MOST, SHIRTS, Together, type Message } from "../game/together";

/** A room for real friends. The computers talk straight to each other. The one who opened it passes on what the others say.
 * When the network drops, everybody keeps their place and connects again on their own. */
export type RoomState = { status: "off" | "opening" | "open" | "error"; code: string; host: boolean; note: string; /** Trying to get back to the others. */ lost: boolean; /** There is a room to go back to. */ again: boolean };
const PREFIX = "mumbai-city-twin-", LETTERS = "abcdefghjkmnpqrstuvwxyz23456789", WAIT = 12000, RATE = 40, /** Everybody says every two seconds that they are there. */ BEAT = 2000, SILENT = 10000, /** So often it tries, before and after it was connected once. */ FIRST = 3, TRIES = 25, HOST = "host", OFF: RoomState = { status: "off", code: "", host: false, note: "", lost: false, again: false };
const letters = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % LETTERS.length]).join("");
/** Kept as long as the tab is open, also when the page loads again. */
const tab = { get: (k: string) => { try { return sessionStorage.getItem(k) ?? ""; } catch { return ""; } }, set: (k: string, v: string) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch { /* private window */ } } };
/** Who somebody is stays the same after the line was cut. Others only see this name, and nobody can find the key from it. */
const idOf = async (key: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
const asked = () => { const c = new URLSearchParams(location.search).get("room")?.toLowerCase() ?? ""; return /^[a-z0-9]{10}$/.test(c) ? c : ""; };
/** For tests on one computer: ?peer=9000 uses a meeting point on this machine. */
const local = () => { const p = new URLSearchParams(location.search).get("peer"); return p && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? { host: "127.0.0.1", port: Number(p), path: "/", secure: false } : {}; };

/** A piece of a photo is longer than anything else. */ const LONG = 16000;
type Line = { c: DataConnection; heard: number };
type Envelope = { from?: unknown; to?: unknown; m?: unknown; gone?: unknown; key?: unknown; bye?: unknown; over?: unknown; full?: unknown; host?: unknown; pic?: unknown };
class Room {
  state: RoomState = OFF; /** From a link somebody sent. */ invite = asked(); /** To be joined as soon as the game begins. */ pending = ""; together: Together | null = null;
  private Peer: typeof Peer | null = null; private peer: Peer | null = null; private readonly lines = new Map<string, Line>(); /** What was written to people who are away for a moment. */ private readonly mail = new Map<string, string[]>(); private readonly watchers = new Set<() => void>(); private roam: Roam | null = null;
  private turn = 0; private attempt = 0; private busy = false; private fails = 0; private next = 0; private timer = 0; private ticked = 0; private beat = 0; private key = tab.get("room-key"); private id = ""; private was: { code: string; host: boolean } | null = null; private back = false;
  /** For guests: who the host is. */ private owner = "";
  subscribe = (f: () => void) => { this.watchers.add(f); return () => { this.watchers.delete(f); }; }; snapshot = () => this.state;
  private set(s: Partial<RoomState>) { this.state = { ...this.state, ...s }; for (const f of this.watchers) f(); }
  get name() { try { return localStorage.getItem("name") ?? ""; } catch { return ""; } }
  call(n: string) { try { localStorage.setItem("name", n.trim()); } catch { /* private window */ } }
  /** The person the player is in the game: a woman, or a man. */
  get woman() { try { return localStorage.getItem("person") === "woman"; } catch { return false; } }
  be(woman: boolean) { try { localStorage.setItem("person", woman ? "woman" : "man"); } catch { /* private window */ } if (this.roam) this.roam.woman = woman; if (this.together) { this.together.me.woman = woman; this.together.hello(); } this.set({}); }
  /** Yes to the link of a friend, or no. */
  accept(name: string) { this.call(name); this.pending = this.invite; this.invite = ""; }
  refuse() { this.invite = ""; tab.set("room", ""); }
  get link() { return `${location.origin}${location.pathname}?room=${this.state.code}`; }
  attach(r: Roam) {
    this.roam = r; r.woman = this.woman; setTimeout(() => {
      if (this.roam !== r) return; if (this.pending) { const code = this.pending; this.pending = ""; void this.start(code, false); return; }
      const [code, kind] = tab.get("room").split(":"); if (/^[a-z0-9]{10}$/.test(code)) void this.start(code, kind === "host", true); // the page was loaded again
    }, 0);
  }
  /** The game is over, so the player leaves the room too. */
  detach() { if (this.state.status !== "off") this.leave(); this.roam = null; }
  leave() { this.goodbye(); this.stop(); album.end(true); tab.set("room", ""); this.set(OFF); }
  open() { return this.start(letters(10), true); }
  /** Back to the room that was lost. */
  retry() { if (this.was) void this.start(this.was.code, this.was.host, true); }
  /** So that nobody stands around as a ghost. The host may only be loading the page again, so the others wait for them. */
  goodbye(closing = false) { if (this.state.host && closing) return; for (const l of this.lines.values()) this.post(l.c, this.state.host ? { over: true } : { bye: true }); }
  private stop() { this.turn++; this.attempt++; clearInterval(this.timer); const p = this.peer; this.peer = null; this.busy = false; this.fails = 0; this.next = 0; this.lines.clear(); this.mail.clear(); this.owner = ""; album.end(); this.together?.end(); if (this.roam) { this.roam.together = null; this.roam.guest = false; } this.together = null; if (p) setTimeout(() => p.destroy(), 300); } // time for the last word to get out
  private giveUp(note: string, again: boolean) { this.stop(); if (!again) tab.set("room", ""); this.set({ ...OFF, status: "error", note, again }); }

  private async start(code: string, host: boolean, back = false) {
    if (!this.roam) return; if (this.state.status === "opening" || this.state.status === "open") this.leave(); else this.stop(); const turn = this.turn; this.was = { code, host }; this.back = back; this.set({ ...OFF, status: "opening", code, host });
    if (!this.key) { this.key = letters(32); tab.set("room-key", this.key); }
    try { const [lib, id] = await Promise.all([import("peerjs"), idOf(this.key)]); if (turn !== this.turn) return; this.Peer = lib.Peer; this.id = id; } catch { if (turn === this.turn) this.giveUp("Could not load. Check your internet.", true); return; }
    this.ticked = performance.now(); this.timer = window.setInterval(() => this.watch(turn), 1000); this.connect(turn);
  }
  /** One try to open the room, or to get into it. The first time, and after every cut. */
  private connect(turn: number) {
    if (turn !== this.turn || this.busy) return; this.busy = true; const n = ++this.attempt, { host, code } = this.state, stale = () => turn !== this.turn || n !== this.attempt; this.peer?.destroy(); let up = false;
    const made = host ? new this.Peer!(PREFIX + code, { ...local(), debug: 0 }) : new this.Peer!({ ...local(), debug: 0 }); this.peer = made;
    const failed = (note: string) => {
      if (stale()) return; clearTimeout(clock); this.attempt++; this.busy = false; this.peer = null; made.destroy(); if (navigator.onLine !== false) this.fails++;
      if (this.fails >= (this.together || this.back ? TRIES : FIRST)) { this.giveUp(note, true); return; } this.next = performance.now() + Math.min(5000, 700 + this.fails * 700);
    }, clock = setTimeout(() => failed(host ? "The meeting point does not answer. Try again." : "Nobody answers. Ask your friend to open the room again."), WAIT);
    const ready = () => {
      clearTimeout(clock); up = true; this.busy = false; this.fails = 0; tab.set("room", `${code}:${host ? "host" : "guest"}`); if (!host) this.post(this.lines.get(HOST)!.c, { key: this.key });
      if (this.together) this.together.hello(); else { this.together = new Together(this.roam!, { id: this.id, name: this.name || "Friend", colour: host ? 0 : 1 + (parseInt(this.id.slice(0, 6), 16) % (SHIRTS.length - 1)), woman: this.woman }, (m, to) => this.send(m, to)); this.roam!.together = this.together; this.roam!.guest = !host; }
      this.set({ status: "open", lost: false }); if (!host) { for (const m of this.mail.get(HOST) ?? []) this.post(this.lines.get(HOST)!.c, { m }); this.mail.clear(); }
    };
    made.on("error", (e) => { if (!up) failed(e.type === "peer-unavailable" ? "This room is closed. Ask your friend for a new link." : "Could not connect. Try again."); });
    made.on("close", () => { if (stale() || !up || !host) return; this.peer = null; }); // the watch makes a new one
    if (host) { made.on("open", () => { if (!stale() && !up) ready(); }); made.on("connection", (c) => { if (turn === this.turn) this.listen(c, turn, true); else c.on("open", () => c.close()); }); }
    else made.on("open", () => { if (stale() || up) return; const c = made.connect(PREFIX + code, { reliable: true }); c.on("open", () => { if (stale()) { c.close(); return; } this.lines.set(HOST, { c, heard: performance.now() }); ready(); }); this.listen(c, turn, false); });
  }
  /** Once a second: who is still there, and is there anybody to get back to? */
  private watch(turn: number) {
    if (turn !== this.turn) return; const now = performance.now(), slept = now - this.ticked > 5000; this.ticked = now; if (slept) for (const l of this.lines.values()) l.heard = Math.max(l.heard, now - SILENT + 4000); // a phone in a pocket hears nothing
    if (this.together && now - this.beat >= BEAT - 100) { this.beat = now; this.together.hello(); }
    for (const [id, l] of this.lines) if (now - l.heard > SILENT) this.drop(id, l.c);
    if (this.busy || now < this.next) return; const p = this.peer;
    if (!this.state.host) { if (!this.lines.size) this.connect(turn); } else if (!p) this.connect(turn); else if (p.disconnected && !p.destroyed) { this.next = now + 3000; p.reconnect(); } // the meeting point, for those who come later or come back
  }
  /** The internet is back, or somebody looks at the game again. */
  wake(net: boolean) { this.next = 0; const p = this.peer; if (net && this.state.host && this.state.status === "open" && p && !p.destroyed && !p.disconnected) p.disconnect(); }
  private drop(id: string, c: DataConnection) {
    if (this.lines.get(id)?.c !== c) return; this.lines.delete(id); this.mail.set(id, []); if (this.mail.size > 20) this.mail.delete(this.mail.keys().next().value!); c.close();
    if (!this.state.host) { this.next = 0; this.set({ lost: true }); } else if (!this.lines.size) this.wake(true);
  }
  /** What comes in over one line. The host names the sender, nobody can speak for somebody else. */
  private listen(c: DataConnection, turn: number, host: boolean) {
    let id = host ? "" : HOST, asking = false, count = 0, second = 0; const early: Envelope[] = [];
    const enter = (who: string) => {
      if (turn !== this.turn || !c.open) return; const old = this.lines.get(who); if (who === this.id || (!old && this.lines.size >= MOST - 1)) { this.post(c, { full: true }); setTimeout(() => c.close(), 300); return; }
      id = who; this.lines.set(who, { c, heard: performance.now() }); old?.c.close(); this.post(c, { host: this.id }); this.together?.hello(who); album.offer(who); const mail = this.mail.get(who) ?? []; this.mail.delete(who); if (mail.length) setTimeout(() => { for (const m of mail) this.post(c, JSON.parse(m) as object); }, BEAT + 500); // when they know everybody again
      for (const e of early.splice(0)) take(e);
    };
    const take = (e: Envelope) => {
      const line = this.lines.get(id); if (line?.c !== c) return; line.heard = performance.now();
      if (e.pic !== undefined) { const from = host ? id : this.owner; if (from) album.take(from, e as Record<string, unknown>); return; }
      if (!host && typeof e.host === "string" && /^[a-f0-9]{24}$/.test(e.host)) { this.owner = e.host; album.offer(e.host); return; }
      if (!host) { if (e.over === true) this.giveUp("Your friend closed the room.", false); else if (e.full === true) this.giveUp("The room is full.", true); else if (typeof e.gone === "string") this.together?.gone(e.gone); else if (typeof e.from === "string" && e.from.length < 80) this.together?.receive(e.from, e.m); return; }
      if (e.bye === true) { this.lines.delete(id); album.gone(id); this.together?.gone(id); for (const l of this.lines.values()) this.post(l.c, { gone: id }); c.close(); return; }
      if (typeof e.m !== "string") return; const to = typeof e.to === "string" ? e.to : "", me = this.id; if (!to || to === me) this.together?.receive(id, e.m); if (to !== me) this.pass(id, e.m, to);
    };
    c.on("data", (d) => {
      if (turn !== this.turn || typeof d !== "string" || d.length > (id && d.startsWith('{"pic"') ? LONG : 1400)) return; const now = Math.floor(performance.now() / 1000); if (now !== second) { second = now; count = 0; } if (++count > (host ? RATE : RATE * MOST)) return; let e: Envelope; try { e = JSON.parse(d) as Envelope; } catch { return; } if (!e || typeof e !== "object") return;
      if (id) { take(e); return; } if (early.length < 60 && e.key === undefined) early.push(e); if (asking) return; asking = true; if (typeof e.key === "string" && /^[a-z0-9]{32}$/.test(e.key)) void idOf(e.key).then(enter); else enter(c.peer);
    });
    if (host) setTimeout(() => { if (!id) c.close(); }, WAIT); const over = () => { if (turn === this.turn && id) this.drop(id, c); }; c.on("close", over); c.on("error", over); c.on("iceStateChanged", (s) => { if (s === "failed" || s === "closed") over(); });
  }
  /** From the host to everybody else, or to one. Those who are away get what was written once they are back. */
  private pass(from: string, m: string, to = "") { for (const [id, l] of this.lines) if (id !== from && (!to || to === id)) this.post(l.c, { from, m }); if (m.startsWith('{"t":"say"')) for (const [id, list] of this.mail) if (id !== from && list.push(JSON.stringify({ from, m })) > 20) list.shift(); }
  // ---- Photos go over the line between two devices, never through a third --------------------------------------------
  private direct(id: string) { return this.lines.get(this.state.host ? id : id === this.owner ? HOST : "")?.c ?? null; }
  /** Whether there is a line of its own to this friend. */
  canShow(id: string) { return !!this.direct(id); }
  readonly photos: Post = { send: (to, p) => { const c = this.direct(to); if (!c?.open) return false; this.post(c, p); return true; }, waiting: (to) => this.direct(to)?.dataChannel?.bufferedAmount ?? 0 };
  private post(c: DataConnection, e: object) { if (c.open) void c.send(JSON.stringify(e)); }
  private send(m: Message, to?: string) { const text = JSON.stringify(m); if (this.state.host) { this.pass(this.id, text, to); return; } const l = this.lines.get(HOST); if (l) this.post(l.c, { to, m: text }); else if (m.t === "say") { const list = this.mail.get(HOST) ?? []; list.push(text); this.mail.set(HOST, list.slice(-20)); } }
}
export const room = new Room(); album.connect(room.photos);
if (typeof window !== "undefined") { window.addEventListener("pagehide", () => room.goodbye(true)); window.addEventListener("online", () => room.wake(true)); window.addEventListener("pageshow", () => room.wake(false)); document.addEventListener("visibilitychange", () => { if (!document.hidden) room.wake(false); }); }
