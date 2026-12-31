import { useEffect, useState, useSyncExternalStore } from "react";
import { photos } from "../data/newyear";
import { clock } from "../game/newyear";
import type { Roam } from "../game/roam";
import { album, FULL, WORDS } from "./album";
import { Cross } from "./cross";
import { room } from "./room";
import { shelf } from "./shelf";
import { Shot } from "./shot";

/** Places on a heart, from 0 to 100, beginning at the top in the middle. */
function heart(n: number) {
  const line = Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); return { left: 50 + x * 2.6, top: 43 - y * 2.85 }; }), far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i].left - line[i - 1].left, line[i].top - line[i - 1].top));
  return Array.from({ length: n }, (_, i) => line[far.findIndex((d) => d >= (i / n) * far[240])]);
}
const and = (names: string[]) => (names.length === 2 ? names.join(" ♥ ") : names.join(", "));

/** All photos in the shape of a heart. One that is tapped gets big. */
export function Album({ roam, onClose }: { roam: Roam; onClose: () => void }) {
  const [big, setBig] = useState(-1), [list] = useState(photos.list), spots = heart(list.length), { year } = roam.eve;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code !== "Escape") return; e.preventDefault(); e.stopImmediatePropagation(); if (big >= 0) setBig(-1); else onClose(); }; window.addEventListener("keydown", key, true); return () => window.removeEventListener("keydown", key, true); }, [big, onClose]);
  return <div className="album" role="dialog" aria-label="Our photos">
    <div className="hearts" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.83) % 7}s`, fontSize: 14 + ((i * 5) % 4) * 6 }}>♥</i>)}</div>
    <div className="heart">{list.map((p, i) => <button key={i} type="button" className="snapshot" style={{ left: `${spots[i].left}%`, top: `${spots[i].top}%`, rotate: `${Math.sin(i * 5) * 9}deg`, animationDelay: `${0.15 + i * 0.28}s` }} aria-label={`${p.text || `Photo ${i + 1}`}, make it big`} onClick={() => setBig(i)}><Shot url={p.url} text="" moves={p.moves} /><span>{p.text}</span></button>)}
      <p className="wish">Happy New Year<b>{year}</b>{and(roam.eve.names)}</p></div>
    {big >= 0 && <button type="button" className="bigger" aria-label="Make it small again" onClick={() => setBig(-1)}><span className="snapshot"><Shot url={list[big].url} text={list[big].text} moves={list[big].moves} /><span>{list[big].text}</span></span></button>}
    <button type="button" className="x" aria-label="Close the photos" onClick={onClose}><Cross /></button></div>;
}

/** Over the game: the way to the tree on the night, and the photos after midnight. */
export function EveBar({ roam, paused }: { roam: Roam; paused: boolean }) {
  const { eve } = roam, [seen, setSeen] = useState(eve.album), [again, setAgain] = useState(false), open = again || eve.album > seen, close = () => { setSeen(eve.album); setAgain(false); }; if (paused) return null; if (open) return <Album roam={roam} onClose={close} />; if (!eve.night || eve.on) return null;
  return <div className="evebar">{!eve.here && <button type="button" className="call" onClick={() => eve.go()}>{eve.left > 0 ? <>New Year tree <small>{clock(eve.left)}</small></> : "New Year tree"}</button>}{eve.here && eve.left > 0 && <button type="button" className="call" onClick={() => eve.gaze()}>{eve.look ? "Walk around" : "Look at the sky"}</button>}{eve.here && eve.left < 0 && <button type="button" className="call" onClick={() => setAgain(true)}>Our photos</button>}</div>;
}

/** The player's own photos, and who may see them. */
function Ours({ roam }: { roam: Roam }) {
  useSyncExternalStore(shelf.subscribe, shelf.snapshot); useSyncExternalStore(album.subscribe, album.snapshot); useEffect(() => { void shelf.load(); }, []); const [note, setNote] = useState(""), [busy, setBusy] = useState(false), { mine } = album, friends = [...(roam.together?.friends.values() ?? [])];
  return <div className="ours"><h4>Our photos</h4><p className="fine">Of a clip you see the first 4 seconds, without sound. They stay on this phone. Nobody sees them, only a friend you choose here, and only while you are in the room together.</p>
    {mine.length > 0 && <ul>{mine.map((i) => <li key={i.key}><Shot url={i.url} text="" moves={i.moves} /><input defaultValue={i.name} maxLength={WORDS} aria-label="Words under the photo" placeholder="Words under it" onBlur={(e) => void shelf.rename(i.key, e.target.value.trim())} /><button type="button" className="x" aria-label="Remove the photo" onClick={() => void shelf.remove(i.key)}><Cross /></button></li>)}</ul>}
    {mine.length < FULL && <label className="follow pick">{busy ? "Adding..." : mine.length ? "Add more photos or clips" : "Add your photos and clips"}<input type="file" multiple accept="image/*,video/*" disabled={busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (!f.length) return; setBusy(true); void album.add(f).then(setNote).finally(() => setBusy(false)); }} /></label>}{note && <p className="fine" role="alert">{note}</p>}
    {mine.length > 0 && friends.map((f) => { const o = album.shows(f.id); return <div key={f.id} className="may"><button type="button" className={o ? "follow light" : "follow"} disabled={!o && !room.canShow(f.id)} onClick={() => album.show(f.id, !o)}>{o ? `Stop showing ${f.name}` : `Show them to ${f.name}`}</button>{o && <p className="fine" role="status">{o.sent >= o.n ? `${f.name} has them for midnight.` : `Sending ${o.sent} of ${o.n}`}</p>}</div>; })}{mine.length > 0 && !friends.length && <p className="fine">When your friend is in the room, you can let them see these.</p>}</div>;
}

/** In the phone. */
export function EveCard({ roam, onClose }: { roam: Roam; onClose: () => void }) {
  const { eve } = roam; if (!eve.tree) return null; const { left } = eve;
  return <section className="plan newyear"><h3>New Year {eve.year}</h3><p>{left > 0 ? `${left > 86400 ? `${Math.floor(left / 86400)} days and ${Math.floor((left % 86400) / 3600)} hours` : clock(left)} to go. ` : ""}The big tree is on Ani's Beach. At midnight on 31 December the sky counts down for everybody in the room.</p><button type="button" className="follow" onClick={() => { if (eve.go()) onClose(); }}>Go to the tree</button>{eve.canTry && <button type="button" className="follow light" onClick={() => { if (eve.rehearse()) onClose(); }}>Try midnight now</button>}<Ours roam={roam} /></section>;
}
