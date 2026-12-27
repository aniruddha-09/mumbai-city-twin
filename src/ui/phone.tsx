import { useEffect, useState, useSyncExternalStore } from "react";
import { BOT, clothes, COLLEGE, DIARY, GANG, GUESTS, PRESENTS, STAFF } from "../data/goregaon";
import { ROOM } from "../game/company";
import { metres } from "../game/journey";
import type { Roam } from "../game/roam";
import { RealFriends } from "./friends";
import { EveCard } from "./newyear";
import { Cross } from "./cross";
import { InstaPage } from "./insta";
import type { Draft } from "./insta-store";
import { shelf, type Item } from "./shelf";
import { sound } from "./sound";

const TABS = ["Places", "Friends", "Insta", "Diary", "Songs", "Memes"] as const;
export type Tab = (typeof TABS)[number];
const GROUPS = ["Mine", "Goregaon", "Dates", "Shops", "Around Mumbai"];
const useShelf = (kind: Item["kind"]) => { const all = useSyncExternalStore(shelf.subscribe, shelf.snapshot); useEffect(() => { void shelf.load(); }, []); return all.filter((i) => i.kind === kind); };
/** Everybody who can be called. */
const PEOPLE: [string, string[]][] = [["Your love", [BOT.name]], ["Home", ["Mummy", "Guard Sawant", "Guard More"]], ["Goregaon", GANG], ["College", COLLEGE], ["The club", [...GUESTS, ...STAFF].map((p) => p.name)]];

