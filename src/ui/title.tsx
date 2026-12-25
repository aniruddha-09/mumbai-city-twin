import { useEffect, useRef, useState } from "react";
import { DAYS_LEFT, WEEK } from "../data/ten-days";
import { GANGS } from "../data/gangs";
import type { War } from "../game/war";
import type { Saga } from "../game/saga";
import type { Shot } from "../scene/world";
import { PLACES } from "../data/my-life";
import { place } from "../sim/scenarios";

export type Item = "story" | "war" | "krish" | "life" | "trip" | "city";
const at = (lon: number, lat: number) => { const [x, z] = place(lon, lat); return { x, z }; };
/** What the city looks like behind the menu: a place, the way to look at it, and the hour. */
export const SHOTS: Record<Item, Shot> = {
  story: { ...at(PLACES.goregaon.lon, PLACES.goregaon.lat), far: 8.5, from: [-0.55, 0.3, 0.8], hour: 19.35 },
  war: { x: -10, z: -20, far: 640, from: [-0.45, 0.8, 0.6], hour: 17.4 },
  krish: { ...at(72.8468, 19.1197), far: 13, from: [0.6, 0.34, 0.75], hour: 23 },
  life: { ...at(PLACES.college.lon, PLACES.college.lat), far: 9, from: [0.75, 0.36, 0.6], hour: 8.4 },
  trip: { ...at(72.8427, 19.0186), far: 17, from: [-0.7, 0.4, 0.55], hour: 6.6 },
  city: { ...at(72.8175, 19.0355), far: 95, from: [-0.8, 0.42, 0.5], hour: 14 },
};

/** The first screen: the name of the game, and what can be played. Looking at a line shows it in the city behind. */
export function Title({ on, ready, done, saga, war, level, onLook, onPlay }: { on: Item; ready: boolean; /** How much has loaded, from 0 to 1. */ done: number; saga: Saga | null; war: War; level: number; onLook: (i: Item) => void; onPlay: (i: Item) => void }) {
  const list = useRef<HTMLUListElement>(null), [open, setOpen] = useState<Item>(on === "city" ? "story" : on), going = saga && !saga.end && (saga.day > 1 || saga.part !== "morning");
  const items: { id: Item; name: string; note: string; state: string }[] = [
    { id: "story", name: "Ten days to visarjan", note: "College, office, friends, dogs, fights. Everything you do comes back on the last day.", state: going ? `Go on: day ${saga.day} of ${DAYS_LEFT}, ${WEEK[saga.day - 1]}` : "New story" },
    { id: "war", name: "Gang war", note: "Twelve gangs hold Mumbai. Take it back, one area after the other.", state: `${war.own.length} of ${GANGS.length} areas are yours` },
    { id: "krish", name: "Find Krish", note: "Somebody took Krish. Rewind the city, follow him on the cameras, and be there before the first local.", state: `Level ${level} of 5, a new night every time` },
    { id: "life", name: "One day of my life", note: "VCET with Rishiraj, the packed local, aarti in the building, chai on the Malad back road.", state: "Pick one of seven days" },
    { id: "trip", name: "Reach work on time", note: "₹200, one packed train and a boss who looks at the clock. From any home to any office.", state: "Three kinds of days" },
  ];
  /** The line that is open stays open when the live city below is chosen, so that nothing moves away under the mouse. */
  const look = (i: Item) => { if (i !== "city") setOpen(i); onLook(i); };
  const go = (i: Item) => { if (ready) onPlay(i); };
  useEffect(() => { if (ready && window.matchMedia("(pointer: fine)").matches && document.activeElement === document.body) list.current?.querySelector("button")?.focus({ preventScroll: true }); }, [ready]);
  /** The arrow keys go up and down the list, as in any game. */
  const keys = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (!step) return; e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")], now = all.indexOf(document.activeElement as HTMLButtonElement); all[(now + step + all.length) % all.length].focus();
  };
  const line = (id: Item) => ({ type: "button" as const, disabled: !ready, className: `${open === id ? "open" : ""} ${on === id ? "on" : ""}`, onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") look(id); }, onFocus: () => look(id), onClick: () => go(id) });
  return (
    <main className="poster" onKeyDown={keys}>
      <h1><span lang="mr">मुंबई</span><small>City Twin</small></h1>
      <ul ref={list}>{items.map((i) => <li key={i.id}><button {...line(i.id)}><b>{i.name}</b>{open === i.id && <><span>{i.note}</span><em>{i.state}</em></>}</button></li>)}</ul>
      <button {...line("city")} className={`live ${on === "city" ? "on" : ""}`}>Or just watch the live city, and break it</button>
      {!ready && <p className="load" role="status">30,000 people are waking up<progress value={done} max={1} /></p>}
    </main>
  );
}
