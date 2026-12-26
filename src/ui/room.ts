import type { DataConnection, Peer } from "peerjs";
import type { Roam } from "../game/roam";
import { MOST, SHIRTS, Together, type Message } from "../game/together";

/** A room for real friends. The computers talk straight to each other. The one who opened it passes on what the others say. */
export type RoomState = { status: "off" | "opening" | "open" | "error"; code: string; host: boolean; note: string };
const PREFIX = "mumbai-city-twin-", LETTERS = "abcdefghjkmnpqrstuvwxyz23456789", WAIT = 20000, RATE = 40;
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => LETTERS[b % LETTERS.length]).join("");
const asked = () => { const c = new URLSearchParams(location.search).get("room")?.toLowerCase() ?? ""; return /^[a-z0-9]{10}$/.test(c) ? c : ""; };
/** For tests on one computer: ?peer=9000 uses a meeting point on this machine. */
const local = () => { const p = new URLSearchParams(location.search).get("peer"); return p && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? { host: "127.0.0.1", port: Number(p), path: "/", secure: false } : {}; };

class Room {
  state: RoomState = { status: "off", code: "", host: false, note: "" }; /** From a link somebody sent. */ invite = asked(); /** To be joined as soon as the game begins. */ pending = ""; together: Together | null = null;
  private peer: Peer | null = null; private readonly lines = new Map<string, DataConnection>(); private readonly watchers = new Set<() => void>(); private roam: Roam | null = null; private turn = 0;
  subscribe = (f: () => void) => { this.watchers.add(f); return () => { this.watchers.delete(f); }; }; snapshot = () => this.state;
  private set(s: Partial<RoomState>) { this.state = { ...this.state, ...s }; for (const f of this.watchers) f(); }
  get name() { try { return localStorage.getItem("name") ?? ""; } catch { return ""; } }
  call(n: string) { try { localStorage.setItem("name", n.trim()); } catch { /* private window */ } }
  /** Yes to the link of a friend, or no. */
  accept(name: string) { this.call(name); this.pending = this.invite; this.invite = ""; }
  refuse() { this.invite = ""; }
  get link() { return `${location.origin}${location.pathname}?room=${this.state.code}`; }
  attach(r: Roam) { this.roam = r; setTimeout(() => { if (this.roam !== r || !this.pending) return; const code = this.pending; this.pending = ""; void this.start(code); }, 0); }
  /** The game is over, so the player leaves the room too. */
  detach() { this.leave(); this.roam = null; }
  leave() { this.turn++; const p = this.peer; this.peer = null; this.lines.clear(); this.together?.end(); if (this.roam) this.roam.together = null; this.together = null; p?.destroy(); this.set({ status: "off", code: "", host: false, note: "" }); }
  open() { return this.start(""); }

  private async start(join: string) {
    if (!this.roam) return; this.leave(); const turn = this.turn, code = join || newCode(), host = !join, fail = (note: string) => { if (turn !== this.turn) return; this.leave(); this.set({ status: "error", note }); }; this.set({ status: "opening", code, host, note: "" });
    let made: Peer; try { const { Peer } = await import("peerjs"); if (turn !== this.turn) return; made = host ? new Peer(PREFIX + code, { ...local(), debug: 0 }) : new Peer({ ...local(), debug: 0 }); } catch { fail("Could not load. Check your internet."); return; }
    this.peer = made; const timer = setTimeout(() => { if (this.state.status === "opening") fail(host ? "The meeting point does not answer. Try again." : "Nobody answers. Ask your friend to open the room again."); }, WAIT);
    made.on("error", (e) => { if (turn !== this.turn) return; if (this.state.status === "open") return; clearTimeout(timer); fail(e.type === "peer-unavailable" ? "This room is closed. Ask your friend for a new link." : "Could not connect. Try again."); });
    // The meeting point is only needed for people who are still to come.
    made.on("disconnected", () => { if (turn === this.turn && this.state.status === "open" && host) setTimeout(() => { if (turn === this.turn && !made.destroyed && made.disconnected) made.reconnect(); }, 2000); });
    const begin = (id: string) => { clearTimeout(timer); this.together = new Together(this.roam!, { id, name: this.name || "Friend", colour: host ? 0 : 1 + (parseInt(id.replace(/\D/g, "").slice(0, 6) || "0", 10) % (SHIRTS.length - 1)) }, (m, to) => this.send(m, to)); this.roam!.together = this.together; this.set({ status: "open" }); };
    if (host) { made.on("open", (id) => { if (turn === this.turn && !this.together) begin(id); }); made.on("connection", (c) => { if (turn !== this.turn || this.lines.size >= MOST - 1) { c.on("open", () => c.close()); return; } this.listen(c, turn, true); c.on("open", () => { this.lines.set(c.peer, c); this.together?.hello(c.peer); }); }); }
    else made.on("open", (id) => { if (turn !== this.turn || this.together) return; const c = made.connect(PREFIX + code, { reliable: true }); this.listen(c, turn, false); c.on("open", () => { if (turn !== this.turn) return; this.lines.set(c.peer, c); begin(id); }); });
  }
  /** What comes in over one line. The host names the sender, nobody can speak for somebody else. */
  private listen(c: DataConnection, turn: number, host: boolean) {
    let count = 0, second = 0; c.on("data", (d) => {
      if (turn !== this.turn || typeof d !== "string" || d.length > 1200) return; const now = Math.floor(performance.now() / 1000); if (now !== second) { second = now; count = 0; } if (++count > (host ? RATE : RATE * MOST)) return; let e: { from?: unknown; to?: unknown; m?: unknown; gone?: unknown }; try { e = JSON.parse(d) as typeof e; } catch { return; } if (!e || typeof e !== "object") return;
      if (!host) { if (typeof e.gone === "string") this.together?.gone(e.gone); else if (typeof e.from === "string" && e.from.length < 80) this.together?.receive(e.from, e.m); return; }
      if (typeof e.m !== "string") return; const to = typeof e.to === "string" ? e.to : "", me = this.together?.me.id; if (!to || to === me) this.together?.receive(c.peer, e.m); if (to !== me) for (const [id, l] of this.lines) if (id !== c.peer && (!to || to === id)) this.post(l, { from: c.peer, m: e.m });
    });
    const over = () => { if (turn !== this.turn || this.lines.get(c.peer) !== c) return; this.lines.delete(c.peer); if (host) { this.together?.gone(c.peer); for (const l of this.lines.values()) this.post(l, { gone: c.peer }); } else { this.leave(); this.set({ status: "error", note: "The room was closed." }); } }; c.on("close", over); c.on("error", over); c.on("iceStateChanged", (s) => { if (s === "failed" || s === "closed") over(); });
  }
  private post(c: DataConnection, e: object) { if (c.open) void c.send(JSON.stringify(e)); }
  private send(m: Message, to?: string) { const text = JSON.stringify(m), me = this.peer?.id; for (const [id, l] of this.lines) if (!this.state.host || !to || to === id) this.post(l, this.state.host ? { from: me, m: text } : { to, m: text }); }
}
export const room = new Room();
// Whoever closes the page says goodbye, so that nobody stands around as a ghost.
if (typeof window !== "undefined") window.addEventListener("pagehide", () => room.leave());
