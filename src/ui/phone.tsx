import { useEffect, useState, useSyncExternalStore } from "react";
import { BOT, clothes, COLLEGE, DIARY, GANG, PRESENTS } from "../data/goregaon";
import { REAL_SONGS, songId, type Song } from "../data/songs";
import { ROOM } from "../game/company";
import { metres } from "../game/journey";
import type { Roam } from "../game/roam";
import type { Track } from "./juke";
import { Cross } from "./person-card";
import { shelf, type Item } from "./shelf";

const TABS = ["Places", "Friends", "Diary", "Songs", "Memes"] as const;
type Tab = (typeof TABS)[number];
const GROUPS = ["Mine", "Goregaon", "Dates", "Shops", "Around Mumbai"];
const useShelf = (kind: Item["kind"]) => { const all = useSyncExternalStore(shelf.subscribe, shelf.snapshot); useEffect(() => { void shelf.load(); }, []); return all.filter((i) => i.kind === kind); };
const links = { read: (): Song[] => { try { return JSON.parse(localStorage.getItem("songs") ?? "[]") as Song[]; } catch { return []; } }, write: (l: Song[]) => { try { localStorage.setItem("songs", JSON.stringify(l)); } catch { /* private window */ } } };
/** Everything that can be played, in one row. */
export const allSongs = (): Track[] => [...shelf.list("song").map((i) => ({ name: i.name, from: "Your file", url: i.url })), ...links.read(), ...REAL_SONGS];

