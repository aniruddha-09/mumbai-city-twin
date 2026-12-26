import { useState, useSyncExternalStore } from "react";
import { metres } from "../game/journey";
import type { Roam } from "../game/roam";
import { DARES, SHIRTS } from "../game/together";
import { room } from "./room";
import { Cross } from "./person-card";

const useRoom = () => useSyncExternalStore(room.subscribe, room.snapshot);
const nameOf = (id: string) => DARES.find((d) => d.id === id)!.name;
function NameField({ value, onChange }: { value: string; onChange: (v: string) => void }) { return <label className="name">Your name<input value={value} maxLength={16} autoComplete="nickname" placeholder="What friends call you" onChange={(e) => onChange(e.target.value)} /></label>; }

/** Somebody opened a link from a friend. */
export function Invite({ onJoin, onClose }: { onJoin: () => void; onClose: () => void }) {
  const [name, setName] = useState(room.name), go = () => { room.accept(name); onJoin(); };
  return <div className="over"><form className="card setup short" role="dialog" aria-label="Play with a friend" onSubmit={(e) => { e.preventDefault(); if (name.trim()) go(); }}><header><h2>A friend is waiting</h2><button type="button" className="x" aria-label="Close" onClick={onClose}><Cross /></button></header><p>Walk, drive, race down the slides and throw water balloons at each other in the same Mumbai.</p><NameField value={name} onChange={setName} /><button type="submit" className="follow" disabled={!name.trim()}>Join them</button><p className="fine">Your computer talks straight to theirs, so your friend's device can see your internet address. Only join people you know.</p></form></div>;
}

/** In the phone: open a room, send the link, and play against whoever comes. */
export function RealFriends({ roam, onClose }: { roam: Roam; onClose: () => void }) {
  const s = useRoom(), all = room.together, [name, setName] = useState(room.name), [note, setNote] = useState(""), [text, setText] = useState(""), [pick, setPick] = useState(DARES[0].id);
  const share = async () => { const url = room.link; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: "Mumbai City Twin", text: "Come to my Mumbai!", url }); return; } await navigator.clipboard.writeText(url); setNote("Copied. Send it to your friends."); } catch (e) { if ((e as Error).name !== "AbortError") setNote("Copy the link below by hand."); } };
  if (s.status !== "open" || !all) return <section className="plan room"><h3>Play with real friends</h3><p>Open a room and send the link. Up to 7 friends join your Mumbai as themselves.</p>{s.status === "opening" ? <p className="fine" role="status">{s.host ? "Opening the room..." : "Joining..."}</p> : <><NameField value={name} onChange={setName} /><button type="button" className="follow" disabled={!name.trim()} onClick={() => { room.call(name); void room.open(); }}>Open a room</button><p className="fine">Friends connect straight to this device and can see its internet address. Send the link only to people you know.</p></>}{s.status === "error" && <p className="fine" role="alert">{s.note}</p>}</section>;
  const list = [...all.friends.values()], asked = all.asked && all.friends.get(all.asked.from), wait = all.asking;
  return <section className="plan room"><h3>{list.length ? `You and ${list.length} ${list.length === 1 ? "friend" : "friends"}` : "Your room is open"}</h3>
    {asked && <div className="dare" role="alert"><p><b>{asked.name}</b> wants to play {nameOf(all.asked!.g)}</p><button type="button" className="follow" onClick={() => { all.answer(true); onClose(); }}>Play</button><button type="button" className="follow light" onClick={() => all.answer(false)}>Not now</button></div>}
    <button type="button" className="follow" onClick={() => void share()}>Send the link</button><input className="link" readOnly value={room.link} aria-label="Link to your room" onFocus={(e) => e.target.select()} />{note && <p className="fine" role="status">{note}</p>}
    {list.length > 0 && <><label className="name">Game<select value={pick} onChange={(e) => setPick(e.target.value)}>{DARES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><ul>{list.map((f) => <li key={f.id} className="friend"><span style={{ background: f.colour }}>{[...f.name][0]}</span><b>{f.name}<small>{f.here ? metres(Math.hypot(f.x - roam.x, f.z - roam.z)) : "Away"} · games {f.won}:{f.lost} · balloons {f.hits}:{f.hit}</small></b><button type="button" disabled={!f.here || !all.free} onClick={() => { if (all.goTo(f.id)) onClose(); }}>Go there</button><button type="button" disabled={!!wait || !all.free} onClick={() => { all.dare(f.id, pick); }}>{wait?.who === f.id ? "Asked" : "Play"}</button></li>)}</ul>{wait && <button type="button" className="follow light" onClick={() => all.forget()}>Stop asking</button>}
    {all.said.length > 0 && <ol className="said">{all.said.slice(-5).map((m, i) => <li key={`${all.said.length}-${i}`}><b>{m.who}</b> {m.text}</li>)}</ol>}<form className="write" onSubmit={(e) => { e.preventDefault(); all.say(text); setText(""); }}><input value={text} maxLength={80} aria-label="Message" placeholder="Say something" onChange={(e) => setText(e.target.value)} /><button type="submit" className="follow" disabled={!text.trim()}>Send</button></form></>}
    <button type="button" className="follow light" onClick={() => room.leave()}>{s.host ? "Close the room" : "Leave the room"}</button><p className="fine">Friends see you in <i className="dot" style={{ background: SHIRTS[all.me.colour] }} />. Everybody has their own traffic and crowd.</p></section>;
}

/** Over the game: who asks for a game, and the balloon button. */
export function RoomBar({ touch, paused }: { touch: boolean; paused: boolean }) {
  const s = useRoom(), all = room.together; if (s.status === "opening") return <p className="roombar" role="status">{s.host ? "Opening the room" : "Joining your friend"}</p>; if (s.status === "error" && !paused) return <p className="roombar" role="alert">{s.note}</p>; if (!all) return null; const f = all.asked && all.friends.get(all.asked.from);
  return <div className="roombar">{f && <div className="dare" role="alert"><p><b>{f.name}</b>: {nameOf(all.asked!.g)}?</p><button type="button" className="follow" onClick={() => all.answer(true)}>Play</button><button type="button" className="follow light" onClick={() => all.answer(false)}>Not now</button></div>}{all.friends.size > 0 && (all.canThrow || all.balls.length > 0) && <button type="button" className="call throw" onPointerDown={(e) => { e.preventDefault(); all.throw(); }} onClick={(e) => { if (e.detail === 0) all.throw(); }}>{!touch && <kbd>F</kbd>}Balloon</button>}</div>;
}
