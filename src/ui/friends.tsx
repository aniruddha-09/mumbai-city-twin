import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { metres } from "../game/journey";
import type { Roam } from "../game/roam";
import { DARES, quiet, SHIRTS, TEXT, type Together } from "../game/together";
import { room } from "./room";
import { Cross } from "./cross";

const useRoom = () => useSyncExternalStore(room.subscribe, room.snapshot);
const nameOf = (id: string) => DARES.find((d) => d.id === id)!.name;
function NameField({ value, onChange }: { value: string; onChange: (v: string) => void }) { return <label className="name">Your name<input value={value} maxLength={16} autoComplete="nickname" placeholder="What friends call you" onChange={(e) => onChange(e.target.value)} /></label>; }

/** Who the player is in the game. */
function Person({ woman, onChange }: { woman: boolean; onChange: (woman: boolean) => void }) { return <fieldset className="person"><legend>Your character</legend>{[false, true].map((w) => <label key={String(w)}><input type="radio" name="person" checked={woman === w} onChange={() => onChange(w)} /><svg viewBox="0 0 40 52" aria-hidden="true">{w && <path d="M8 18c0-10 5-15 12-15s12 5 12 15v17H8z" fill="#17120f" />}<path d={w ? "M9 52l3-17c1-4 4-5 8-5s7 1 8 5l3 17z" : "M5 52V40c0-6 5-9 15-9s15 3 15 9v12z"} fill={w ? "#e0365f" : "#1f7fc4"} /><path d="M16 25h8v7c-2 3-6 3-8 0z" fill="#8f5f3e" /><ellipse cx="20" cy="18" rx="8" ry="10" fill="#a9724c" /><path d={w ? "M11 19c0-9 3-13 9-13s9 4 9 13c-2-5-5-8-9-9-4 1-7 4-9 9z" : "M11 16c-1-8 3-12 9-12s10 4 9 12c-1-3-2-5-4-6-4 1-8 1-10 0-2 1-3 3-4 6z"} fill="#17120f" /></svg>{w ? "Female" : "Male"}</label>)}</fieldset>; }

/** Somebody opened a link from a friend. */
export function Invite({ onJoin, onClose }: { onJoin: () => void; onClose: () => void }) {
  const [name, setName] = useState(room.name), [woman, setWoman] = useState(room.woman), go = () => { room.be(woman); room.accept(name); onJoin(); };
  return <div className="over"><form className="card setup short" role="dialog" aria-label="Play with a friend" onSubmit={(e) => { e.preventDefault(); if (name.trim()) go(); }}><header><h2>A friend is waiting</h2><button type="button" className="x" aria-label="Close" onClick={onClose}><Cross /></button></header><p>Walk, drive, race down the slides and throw water balloons at each other in the same Mumbai.</p><NameField value={name} onChange={setName} /><Person woman={woman} onChange={setWoman} /><button type="submit" className="follow" disabled={!name.trim()}>Join them</button><p className="fine">Your computer talks straight to theirs, so your friend's device can see your internet address. Only join people you know.</p></form></div>;
}