/** The phone of the player: where to go, who comes along, and what is still to do. */
export function Phone({ roam, track, onPlay, onClose }: { roam: Roam; track: Track | null; onPlay: (t: Track | null) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("Places"), [, again] = useState(0), act = (f: () => void) => { f(); again((n) => n + 1); }, m = roam.memory;
  useEffect(() => { const id = setInterval(() => again((n) => n + 1), 500), key = (e: KeyboardEvent) => { if (e.code === "Escape" || (e.code === "KeyP" && !(e.target as HTMLElement).matches("input"))) { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", key, true); return () => { clearInterval(id); window.removeEventListener("keydown", key, true); }; }, [onClose]);
  return (
    <div className="over"><section className="card phone" role="dialog" aria-label="Phone">
      <header><h2>Day {m.day}</h2><p>{m.hearts} of 100 hearts with Bot</p><button type="button" className="x" aria-label="Close the phone" onClick={onClose}><Cross /></button></header>
      <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="page" role="tabpanel" aria-label={tab}>
        {tab === "Places" && <>{!m.errand && roam.aim && <button type="button" className="row" onClick={() => { roam.goTo(""); onClose(); }}><b>Mummy's jalebi</b><small>Go on with what Mummy asked for</small></button>}{GROUPS.map((g) => <section key={g}><h3>{g}</h3><ul>{roam.places.filter((p) => p.group === g).sort((a, b) => Math.hypot(a.x - roam.x, a.z - roam.z) - Math.hypot(b.x - roam.x, b.z - roam.z)).map((p) => <li key={p.id}><button type="button" className="row" aria-current={roam.aim?.id === p.id} onClick={() => { roam.goTo(p.id); onClose(); }}><b>{p.name}</b><i>{metres(Math.hypot(p.x - roam.x, p.z - roam.z))}</i><small>{p.note}</small></button></li>)}</ul></section>)}</>}
        {tab === "Friends" && <><p className="fine">{ROOM} people can come along. They walk with you, sit behind you, or follow by auto.</p>{([["Your love", [BOT.name]], ["Goregaon", GANG], ["College", COLLEGE]] as const).map(([g, l]) => <section key={g}><h3>{g}</h3><ul>{l.map((n) => { const on = roam.company.with(n), soon = roam.company.waiting(n); return <li key={n} className="friend"><span style={{ background: clothes(n).shirt }}>{n[0]}</span><b>{n}</b><button type="button" disabled={soon || !roam.canCall} aria-pressed={on} onClick={() => act(() => roam.call(n))}>{on ? "Send home" : soon ? "On the way" : "Call"}</button></li>; })}</ul></section>)}</>}
        {tab === "Diary" && <><progress value={m.hearts} max={100} aria-label="Hearts with Bot" /><section><h3>Your bag</h3>{m.bag.length ? <ul>{m.bag.map((b, i) => <li key={i} className="friend"><b>{b}</b><button type="button" disabled={!roam.nearBot || roam.mode !== "walk"} onClick={() => { if (roam.give(b)) onClose(); }}>{roam.nearBot ? `Give to Bot, +${PRESENTS[b] ?? 5}` : "Bot is not here"}</button></li>)}</ul> : <p className="fine">Empty. Phool Aur Bot has flowers and Dil Se Gifts has presents.</p>}</section><section><h3>{m.diary.length} of {DIARY.length} done</h3><ul>{DIARY.map(([id, text]) => <li key={id} className={`todo ${m.diary.includes(id) ? "done" : ""}`}>{text}</li>)}</ul></section><button type="button" className="follow light" onClick={() => { roam.endDay(); onClose(); }}>End the day</button></>}
        {tab === "Songs" && <Songs track={track} onPlay={onPlay} />}
        {tab === "Memes" && <Memes />}
      </div>
    </section></div>
  );
}

function Pick({ kind, text }: { kind: Item["kind"]; text: string }) { const [note, setNote] = useState(""); return <><label className="follow pick">{text}<input type="file" multiple accept={kind === "song" ? "audio/*" : "image/*,video/*"} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void shelf.add(kind, f).then(setNote); }} /></label>{note && <p className="fine" role="alert">{note}</p>}</>; }

function Songs({ track, onPlay }: { track: Track | null; onPlay: (t: Track | null) => void }) {
  const own = useShelf("song"), [mine, setMine] = useState(links.read), [link, setLink] = useState(""), [note, setNote] = useState("");
  const add = () => { const id = songId(link); if (!id) { setNote("Paste a link to a video on YouTube."); return; } const l = [{ id, name: `My song ${mine.length + 1}`, from: "Your link" }, ...mine.filter((s) => s.id !== id)]; links.write(l); setMine(l); setLink(""); setNote(""); onPlay(l[0]); };
  const row = (t: Track, extra?: () => void) => { const on = track?.name === t.name && track.id === t.id; return <li key={t.id ?? t.url} className="friend"><b>{t.name}<small>{t.from}</small></b><button type="button" aria-pressed={on} onClick={() => onPlay(on ? null : t)}>{on ? "Stop" : "Play"}</button>{extra && <button type="button" className="x" aria-label={`Remove ${t.name}`} onClick={extra}><Cross /></button>}</li>; };
  return <><p className="fine">These are the official videos on YouTube, so you need the internet. A song that YouTube does not allow here is skipped.</p><ul>{own.map((i) => row({ name: i.name, from: "Your file", url: i.url }, () => void shelf.remove(i.key)))}{mine.map((s) => row(s, () => { const l = mine.filter((x) => x.id !== s.id); links.write(l); setMine(l); }))}{REAL_SONGS.map((s) => row(s))}</ul>
    <form className="link" onSubmit={(e) => { e.preventDefault(); add(); }}><input type="url" value={link} placeholder="Link to a song on YouTube" aria-label="Link to a song on YouTube" onChange={(e) => setLink(e.target.value)} /><button type="submit">Add</button></form>{note && <p className="fine" role="alert">{note}</p>}<Pick kind="song" text="Add songs from this device" /></>;
}

function Memes() {
  const own = useShelf("meme");
  return <><p className="fine">Save reels and pictures you like on your device, then add them here. They pop up while you play, and pictures hang over the roads from the next game on. They stay on this device.</p><Pick kind="meme" text="Add pictures or clips" />{own.length > 0 && <ul className="own">{own.map((i) => <li key={i.key}>{i.type.startsWith("video") ? <video src={i.url} muted playsInline preload="metadata" /> : <img src={i.url} alt={i.name} />}<button type="button" className="x" aria-label={`Remove ${i.name}`} onClick={() => void shelf.remove(i.key)}><Cross /></button></li>)}</ul>}</>;
}

/** What a kitchen or a shop has. */
export function MenuCard({ roam }: { roam: Roam }) {
  const m = roam.menu!, n = m.buy ? 1 : 1 + roam.company.party.length, [bought, setBought] = useState("");
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "Escape") { e.preventDefault(); roam.close(); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [roam]);
  return <div className="over"><section className="card phone food" role="dialog" aria-label={m.title}><header><h2>{m.title}</h2><p>{m.buy ? `You have ₹${roam.money}` : n > 1 ? `For ${n} people. You have ₹${roam.money}` : `You have ₹${roam.money}`}</p><button type="button" className="x" aria-label="Close" onClick={() => roam.close()}><Cross /></button></header><div className="page">{bought && <p className="fine" role="status">{bought} is in your bag.</p>}{m.kitchens.map((k) => <section key={k.kitchen}><h3>{k.kitchen}</h3><ul>{k.dishes.map((d) => <li key={d.name}><button type="button" className="row" disabled={roam.money < d.price * n} onClick={() => { if (roam.order(d.name) && m.buy) setBought(d.name); }}><b>{d.name}</b><i>₹{d.price}</i></button></li>)}</ul></section>)}</div></section></div>;
}
