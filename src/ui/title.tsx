import { chapter, type Drama, type DramaId } from "../game/drama";
import { useEffect, useRef, useState } from "react";
import { DAYS_LEFT, WEEK } from "../data/ten-days";
import { GANGS } from "../data/gangs";
import type { War } from "../game/war";
import type { Saga } from "../game/saga";

export type Item = "villa" | "undercover" | "crore" | "story" | "war" | "krish" | "life" | "trip" | "city";

/** One picture of the poster: which drawing, the shape it is cut to, and where the drawing lies behind it. */
type Cut = [art: string, shape: string, x: number, y: number, height: number];
const WIDE: Cut[] = [
  ["local", "0,0 262,0 222,246 0,246", -20, -58, 308], ["boss-wide", "274,0 640,0 600,246 234,246", 140, -14, 388], ["fighter", "652,0 1006,0 966,246 612,246", 676, -20, 400], ["sealink", "1018,0 1240,0 1240,246 978,246", 966, -20, 290],
  ["dogs", "0,258 262,258 302,504 0,504", -22, 236, 328], ["taxi", "274,258 600,258 640,504 314,504", 236, 166, 412], ["chai", "612,258 966,258 1006,504 652,504", 606, 226, 404], ["bappa", "978,258 1240,258 1240,504 1018,504", 980, 252, 270],
];
const TALL: Cut[] = [
  ["local", "0,0 312,0 282,206 0,206", -10, -70, 330], ["boss", "324,0 600,0 600,206 294,206", 292, -10, 312],
  ["fighter", "0,218 280,218 310,424 0,424", -10, 206, 312], ["bappa", "292,218 600,218 600,424 322,424", 298, 206, 312],
  ["dogs", "0,656 312,656 282,862 0,862", -10, 634, 320], ["taxi", "324,656 600,656 600,862 294,862", 288, 616, 316],
];
const ART = "/art/", NAME = "Mumbai City Twin: a packed local, a gang boss, a fighter with a bat, the Sea Link, two dogs, a taxi in the rain, three glasses of chai, and Ganpati Bappa";
function Poster({ cuts, w, h, tall }: { cuts: Cut[]; w: number; h: number; tall?: boolean }) {
  const id = tall ? "tall" : "wide", mid = tall ? 300 : 620;
  return (
    <svg className={`comic ${id}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={NAME}>
      {cuts.map(([art, shape, x, y, size], i) => <g key={art} className="cut" style={{ animationDelay: `${i * 0.09}s` }}><clipPath id={`${id}-${art}`}><polygon points={shape} /></clipPath>{art === "fighter" && <polygon points={shape} fill="#f6b73c" />}<image href={`${ART}${art}.svg`} x={x} y={y} width={art === "boss-wide" ? size * 1.5 : size} height={size} clipPath={`url(#${id}-${art})`} /></g>)}
      <g className="logo" textAnchor="middle"><text x={mid} y={tall ? 580 : 282} fontSize={tall ? 218 : 198} strokeWidth={26} fill="#fff">मुंबई</text><text x={tall ? 392 : 704} y={tall ? 640 : 338} fontSize={tall ? 60 : 56} strokeWidth={18} fill="#ffc917">City Twin</text></g>
    </svg>
  );
}

const Credit = () => <p className="source">Map: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://github.com/datameet">DataMeet</a>. Simulated people, not live data.</p>;

/** The opening: the poster, what this game is and is not, and one key to go on. The city loads behind it. */
export function Opening({ ready, done, onStart }: { ready: boolean; /** How much has loaded, from 0 to 1. */ done: number; onStart: () => void }) {
  useEffect(() => {
    if (!ready) return;
    const key = (e: KeyboardEvent) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock"].includes(e.key) || /^F\d/.test(e.key) || (e.target instanceof HTMLAnchorElement)) return; e.preventDefault(); onStart(); };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [ready, onStart]);
  return (
    <main className="opening" onClick={(e) => { if (ready && !(e.target instanceof HTMLAnchorElement)) onStart(); }}>
      <h1 className="unseen">Mumbai City Twin</h1>
      <Poster cuts={WIDE} w={1240} h={504} /><Poster cuts={TALL} w={600} h={862} tall />
      <div className="go">{ready ? <button type="button"><span className="by-key">Press any key to start</span><span className="by-touch">Tap to start</span></button> : <p role="status">Loading Mumbai<progress value={done} max={1} /></p>}</div>
      <div className="legal">
        <p>Made by Aniruddha Yadav, for fun only. Free to play.</p>
        <p>This game is a work of fiction. Its gangs, leaders, fights and events are made up, and any likeness to a real person is a coincidence. A few characters share a first name with friends of the maker; what they do here never happened.</p>
        <p>Real places, shops, colleges, temples and stations appear only to make the city feel like Mumbai. The game is not connected with, or approved by, any of them, the railways, the police or any other organisation. All names and marks belong to their owners.</p>
        <p>No person, animal, community or religion was harmed, and no insult is meant to any. Please do not try the fights or the train stunts in real life.</p>
        <Credit />
      </div>
    </main>
  );
}

/** The missions: one picture each. The one that is looked at opens up and says what it is. */
const chapterOf = (s: Drama | null) => (s && !s.end && s.at > 0 ? `Go on: chapter ${s.at + 1}, day ${chapter(s)?.day}` : "New story");
export function Missions({ saga, war, level, dramas, onPlay, onBack }: { saga: Saga | null; dramas: Record<DramaId, Drama | null>; war: War; level: number; onPlay: (i: Item) => void; onBack: () => void }) {
  const list = useRef<HTMLUListElement>(null), [open, setOpen] = useState<Item>("story"), going = saga && !saga.end && (saga.day > 1 || saga.part !== "morning");
  const items: { id: Item; art: string; name: string; note: string; state: string }[] = [
    { id: "story", art: "bappa", name: "Ten days to visarjan", note: "College, office, friends, dogs, fights. Everything you do comes back on the last day.", state: going ? `Go on: day ${saga.day} of ${DAYS_LEFT}, ${WEEK[saga.day - 1]}` : "New story" },
    { id: "villa", art: "house", name: "My Goregaon", note: "Ani's Villa, Ani's Gym and Ani's Club, BEST Colony, your friends, and dates with Bot. Go anywhere, with anyone.", state: "Free roleplay" },
    { id: "undercover", art: "undercover", name: "Undercover", note: "Raka's gang by day, Inspector Jadhav by night. Both have to trust you. In Hindi and Marathi, with voices.", state: chapterOf(dramas.undercover) },
    { id: "crore", art: "crore", name: "One crore", note: "Four friends find a khoka in a rickshaw. Seven days, and everybody wants something else. In Hindi and Marathi, with voices.", state: chapterOf(dramas.crore) },
    { id: "war", art: "boss", name: "Gang war", note: "Twelve gangs hold Mumbai. Take it back, one area after the other.", state: `${war.own.length} of ${GANGS.length} areas are yours` },
    { id: "krish", art: "missing", name: "Find Krish", note: "Somebody took Krish. Rewind the city, follow him on the cameras, and be there before the first local.", state: `Level ${level} of 5` },
    { id: "life", art: "chai", name: "One day of my life", note: "VCET with Rishiraj, the packed local, aarti in the building, chai on the Malad back road.", state: "Seven days to pick from" },
    { id: "trip", art: "local", name: "Reach work on time", note: "₹200, one packed train and a boss who looks at the clock. From any home to any office.", state: "Three kinds of days" },
    { id: "city", art: "sealink", name: "Live city", note: "No mission. Watch 30,000 people travel, then shut a station or flood a road and see who gets stuck.", state: "Free play" },
  ];
  useEffect(() => { if (window.matchMedia("(pointer: fine)").matches) list.current?.querySelector("button")?.focus({ preventScroll: true }); }, []);
  /** The arrow keys go along the row, as in any game. */
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); onBack(); return; } // or the title would take it as "any key"
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!step) return; e.preventDefault();
    const all = [...list.current!.querySelectorAll("button")], now = all.indexOf(document.activeElement as HTMLButtonElement); all[(now + step + all.length) % all.length].focus();
  };
  return (
    <main className="missions" onKeyDown={keys}>
      <header><p className="brand"><span lang="mr">मुंबई</span> City Twin</p><h1>Choose a mission</h1></header>
      <ul ref={list}>{items.map((i) => <li key={i.id} className={open === i.id ? "open" : ""}><button type="button" onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(i.id); }} onFocus={() => setOpen(i.id)} onClick={() => onPlay(i.id)}>
        <img src={`${ART}${i.art}.svg`} alt="" className={i.art} /><span className="what"><b>{i.name}</b><small>{i.note}</small><em>{i.state}</em></span>
      </button></li>)}</ul>
      <footer><button type="button" onClick={onBack}>Title screen</button><p className="by-key">Arrow keys to choose, Enter to play</p><Credit /></footer>
    </main>
  );
}