/** In the phone: open a room, send the link, and play against whoever comes. */
export function RealFriends({ roam, onClose }: { roam: Roam; onClose: () => void }) {
  const s = useRoom(), all = room.together, [name, setName] = useState(room.name), [note, setNote] = useState(""), [pick, setPick] = useState(DARES[0].id);
  const share = async () => { const url = room.link; try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: "Mumbai City Twin", text: "Come to my Mumbai!", url }); return; } await navigator.clipboard.writeText(url); setNote("Copied. Send it to your friends."); } catch (e) { if ((e as Error).name !== "AbortError") setNote("Copy the link below by hand."); } };
  if (s.status !== "open" || !all) return <section className="plan room"><h3>Play with real friends</h3><p>Open a room and send the link. Up to 7 friends join your Mumbai as themselves.</p>{s.status === "opening" ? <p className="fine" role="status">{s.host ? "Opening the room..." : "Joining..."}</p> : <>{s.again && <button type="button" className="follow" onClick={() => room.retry()}>Go back to the room</button>}<NameField value={name} onChange={setName} /><Person woman={room.woman} onChange={(w) => room.be(w)} /><button type="button" className={s.again ? "follow light" : "follow"} disabled={!name.trim()} onClick={() => { room.call(name); void room.open(); }}>Open a room</button><p className="fine">Friends connect straight to this device and can see its internet address. Send the link only to people you know.</p></>}{s.status === "error" && <p className="fine" role="alert">{s.note}</p>}</section>;
  const list = [...all.friends.values()], asked = all.asked && all.friends.get(all.asked.from), wait = all.asking;
  return <section className="plan room"><h3>{list.length ? `You and ${list.length} ${list.length === 1 ? "friend" : "friends"}` : "Your room is open"}</h3>
    {asked && <div className="dare" role="alert"><p><b>{asked.name}</b> wants to play {nameOf(all.asked!.g)}</p><button type="button" className="follow" onClick={() => { all.answer(true); onClose(); }}>Play</button><button type="button" className="follow light" onClick={() => all.answer(false)}>Not now</button></div>}
    <button type="button" className="follow" onClick={() => void share()}>Send the link</button><input className="link" readOnly value={room.link} aria-label="Link to your room" onFocus={(e) => e.target.select()} />{note && <p className="fine" role="status">{note}</p>}
    {list.length > 0 && <><label className="name">Game<select value={pick} onChange={(e) => setPick(e.target.value)}>{DARES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><ul>{list.map((f) => <li key={f.id} className="friend"><span style={{ background: f.colour }}>{[...f.name][0]}</span><b>{f.name}<small>{f.cut ? "Connecting again..." : !f.here || quiet(f) ? "Away" : metres(Math.hypot(f.x - roam.x, f.z - roam.z))} · games {f.won}:{f.lost} · balloons {f.hits}:{f.hit}</small></b><button type="button" disabled={!f.here || !all.free} onClick={() => { if (all.goTo(f.id)) onClose(); }}>Go there</button><button type="button" disabled={!!wait || !all.free} onClick={() => { all.dare(f.id, pick); }}>{wait?.who === f.id ? "Asked" : "Play"}</button></li>)}</ul>{wait && <button type="button" className="follow light" onClick={() => all.forget()}>Stop asking</button>}</>}
    <Person woman={room.woman} onChange={(w) => room.be(w)} />
    <button type="button" className="follow light" onClick={() => room.leave()}>{s.host ? "Close the room" : "Leave the room"}</button><p className="fine">Friends see you in <i className="dot" style={{ background: SHIRTS[all.me.colour] }} />. Everybody has their own traffic and crowd.</p></section>;
}

/** Writing to each other while the game goes on. */
function Chat({ all, lost, onClose }: { all: Together; lost: boolean; onClose: () => void }) {
  const [text, setText] = useState(""), list = useRef<HTMLOListElement>(null), n = all.written; useEffect(() => { list.current?.scrollTo(0, 1e6); }, [n]);
  return <section className="chat" aria-label="Chat"><header><h2>Chat</h2><button type="button" className="x" aria-label="Close the chat" onClick={onClose}><Cross /></button></header>
    <ol className="said" ref={list} aria-live="polite">{all.said.length ? all.said.map((m) => <li key={m.n} className={m.who === "You" ? "mine" : ""}><b>{m.who}</b>{m.text}</li>) : <li className="fine">Say hi!</li>}</ol>{lost && <p className="fine">No connection right now. It is sent as soon as you are back.</p>}
    <form className="write" onSubmit={(e) => { e.preventDefault(); all.say(text); setText(""); }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}><input autoFocus value={text} maxLength={TEXT} aria-label="Message" placeholder="Write a message" autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)} /><button type="submit" className="follow" disabled={!text.trim()}>Send</button></form></section>;
}

/** Over the game: the chat, who asks for a game, and the balloon button. */
export function RoomBar({ touch, paused }: { touch: boolean; paused: boolean }) {
  const s = useRoom(), all = room.together, [chat, setChat] = useState(false), [read, setRead] = useState(0), written = all?.written ?? 0; if (read !== written && (chat || read > written)) setRead(written);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "KeyT" && !e.repeat && !paused && room.together?.friends.size && !(e.target as HTMLElement).matches("input:not([type=range])")) { e.preventDefault(); setChat(true); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [paused]);
  if (s.status === "opening") return <p className="roombar" role="status">{s.host ? "Opening the room" : "Joining your friend"}</p>; if (s.status === "error" && !paused) return <p className="roombar" role="alert">{s.note}</p>; if (!all) return null; const f = all.asked && all.friends.get(all.asked.from);
  return <><div className="roombar">{s.lost && <p role="status">Connecting again...</p>}{(all.friends.size > 0 || all.said.length > 0) && !chat && <button type="button" className="call talkto" onClick={() => setChat(true)}>{!touch && <kbd>T</kbd>}Chat{written > read && <i>{written - read}</i>}</button>}{f && <div className="dare" role="alert"><p><b>{f.name}</b>: {nameOf(all.asked!.g)}?</p><button type="button" className="follow" onClick={() => all.answer(true)}>Play</button><button type="button" className="follow light" onClick={() => all.answer(false)}>Not now</button></div>}{all.canThrow && <button type="button" className="call throw" onPointerDown={(e) => { e.preventDefault(); all.throw(); }} onClick={(e) => { if (e.detail === 0) all.throw(); }}>{!touch && <kbd>F</kbd>}Balloon</button>}</div>{chat && !paused && <Chat all={all} lost={s.lost} onClose={() => setChat(false)} />}</>;
}
