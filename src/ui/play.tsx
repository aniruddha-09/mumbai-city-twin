import { useCallback, useEffect, useRef, useState } from "react";
import { GARAGE, SPECS, type Kind } from "../data/garage";
import { DIARY } from "../data/goregaon";
import { MEMES } from "../data/memes";
import { Roam } from "../game/roam";
import { Board, Dance } from "../game/sports";
import { ownPictures } from "../scene/meme-art";
import { life } from "./life";
import { MemeCard } from "./meme";
import { RoomBar } from "./friends";
import { EveBar } from "./newyear";
import { BigMap, drawCity, marksOf } from "./map";
import { Pedals } from "./pedals";
import { MenuCard, Phone, type Tab } from "./phone";
import { insta, type Draft } from "./insta-store";
import { room } from "./room";
import { shelf, type Item } from "./shelf";
import { CarromBoard, DancePad } from "./sports";
import { DAYS, type DayKind, type Hud, type Journey } from "../game/journey";
import type { Spot } from "../game/town";
import { TALES, type Tale } from "../data/my-life";
import { STOREYS } from "../data/college";
import { box } from "../game/campus";
import { CLAPS } from "../game/festival";
import { Revenge } from "../game/battle";
import { Visarjan } from "../game/visarjan";
import type { DramaId } from "../game/drama";
import { Story } from "../game/story";
import type { Seat } from "../data/sights";
import type { City } from "../sim/city";
import type { ToWorker } from "../sim/messages";
import { place } from "../sim/scenarios";
import type { Incident } from "../sim/simulation";
import type { Place, World } from "../scene/world";
import { clock } from "./normal";
import { SoundButton } from "./drama";
import { Cross } from "./cross";
import { Search } from "./places";
import { sound } from "./sound";

/** On foot, or with something from the garage. */
const RIDES: (Kind | "")[] = ["", ...GARAGE];