/** The phone of the player: where to go, who comes along, and what is still to do. */
export function Phone({ roam, first, news, draft, onPhoto, onDone, onClose }: { roam: Roam; /** Where it opens. */ first: Tab; /** Comments nobody has read. */ news: number; draft: Draft | null; onPhoto: (selfie: boolean) => void; onDone: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(first), [, again] = useState(0), act = (f: () => void) => { f(); again((n) => n + 1); }, m = roam.memory;
  useEffect(() => { const id = setInterval(() => again((n) => n + 1), 500), key = (e: KeyboardEvent) => { if (e.code === "Escape" || (e.code === "KeyP" && !(e.target as HTMLElement).matches("input"))) { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", key, true); return () => { clearInterval(id); window.removeEventListener("keydown", key, true); }; }, [onClose]);
  return (
    <div className="over"><section className="card phone" role="dialog" aria-label="Phone">
      <header><h2>Day {m.day}</h2><p>{m.hearts} of 100 hearts with Bot</p><button type="button" className="x" aria-label="Close the phone" onClick={onClose}><Cross /></button></header>
      <div className="tabs" role="tablist">{TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}{t === "Insta" && tab !== t && news > 0 && <i>{news}</i>}</button>)}</div>
      <div className="page" role="tabpanel" aria-label={tab}>
        {tab === "Places" && <><EveCard roam={roam} onClose={onClose} />{roam.aim && <button type="button" className="row" onClick={() => { roam.goTo(""); onClose(); }}><b>No plan</b><small>Stop showing the way to {roam.aim.name}</small></button>}{GROUPS.map((g) => <section key={g}><h3>{g}</h3><ul>{roam.places.filter((p) => p.group === g).sort((a, b) => Math.hypot(a.x - roam.x, a.z - roam.z) - Math.hypot(b.x - roam.x, b.z - roam.z)).map((p) => <li key={p.id}><button type="button" className="row" aria-current={roam.aim?.id === p.id} onClick={() => { roam.goTo(p.id); onClose(); }}><b>{p.name}</b><i>{metres(Math.hypot(p.x - roam.x, p.z - roam.z))}</i><small>{p.note}</small></button></li>)}</ul></section>)}</>}
        {tab === "Friends" && <><RealFriends roam={roam} onClose={onClose} /><EveCard roam={roam} onClose={onClose} /><p className="fine">{ROOM} people can come along. Call them, or stand next to them and say "Come with me".</p>{PEOPLE.map(([g, l]) => <section key={g}><h3>{g}</h3><ul>{l.map((n) => { const on = roam.company.with(n), soon = roam.company.waiting(n); return <li key={n} className="friend"><span style={{ background: clothes(n).shirt }}>{n[0]}</span><b>{n}</b><button type="button" disabled={soon || !roam.canCall} aria-pressed={on} onClick={() => act(() => roam.call(n))}>{on ? "Send home" : soon ? "On the way" : "Call"}</button></li>; })}</ul></section>)}</>}
        {tab === "Insta" && <InstaPage roam={roam} draft={draft} onPhoto={onPhoto} onDone={onDone} />}
        {tab === "Diary" && <><Big roam={roam} onClose={onClose} /><progress value={m.hearts} max={100} aria-label="Hearts with Bot" /><section><h3>Your bag</h3>{m.bag.length ? <ul>{m.bag.map((b, i) => <li key={i} className="friend"><b>{b}</b><button type="button" disabled={!roam.nearBot || roam.mode !== "walk"} onClick={() => { if (roam.give(b)) onClose(); }}>{roam.nearBot ? `Give to Bot, +${PRESENTS[b] ?? 5}` : "Bot is not here"}</button></li>)}</ul> : <p className="fine">Empty. Phool Aur Bot has flowers and Dil Se Gifts has presents.</p>}</section><section><h3>{m.diary.length} of {DIARY.length} done</h3><ul>{DIARY.map(([id, text]) => <li key={id} className={`todo ${m.diary.includes(id) ? "done" : ""}`}>{text}</li>)}</ul></section><button type="button" className="follow light" onClick={() => { roam.endDay(); onClose(); }}>End the day</button></>}
        {tab === "Songs" && <Songs />}
        {tab === "Memes" && <Memes />}
      </div>
    </section></div>
  );
}

function Pick({ kind, text }: { kind: Item["kind"]; text: string }) { const [note, setNote] = useState(""); return <><label className="follow pick">{text}<input type="file" multiple accept={kind === "song" ? "audio/*" : "image/*,video/*"} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void shelf.add(kind, f).then(setNote); }} /></label>{note && <p className="fine" role="alert">{note}</p>}</>; }

/** The ring, the question and the wedding. */
function Big({ roam, onClose }: { roam: Roam; onClose: () => void }) {
  const p = roam.vows.plan; return <section className="plan"><h3>{p.title}</h3><p>{p.note}</p>{p.steps.length > 0 && <ul>{p.steps.map((s) => <li key={s.text} className={`todo ${s.done ? "done" : ""}`}>{s.text}</li>)}</ul>}{p.button && <button type="button" className="follow" onClick={() => { roam.vows.start(); onClose(); }}>{p.button}</button>}</section>;
}
function Songs() {
  const own = useShelf("song"), [, again] = useState(0), pick = (name: string) => { sound.wake(); sound.choose(name); again((n) => n + 1); };
  useEffect(() => { sound.keep(own); again((n) => n + 1); }, [own.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <><p className="fine">Songs play while you drive. Add your own Bollywood songs, and they play too. They stay on this device.</p><ul>{sound.songs.map((t) => { const on = sound.songName === t.name, file = own.find((i) => i.url === t.url); return <li key={t.url} className="friend"><b>{t.name}<small>{t.from}</small></b><button type="button" aria-pressed={on} onClick={() => pick(on ? "" : t.name)}>{on ? "On" : "Choose"}</button>{file && <button type="button" className="x" aria-label={`Remove ${t.name}`} onClick={() => void shelf.remove(file.key)}><Cross /></button>}</li>; })}</ul><Pick kind="song" text="Add songs from this device" /></>;
}

function Memes() {
  const own = useShelf("meme");
  return <><p className="fine">Save reels and pictures you like on your device, then add them here. They pop up now and then while you play, and pictures hang over the roads from the next game on. They stay on this device.</p><Pick kind="meme" text="Add pictures or clips" />{own.length > 0 && <ul className="own">{own.map((i) => <li key={i.key}>{i.type.startsWith("video") ? <video src={i.url} muted playsInline preload="metadata" /> : <img src={i.url} alt={i.name} />}<button type="button" className="x" aria-label={`Remove ${i.name}`} onClick={() => void shelf.remove(i.key)}><Cross /></button></li>)}</ul>}</>;
}

/** What a kitchen or a shop has. */
export function MenuCard({ roam }: { roam: Roam }) {
  const m = roam.menu!, n = m.buy ? 1 : 1 + roam.company.party.length, [bought, setBought] = useState("");
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "Escape") { e.preventDefault(); roam.close(); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [roam]);
  return <div className="over"><section className="card phone food" role="dialog" aria-label={m.title}><header><h2>{m.title}</h2><p>{m.buy ? `You have ₹${roam.money}` : n > 1 ? `For ${n} people. You have ₹${roam.money}` : `You have ₹${roam.money}`}</p><button type="button" className="x" aria-label="Close" onClick={() => roam.close()}><Cross /></button></header><div className="page">{bought && <p className="fine" role="status">{bought} is in your bag.</p>}{m.kitchens.map((k) => <section key={k.kitchen}><h3>{k.kitchen}</h3><ul>{k.dishes.map((d) => <li key={d.name}><button type="button" className="row" disabled={roam.money < d.price * n} onClick={() => { if (roam.order(d.name) && m.buy) setBought(d.name); }}><b>{d.name}</b><i>₹{d.price}</i></button></li>)}</ul></section>)}</div></section></div>;
}