/** With a tale it is one of the player's own days, and the rest does not matter. */
export type Choice = { home: Spot; work: Spot; day: DayKind; tale?: Tale; /** Started from the map of the gang war. */ war?: boolean; /** The fight at the end of the search for Krish, and the time of the night. */ rescue?: number; /** The card of the ten days that is being played. */ saga?: string; /** One of the stories in chapters. */ drama?: DramaId; /** A day at the bungalow. */ villa?: boolean };
const at = (name: string, lon: number, lat: number): Spot => { const [x, z] = place(lon, lat); return { name, x, z }; };
const HOMES = ["Oshiwara BEST Colony"], WORK = [at("Lower Parel office", 72.8268, 18.9975), at("BKC office", 72.8655, 19.0635), at("Nariman Point office", 72.8238, 18.9262), at("Andheri MIDC office", 72.8712, 19.1175)];
const best = { read: (k: string) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } }, write: (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* private window */ } } };
const record = (c: Choice) => c.villa ? "stars:villa" : c.tale ? `stars:my:${c.tale.id}` : `stars:${c.home.name}>${c.work.name}:${c.day}`;
const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n} of 3 stars`}>{[1, 2, 3].map((i) => <i key={i} className={i <= n ? "won" : ""}>★</i>)}</span>;

/** Who you are this morning: where you live, where you work, and what kind of day it is. */
export function GameSetup({ trip, city, places, areas, seats, first, onStart, onClose }: { /** A trip from any home to any work, instead of one of the player's own days. */ trip: boolean; city: City; places: Place[]; areas: string[]; seats: Seat[]; first: Choice | null; onStart: (c: Choice) => void; onClose: () => void }) {
  const known = places.find((p) => p[0] === HOMES[0]) ?? places[0];
  const [home, setHome] = useState<Spot>(first?.home ?? { name: known[0], x: known[1], z: known[2] }), [work, setWork] = useState<Spot>(first?.work ?? WORK[0]), [day, setDay] = useState<DayKind>(first?.day ?? "normal"), [open, setOpen] = useState<"" | "home" | "work">(""), [tale, setTale] = useState<Tale>(first?.tale ?? TALES[0]);
  const pick = (p: Place): Spot => ({ name: p[0], x: p[1], z: p[2] }), near = Math.hypot(home.x - work.x, home.z - work.z) < 12;
  return (
    <div className="over"><section className="card setup" role="dialog" aria-label="Pick a day">
      <header><h2>{trip ? "Reach work on time" : "One day of my life"}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}><Cross /></button></header>
      {!trip ? <>
        <div className="tales" role="group" aria-label="Which day">{TALES.map((t) => <button key={t.id} type="button" aria-pressed={tale === t} onClick={() => setTale(t)}><time>{clock(t.start * 3600)}</time><b>{t.name}</b><small>{t.note}</small>{best.read(`stars:my:${t.id}`) > 0 && <Stars n={best.read(`stars:my:${t.id}`)} />}</button>)}</div>
        <button type="button" className="follow" onClick={() => onStart({ home, work, day, tale })}>Start the day</button>
      </> : <>
      <p>It is 8:30 in the morning. Walk, take an auto, push into the train and get there before the clock runs out. You have ₹200.</p>
      <div className="ends">
        <div><span>Home</span><b>{home.name}</b><button type="button" onClick={() => setOpen(open === "home" ? "" : "home")}>Change</button></div>
        {open === "home" && <Search key="home" id="home" focus label="Your area or bus stop" city={city} places={places} areas={areas} seats={seats} onPick={(p) => { setHome(pick(p)); setOpen(""); }} />}
        <div><span>Going to</span><b>{work.name}</b><button type="button" onClick={() => setOpen(open === "work" ? "" : "work")}>Change</button></div>
        {open === "work" && <><ul className="offices">{WORK.map((w) => <li key={w.name}><button type="button" onClick={() => { setWork(w); setOpen(""); }}>{w.name}</button></li>)}</ul><Search key="work" id="work" label="Or a college or any place" city={city} places={places} areas={areas} seats={seats} onPick={(p) => { setWork(pick(p)); setOpen(""); }} /></>}
      </div>
      <div className="days" role="group" aria-label="Kind of day">{DAYS.map((d) => <button key={d.id} type="button" aria-pressed={day === d.id} onClick={() => setDay(d.id)}><b>{d.name}</b><small>{d.note}</small>{best.read(record({ home, work, day: d.id })) > 0 && <Stars n={best.read(record({ home, work, day: d.id }))} />}</button>)}</div>
      {near && <p className="bad">Home and work are too close together. Pick places further apart.</p>}
      <button type="button" className="follow" disabled={near} onClick={() => onStart({ home, work, day })}>Start walking</button></>}
    </section></div>
  );
}

const KEYS: Record<string, [number, number]> = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

/** Everything on the screen while playing, and the controls. */
export function Game({ world, journey, choice, tell, onTrouble, onOver, onWar, onAgain, onChange, onLeave }: { world: World; journey: Journey; choice: Choice; tell: (m: ToWorker) => void; onTrouble: (i: Incident[]) => void; /** The day is over, won or lost. */ onOver: (won: boolean) => void; onWar: () => void; onAgain: () => void; onChange: () => void; onLeave: () => void }) {
  const [hud, setHud] = useState<Hud | null>(null), [help, setHelp] = useState(true), [paused, setPaused] = useState(false), [run, setRun] = useState(false), [ride, setRide] = useState<Kind | "">(""), [song, setSong] = useState(sound.songName), [meme] = useState(() => ["win", "lose"].map((m) => { const l = MEMES.filter((x) => x.mood === m); return l[Math.floor(Math.random() * l.length)]; })), [phone, setPhone] = useState<Tab | null>(null), [draft, setDraft] = useState<Draft | null>(null), [flash, setFlash] = useState(0), [fresh, setFresh] = useState(0), [atlas, setAtlas] = useState(false), [own, setOwn] = useState<Item | null>(null), map = useRef<HTMLCanvasElement>(null), look = useRef<HTMLDivElement>(null);
  const held = useRef(new Set<string>()), stick = useRef({ x: 0, y: 0 }), pedals = useRef({ x: 0, y: 0, on: false }), latest = useRef<Hud | null>(null), stop = useRef(false), jog = useRef(false), trouble = useRef(onTrouble);
  const touch = window.matchMedia("(pointer: coarse)").matches;
  useEffect(() => { trouble.current = onTrouble; }, [onTrouble]);
  useEffect(() => { stop.current = paused || help || !!phone || atlas; jog.current = run; }, [paused, help, phone, atlas, run]);
  useEffect(() => { void shelf.load().then(() => { sound.keep(shelf.list("song")); ownPictures.list = shelf.list("meme").filter((i) => i.type.startsWith("image")).slice(0, 6).map((i) => { const m = new Image(); m.src = i.url; return m; }); }); }, []);
  useEffect(() => {
    world.play(journey); let wheel = 0, rate = -1, seen = journey.trouble.incidents.length; const down = held.current;
    const tick = () => {
      const now = stop.current && !(journey instanceof Roam && journey.together) ? 0 : journey.rate; if (now !== rate) { rate = now; tell({ type: "speed", speed: now }); }
      let x = stick.current.x, y = stick.current.y; for (const k of down) { const v = KEYS[k]; if (v) { x += v[0]; y += v[1]; } }
      // Thumbs on glass are not fine: the wheel comes in slowly, and the gas gives a calm speed until Fast is on.
      const pad = pedals.current; if (pad.on) { wheel += Math.sign(pad.x - wheel) * Math.min(Math.abs(pad.x - wheel), pad.x ? 0.09 : 0.2); x += wheel * 0.72; y += pad.y > 0 ? (journey instanceof Story && journey.matter ? 0.85 : jog.current ? 0.8 : 0.55) : pad.y; } else wheel = 0;
      if (stop.current) x = y = 0; world.steer(x, y, jog.current || down.has("ShiftLeft") || down.has("ShiftRight"));
      if (journey.trouble.incidents.length > seen) { trouble.current(journey.trouble.incidents.slice(seen)); seen = journey.trouble.incidents.length; }
    };
    const marks = marksOf(world, journey); let hits = 0, last: Hud["meme"] = null, mine: Item | null = null, saved = 0; sound.radio(false); const show = () => {
      const h = world.gameHud(); latest.current = h; setHud(h); setSong(sound.songName); if (journey instanceof Roam) setFresh(insta.fresh(Date.now())); if (h && h.meme !== last) { last = h.meme; const l = shelf.list("meme"); mine = last && l.length && Math.random() < 0.65 ? l[Math.floor(Math.random() * l.length)] : null; setOwn(mine); } if (journey instanceof Roam && ++saved % 20 === 0) life.write(journey.memory);
      if (h) hits = listen(journey, h, stop.current, hits, !!mine); if (map.current) drawMap(map.current, world, journey, marks); };
    const a = setInterval(tick, 30), b = setInterval(show, 100); show();
    const touch = () => sound.wake(); window.addEventListener("pointerdown", touch); sound.wake();
    const key = (e: KeyboardEvent) => {
      sound.wake(); if ((e.target as HTMLElement).matches("input:not([type=range])")) return; if (KEYS[e.code] || e.code === "Space") e.preventDefault(); down.add(e.code); if (e.repeat || stop.current) return;
      const h = latest.current, sport = journey instanceof Roam ? journey.sport : null; if (journey instanceof Roam && journey.menu) return; if (sport && !sport.over && KEYS[e.code]) { const [x, y] = KEYS[e.code]; if (sport.kind === "dance") { sport.press(`step:${x < 0 ? 0 : y < 0 ? 1 : y > 0 ? 2 : 3}`); return; } if (x && (sport.kind === "swim" || sport.id === "mill")) { sport.press(x < 0 ? "left" : "right"); return; } } if (e.code === "KeyP" && journey instanceof Roam) { setPhone("Places"); return; } if (e.code === "KeyM" && journey instanceof Roam) { setAtlas(true); return; } if (e.code === "KeyF" && journey instanceof Roam) { journey.together?.throw(); return; } if (h?.lift && /^(Digit|Numpad)[0-9]$/.test(e.code)) world.press(`floor:${e.code.slice(-1)}`); if (h?.lift && e.code === "KeyG") world.press("floor:0"); if ((e.code === "KeyE" || e.code === "Space") && h?.main) world.press(h.main.id); if (e.code === "KeyQ" && h?.other) world.press(h.other.id); if (e.code === "KeyV") world.changeEyes(); if (e.code === "KeyM") sound.tune();
    };
    const up = (e: KeyboardEvent) => { down.delete(e.code); }, away = () => down.clear();
    window.addEventListener("keydown", key); window.addEventListener("keyup", up); window.addEventListener("blur", away);
    return () => { clearInterval(a); clearInterval(b); sound.quiet(); if (journey instanceof Roam) life.write(journey.memory); window.removeEventListener("pointerdown", touch); window.removeEventListener("keydown", key); window.removeEventListener("keyup", up); window.removeEventListener("blur", away); };
  }, [world, journey, tell]);
  // Real friends come and go with the game.
  useEffect(() => { if (!(journey instanceof Roam)) return; room.attach(journey); return () => room.detach(); }, [journey]);
  // Dragging anywhere on the picture turns the head.
  useEffect(() => {
    const el = look.current!; let id = -1, x = 0, y = 0;
    const start = (e: PointerEvent) => { id = e.pointerId; x = e.clientX; y = e.clientY; el.setPointerCapture(id); }, move = (e: PointerEvent) => { if (e.pointerId !== id) return; world.turnHead(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }, end = () => { id = -1; };
    el.addEventListener("pointerdown", start); el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    return () => { el.removeEventListener("pointerdown", start); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
  }, [world]);
  const photo = useCallback((selfie: boolean) => { if (!(journey instanceof Roam) || journey.sport) return; const shot = journey.snap(selfie); setPhone(null); sound.wake(); void world.photo(selfie).then((picture) => { sound.play("shutter"); setFlash((n) => n + 1); setDraft({ shot, picture }); setTimeout(() => setPhone("Insta"), 420); }); }, [world, journey]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.code === "KeyC" && !e.repeat && !stop.current && !(e.target as HTMLElement).matches("input:not([type=range])")) photo(true); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [photo]);
  const shut = useCallback(() => setAtlas(false), []);
  const over = hud?.mode === "over", won = hud && over && !hud.late;
  useEffect(() => { if (!choice.saga && won && hud.stars > best.read(record(choice))) best.write(record(choice), hud.stars); }, [won, hud?.stars, choice]);
  const done = useRef(false), ended = useRef(onOver); useEffect(() => { if (over && !done.current) { done.current = true; ended.current(!!won); const m = meme[won ? 0 : 1]; sound.play(won ? "win" : "lose"); const a = setTimeout(() => sound.sting(m.sting), 700), b = setTimeout(() => void sound.say(m.line), 1200); return () => { clearTimeout(a); clearTimeout(b); }; } }, [over, won, meme]);
  const wheels = hud?.mode === "drive" || hud?.mode === "scooty", story = journey instanceof Story ? journey : null, roam = journey instanceof Roam ? journey : null, garage = !roam && !!journey.town.villa && (!story || story.canBring), rescue = !!choice.rescue, saga = !!choice.saga, war = !!(story?.battle || story?.matter), left = hud ? Math.max(0, Math.ceil((hud.deadline - hud.time) / 60)) : 0;
  return (
    <div className={`game ${roam && !roam.sport && roam.camera() ? "cine" : ""} ${roam?.eve.on ? "eve" : roam?.eve.look ? "gaze" : ""} ${touch && wheels ? "driving" : ""}`}>
      <div className="look" ref={look} />
      {hud && !over && <>
        <section className="task" aria-live="polite"><h2>{hud.task}</h2><p>{[hud.far, hud.riding].filter(Boolean).join(" · ")}</p></section>
        <dl className="stats"><div className={hud.deadline > 0 && left <= 10 ? "late" : ""}><dt>Time</dt><dd>{clock(choice.rescue ? (choice.rescue + hud.time - 21 * 3600) % 86400 : hud.time)}</dd><dd className="sub">{hud.deadline < 0 ? (story?.act ? "do not stop" : "police behind") : hud.deadline ? (left ? `${left} min left` : "late") : story?.battle ? "tonight" : "no hurry"}</dd></div><div><dt>Money</dt><dd>₹{hud.money}</dd></div><div className="energy"><dt>Energy</dt><dd><progress value={hud.energy} max={100} aria-label="Energy" /></dd></div></dl>
        <canvas className="minimap" ref={map} width={320} height={320} aria-label="Small map" role="img" />{roam && !roam.sport && !roam.menu && <button type="button" className="minimap open" aria-label="Open the map" onClick={() => setAtlas(true)}>{!touch && <kbd>M</kbd>}</button>}
        <div className="menu"><button type="button" onClick={() => world.changeEyes()}>Change view</button><SoundButton />{music(hud.mode) && <button type="button" onClick={() => { sound.wake(); sound.tune(); }}>Song: {song}</button>}<button type="button" onClick={() => setPaused(true)}>Pause</button></div>
        {roam && !roam.menu && <EveBar roam={roam} paused={paused || !!phone || atlas} />}
        {roam && !roam.menu && <RoomBar touch={touch} paused={paused || !!phone || atlas} />}
        {roam && !roam.sport && !roam.menu && <div className="calls"><button type="button" className="call" onClick={() => setPhone(fresh ? "Insta" : "Places")}>{!touch && <kbd>P</kbd>}Phone<small>{hud.mode === "act" ? "" : fresh ? `${fresh} new comment${fresh > 1 ? "s" : ""}` : `${roam.memory.hearts} hearts`}</small></button>{(hud.mode === "walk" || hud.mode === "drive" || hud.mode === "train") && <button type="button" className="call snap" onClick={() => photo(true)}>{!touch && <kbd>C</kbd>}Selfie</button>}</div>}{flash > 0 && <div key={flash} className="flash" />}
        {roam?.sport instanceof Board && !roam.sport.over && <CarromBoard sport={roam.sport} touch={touch} />}{roam?.sport instanceof Dance && !roam.sport.over && <DancePad sport={roam.sport} />}{roam?.menu && <MenuCard roam={roam} />}
        {hud.meme && <MemeCard key={hud.meme.top} meme={hud.meme} own={own} />}
        {hud.talk && <p className={`talk ${hud.talk.en ? "both" : ""}`} role="status"><b>{hud.talk.who}</b><span lang={hud.talk.en ? "hi-Latn" : undefined}>{hud.talk.text}</span>{hud.talk.en && <small>{hud.talk.en}</small>}</p>}
        {hud.news && !hud.talk && !hud.big && <p className="say" role="status">{hud.news}</p>}
        {hud.lift && <div className="lift" role="group" aria-label="Lift buttons">{hud.lift.names.map((n, i) => <button key={n} type="button" className={i === hud.lift!.to && hud.lift!.to !== hud.lift!.at ? "lit" : ""} aria-pressed={i === hud.lift!.at} aria-label={i ? `Floor ${n}` : "Ground floor"} onClick={() => world.press(`floor:${i}`)}>{n}</button>)}</div>}
        {hud.big && <p className="big" role="status">{hud.big}</p>}
        {hud.meter && (story || roam) && <Meter key={hud.meter} game={story ?? roam!} kind={hud.meter} touch={touch} />}
        {hud.watch && <div className={`duel watch ${hud.watch.warn ? "warn" : ""}`}><label>{hud.watch.name}<progress value={hud.watch.value} max={100} /></label></div>}
        {hud.duel && <div className={`duel ${hud.duel.warn ? "warn" : ""}`}>{([["You", hud.duel.mine], [hud.duel.name, hud.duel.theirs]] as const).map(([n, v]) => <label key={n}>{n}<progress value={v} max={100} /></label>)}</div>}
        <div className={`acts ${hud.mode === "drive" ? "wheel" : ""} ${hud.mode === "act" ? "answers" : hud.mode === "cricket" || hud.mode === "fight" || hud.mode === "festival" || hud.mode === "brawl" || hud.mode === "sport" ? "moves" : ""}`}>
          {hud.main && <button type="button" className="act" disabled={!!hud.main.off} onPointerDown={(e) => { e.preventDefault(); world.press(hud.main!.id); }} onClick={(e) => { if (e.detail === 0) world.press(hud.main!.id); }}>{!touch && <kbd>E</kbd>}<span>{hud.main.text}{hud.main.note && !hud.main.off && <small className="means">{hud.main.note}</small>}{hud.main.off && <small>{hud.main.off}</small>}</span>{hud.push > 0 && <i style={{ width: `${hud.push * 100}%` }} />}</button>}
          {hud.other && <button type="button" className="act second" disabled={!!hud.other.off} onPointerDown={(e) => { e.preventDefault(); world.press(hud.other!.id); }} onClick={(e) => { if (e.detail === 0) world.press(hud.other!.id); }}>{!touch && <kbd>Q</kbd>}<span>{hud.other.text}{hud.other.note && <small className="means">{hud.other.note}</small>}{hud.other.off && <small>{hud.other.off}</small>}</span></button>}
        </div>
        {touch && (hud.mode === "walk" || hud.mode === "wait" || hud.mode === "scooty" || hud.mode === "drive" || hud.mode === "cricket" || hud.mode === "train" || hud.mode === "brawl" || (roam?.sport && ["rally", "slide", "balloon", "tubes"].includes(roam.sport.kind) && !roam.sport.over)) && <>{wheels ? <Pedals onMove={(x, y) => { pedals.current = { x, y, on: x !== 0 || y !== 0 || pedals.current.on }; }} /> : <Stick onMove={(x, y) => { stick.current = { x, y }; pedals.current.on = false; }} />}{hud.mode !== "cricket" && hud.mode !== "train" && hud.mode !== "brawl" && hud.mode !== "sport" && <button type="button" className={wheels ? "run fast" : "run"} aria-pressed={run} onClick={() => setRun(!run)}>{hud.mode === "scooty" || hud.mode === "drive" ? "Fast" : "Run"}</button>}</>}
      </>}
      {atlas && !over && roam && <BigMap world={world} roam={roam} onClose={shut} />}
      {phone && !over && roam && <Phone roam={roam} first={phone} news={fresh} draft={draft} onPhoto={photo} onDone={() => setDraft(null)} onClose={() => { setPhone(null); setDraft(null); }} />}
      {help && !over && <div className="over"><section className="card setup short" role="dialog" aria-label="How to play"><h2>{roam ? "Welcome home" : story?.battle || choice.drama ? story!.tale.name : "Follow the yellow dots"}</h2>{choice.drama && <p className="intro">{story!.tale.note}</p>}
        <ul className="how">{touch ? <><li><b>Stick</b>Walk</li>{!story?.battle && <li><b>Run</b>Faster, but it uses energy</li>}<li><b>Drag</b>Look around</li><li><b>Driving</b>Arrows to turn, Gas and Brake</li></> : <><li><b>Arrow keys or WASD</b>Walk</li><li><b>Shift</b>Run</li>{!story?.battle && <li><b>E</b>Take an auto, push in the train, eat</li>}<li><b>V</b>See through your own eyes</li><li><b>Mouse drag</b>Look around</li></>}</ul>
        {story?.battle ? <p>{story.battle instanceof Visarjan && story.battle.calm ? "Nobody is angry with you. Press the button, shout with everyone, and take Bappa to the sea." : story.battle instanceof Revenge ? "First the terrace: move the yellow ring to where they are going to be, and throw. Then hold the gate." : story.battle instanceof Visarjan ? "Whoever you made angry is on the beach. Keep them away from Bappa, then beat the angriest one." : "Knock them all down, then beat the leader."} {!(story.battle instanceof Visarjan && story.battle.calm) && <>{touch ? "Hit with the stick or throw from a distance." : "E hits, Q throws."} When a red ring shows around the leader, step out of it, then hit back. Three times on the ground and it is lost.</>}</p> : <>{story?.tale.stages[0].scooty && <p>On the scooty, forward is the accelerator, back is the brake, and left and right steer.</p>}{roam ? <><p>{roam.memory.day > 1 ? `Day ${roam.memory.day}. ` : ""}The whole day is yours. Stand next to anybody and say "Come with me", or call them: {touch ? "the Phone button" : "P"} opens your phone, with all places and people.</p><p>When you drive, forward is the accelerator, back is the brake, and left and right steer. {touch ? "The Song button" : "M"} plays the next song.</p></> : <p>Be at {journey.work.name} by <b>{clock(journey.deadline)}</b>. Stay off the tracks.</p>}</>}
        {garage && <fieldset className="rides"><legend>Take something from your garage?</legend>{RIDES.map((k) => <button key={k} type="button" aria-pressed={ride === k} onClick={() => setRide(k)}><b>{k ? SPECS[k].name : story?.tale.stages[0].scooty ? "The scooty" : "No, on foot"}</b></button>)}</fieldset>}
        <button type="button" className="follow" autoFocus onClick={() => { if (ride) journey.bring(ride); setHelp(false); }}>Go</button></section></div>}
      {paused && !over && <div className="over"><section className="card setup short" role="dialog" aria-label="Paused"><h2>Paused</h2><button type="button" className="follow" autoFocus onClick={() => setPaused(false)}>Keep going</button><button type="button" className="follow light" onClick={onAgain}>Start again</button><button type="button" className="follow light" onClick={onLeave}>{rescue ? "Back to the map" : saga ? "Back to the story" : "Back to the menu"}</button></section></div>}
      {over && hud && <div className="over"><section className="card setup short end" role="dialog" aria-label="Result"><MemeCard still meme={meme[won ? 0 : 1]} /><h2>{roam ? "What a day!" : story?.failed ? "Gadbad!" : story?.matter?.phase === "caught" ? "Caught!" : story?.battle?.phase === "lost" ? "Lost!" : story ? story.tale.done : won ? "You made it!" : "Half day!"}</h2>{won && <Stars n={hud.stars} />}
        <p>{roam ? `Day ${roam.memory.day - 1}: ${roam.visited.size} place${roam.visited.size === 1 ? "" : "s"}, ${roam.wins} win${roam.wins === 1 ? "" : "s"}, ${roam.memory.hearts} of 100 hearts, ${roam.memory.diary.length} of ${DIARY.length} things in the diary.` : story ? result(story) : won ? `You reached ${journey.work.name} at ${clock(journey.arrivedAt)}, ${left} min early, with ₹${hud.money} left.` : `It is ${clock(journey.deadline)} and you are not at ${journey.work.name}. The boss has marked a half day.`}</p>
        {won && hud.stars < 3 && <p className="fine">Three stars: {roam ? "ten things in the diary." : story?.battle ? `${story.battle.brawl.gate ? "never go down, and " : ""}${story.tale.third}.` : story ? `be on time everywhere, and ${story.tale.third}.` : "arrive 10 minutes early with at least ₹120 left."}</p>}
        {saga ? <button type="button" className="follow" autoFocus onClick={onWar}>Go on</button> : <>{war && won && <button type="button" className="follow" autoFocus onClick={onWar}>{rescue ? "Take Krish home" : "See the gang war map"}</button>}{!rescue && <><button type="button" className={war && won ? "follow light" : "follow"} autoFocus={!(war && won)} onClick={onAgain}>{won ? "Play again" : "Try again"}</button>{war && !won && <button type="button" className="follow light" onClick={onWar}>See the gang war map</button>}</>}{rescue && !won && <button type="button" className="follow" autoFocus onClick={onWar}>Get up again</button>}{!rescue && <>{!roam && <button type="button" className="follow light" onClick={onChange}>{story ? "Pick another day" : "Change home, work or day"}</button>}<button type="button" className="follow light" onClick={onLeave}>Back to the menu</button></>}</>}</section></div>}
    </div>
  );
}

/** Songs play only at the wheel. */
const music = (m: Hud["mode"]) => m === "drive" || m === "scooty";
let shown: Hud["meme"] = null;
/** Hands everything that can be heard to the speakers. Returns the number of hits so far. */
function listen(j: Journey, h: Hud, paused: boolean, hits: number, own: boolean) {
  const s = j instanceof Story ? j : null, m = h.mode; if (paused || m === "over") { sound.hear({ street: 0, rain: 0, engine: 0, revs: 0, train: 0, drums: 0, heart: 0 }); sound.radio(false); sound.floor(false); if (paused) sound.hush(); return hits; }
  sound.radio(music(m)); sound.floor(j instanceof Roam && j.sport?.kind === "dance" && !j.sport.over); if (h.meme !== shown) { shown = h.meme; if (shown && !own) sound.sting(shown.sting); }
  if (j.voice) { const v = j.voice; j.voice = null; if (v === h.meme?.line && own) { /* the clip has its own sound */ } else if (v === h.meme?.line) setTimeout(() => { if (!j.voice) void sound.say(v); }, 380); else void sound.say(v); } j.speaking = sound.busy; for (const n of new Set(j.noises.splice(0))) sound.play(n);
  const fight = s?.battle?.brawl ?? null, now = (fight?.hits ?? s?.matter?.hits ?? 0) + (fight?.downs ?? 0); if (now > hits) sound.play("hit");
  sound.hear({ street: m === "train" ? 0.2 : s?.indoors ? 0.3 : 1, rain: j.day === "rain" ? 1 : 0, engine: m === "scooty" || m === "drive" || m === "auto" || m === "bus" ? 1 : 0, revs: m === "scooty" || m === "drive" ? Math.min(1.4, j.pace * 0.8) : m === "auto" || m === "bus" ? 0.45 : 0, train: m === "train" ? 1 : 0, drums: m === "brawl" || m === "festival" ? 1 : 0, heart: h.watch?.warn ? 1 : 0 }); return now;
}

/** What else happened at college. */
function extras(s: Story) {
  const l = s.life!, out = [l.played && `You ${l.played === "tied" ? "tied" : l.played} the cricket match.`, l.raced && `You ${l.raced} the race.`, l.fights && `${l.fights} fight${l.fights > 1 ? "s" : ""}, and Sridhar Sir knows.`].filter(Boolean); return out.join(" ") || "No cricket, no race and no fights today.";
}

/** The bar to time a ball with. It moves on its own, faster than the rest of the screen. */
function Meter({ game, kind, touch }: { game: Story | Roam; kind: "bat" | "bowl" | "beat"; touch: boolean }) {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => { let id = 0; const draw = () => { const story = game instanceof Story ? game : null, k = story?.life?.cricket, at = game instanceof Roam ? game.sport?.meter ?? 0 : kind === "beat" ? story?.festival?.meter ?? 0 : !k ? 0 : kind === "bowl" ? k.meter : k.phase === "fly" ? Math.max(0, Math.min(1, 0.8 - k.left * 0.8)) : 0; if (mark.current) mark.current.style.left = `${at * 100}%`; id = requestAnimationFrame(draw); }; draw(); return () => cancelAnimationFrame(id); }, [game, kind]);
  return <div className="meter"><p>{game instanceof Roam ? game.sport?.kind === "gym" ? (game.sport.id === "mill" ? "Left, right, left, right. Keep the mark in the green." : "Push when the mark is in the green.") : game.sport?.kind === "waves" ? "Jump when the mark is in the green." : `Hit when the mark is in the green. ${touch ? "The stick moves" : "Left and right move"} you, and aim.` : kind === "beat" ? "Clap when the mark is in the green." : kind === "bat" ? `Hit when the mark is in the green. ${touch ? "The stick aims" : "Left and right aim"}.` : `Stop it in the green. ${touch ? "The stick moves" : "Left and right move"} the yellow ring.`}</p><div className={kind}><i ref={mark} /></div></div>;
}

/** How one of the player's own days went. */
function result(s: Story) {
  if (s.failed) return `${s.failed} It costs you some trust, and then you can try again.`; if (s.tale.words) return s.battle?.phase === "lost" ? "Three times on the ground. Step back when the red ring comes, then hit." : `You landed ${s.battle?.brawl.hits ?? 0} hits. Now see how the story ends.`; if (s.tale.drama) return `${s.inTime ? "You were on time." : "You were late, and that costs some trust."} What you said will come back to you.`;
  if (s.battle instanceof Visarjan) { const { brawl: b, calm, gang, phase } = s.battle; return phase === "lost" ? `${gang.leader} and the others stood between you and the sea.` : calm ? "Nobody came to stop you. Bappa went into the sea with drums, flowers and a lot of noise." : `You landed ${b.hits} hits, and in the end ${gang.leader} pushed the truck with you.`; }
  if (s.tale.after) return `${s.inTime ? "You were on time" : "You were late"}. ${s.tale.after}`;
  if (s.battle) { const { brawl: b, gang, phase } = s.battle, fell = b.downs ? `went down ${b.downs} time${b.downs > 1 ? "s" : ""}` : "never went down"; if (phase === "lost") return b.gate && b.gate.left <= 0 ? "They broke the gate. Hit the ones at the gate first, and soak more of them from the terrace." : `${gang.leader} was too much this time. Step back when the red ring comes, then hit.`; return s.battle instanceof Revenge ? `${s.battle.soaked} ran home wet, the gate was never under ${Math.round(b.gate!.least)}%, and you ${fell}. Raka gives up Malad. Now for the rest of Mumbai.` : `You landed ${b.hits} hits and ${fell}. ${s.battle.defend && !s.battle.rescue ? "They will think twice now." : s.battle.rescue ? "Krish wants chai." : `Your flag is up in ${gang.area}.`}`; }
  const time = s.inTime ? "You were on time" : "You were late";
  switch (s.tale.id) {
    case "college": return `${time}, and got ${s.right} of 5 answers right with Rishiraj. ${extras(s)}`;
    case "ganpati": return `${time}. You clapped on the beat ${s.festival?.claps ?? 0} of ${CLAPS} times in the aarti, ate three modaks, and danced with Krish, Anand and Vedant.`;
    case "matter": { const m = s.matter; return m?.phase === "caught" ? "The police got you before Siddhivinayak. Hold Fast on the straight roads and keep clear of the traffic." : `You landed ${m?.hits ?? 0} hits, ${m?.downs ? `went down ${m.downs} time${m.downs > 1 ? "s" : ""}` : "never went down"}, and reached Siddhivinayak before the police. Neel, Shahbuddin, Parth, Prathamesh, Prashil, Krish, Anand and Vedant are all home.`; }
    case "dogs": return `${time}. Nora and Simba brought the ball back ${s.fetched} times.`;
    case "backroad": return `Home at ${clock(s.arrivedAt)} with ${s.bumps ? `${s.bumps} bump${s.bumps > 1 ? "s" : ""}` : "no bumps"} on the way. Krish, Anand and Vedant are home too.`;
    default: return `${time}. You reached ${s.work.name} at ${clock(s.arrivedAt)} with ₹${s.money} left.`;
  }
}

function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [pos, setPos] = useState([0, 0]), id = useRef(-1);
  const move = (e: React.PointerEvent<HTMLDivElement>) => { if (e.pointerId !== id.current) return; const r = e.currentTarget.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setPos([x, y]); onMove(x, -y); };
  const end = () => { id.current = -1; setPos([0, 0]); onMove(0, 0); };
  useEffect(() => () => onMove(0, 0), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="stick" aria-label="Walk" onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><i style={{ transform: `translate(${pos[0] * 36}px, ${pos[1] * 36}px)` }} /></div>;
}

/** The floor of the college that the player is on, with the way to go. The front is at the bottom. */
function drawPlan(c: HTMLCanvasElement, j: Story) {
  const g = c.getContext("2d")!, campus = j.campus!, S = c.width, k = S / 1.24, me = campus.local(j), X = (v: number) => S / 2 + (v - Math.max(-0.6, Math.min(0.6, me.v))) * k, Y = (u: number) => S / 2 + 14 - (u - 0.11) * k, goal = j.goal;
  g.fillStyle = "#f1ebdc"; g.fillRect(0, 0, S, S); g.lineWidth = 5; g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeStyle = "#17181a";
  STOREYS[campus.floor].rooms.forEach((r, i) => { const b = box(i), x = X(b.v0), y = Y(b.u1), w = (b.v1 - b.v0) * k, h = (b.u1 - b.u0) * k; g.fillStyle = goal.floor === campus.floor && goal.room === i ? "#ffe08a" : "#ffffff"; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.fillStyle = g.strokeStyle; let size = 21; do g.font = `700 ${size--}px Mukta, sans-serif`; while (g.measureText(r.name).width > w - 8 && size > 11); g.fillText(r.name, x + w / 2, y + h / 2); });
  g.fillStyle = "#17708f"; campus.lifts.forEach((l) => g.fillRect(X(l.v - 0.055), Y(0.35), 0.11 * k, 0.13 * k)); g.fillStyle = "#fff"; g.font = "700 15px Mukta, sans-serif"; campus.lifts.forEach((l) => g.fillText("Lift", X(l.v), Y(0.285)));
  g.strokeStyle = "#cf9a00"; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < j.path.length; i += 2) { const p = campus.local({ x: j.path[i], z: j.path[i + 1] }); if (i) g.lineTo(X(p.v), Y(p.u)); else g.moveTo(X(p.v), Y(p.u)); } g.stroke();
  g.fillStyle = "#17181a"; g.fillRect(0, S - 40, S, 40); g.fillStyle = "#ffc917"; g.font = "700 24px Mukta, sans-serif"; g.fillText(STOREYS[campus.floor].name, S / 2, S - 18); g.textBaseline = "alphabetic";
  const a = Math.PI / 2 + campus.ground.out - j.heading; g.save(); g.translate(X(me.v), Y(me.u)); g.rotate(-a); g.fillStyle = "#cf1f2b"; g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 10); g.lineTo(-6, 0); g.lineTo(-11, -10); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/** Roads, tracks and stations around the player. North is up. */
function drawMap(c: HTMLCanvasElement, world: World, j: Journey, marks: ReturnType<typeof marksOf>) {
  if (j instanceof Story && j.indoors) { drawPlan(c, j); return; }
  drawCity(c, world, j, { x: j.x, z: j.z, k: c.width / (j.mode === "train" ? 60 : 16) }, marks, true);
}
