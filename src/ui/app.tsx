import { FIRST, GANGS, gangOf, HOME_AREA, OURS } from "../data/gangs";
import { TALES, type Tale } from "../data/my-life";
import { Story } from "../game/story";
import { after, attacker, battleFor, battleTale, newWar, rescueTale, readWar, standing, won as hasWon, writeWar, type War } from "../game/war";
import type { Turf } from "../scene/world";
import { newNight } from "../game/detective";
import { cameras, surroundings, type Atlas } from "../game/mystery";
import type { Night } from "../game/night";
import { EVENING, Recording, type Tape } from "../game/recording";
import { PLACES } from "../data/my-life";
import { Detective } from "./detective";
import { DramaPanel } from "./drama";
import { sound } from "./sound";
import { chapter, newDrama, readDrama, readSeen, settle as settleDrama, writeDrama, type Chapter, type Drama, type DramaId } from "../game/drama";
import { StoryPanel } from "./story";
import { answer, cards, holder, newSaga, readEndings, readSaga, rideTo, lateFight, settle, sleep, team, writeEnding, writeSaga, type Card, type Saga } from "../game/saga";
import { Missions, Opening, type Item } from "./title";
import { WarRoom } from "./war-room";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { unpack, type City } from "../sim/city";
import type { FromWorker, ToWorker } from "../sim/messages";
import { seatSights, type Seat } from "../data/sights";
import { place as project } from "../sim/scenarios";
import type { Journey } from "../game/journey";
import type { Closures, Totals } from "../sim/simulation";
import type { Place, World } from "../scene/world";
import { clock, normalAt } from "./normal";
import { life } from "./life";
import { Invite } from "./friends";
import { room } from "./room";
import { Game, GameSetup, type Choice } from "./play";
import { progress, TROUBLE } from "./trouble";

const OPEN_CITY: Closures = { incidents: [], stations: [], lines: [], floods: [], roads: [] };
const SPEEDS = [{ label: "Slow", rate: 12 }, { label: "Normal", rate: 45 }, { label: "Fast", rate: 200 }];
const START_AT = 8.6 * 3600;
/** Where the gang war is kept. */
const keep = () => { try { return localStorage; } catch { return null; } };
/** The area a day is about. */
const areaOf = (tale: string) => (tale === "matter" ? FIRST : tale === "revenge" ? HOME_AREA : tale.startsWith("war:") ? tale.slice(4) : null);
const turfs = (w: War, picked: string): Turf[] => GANGS.map((g) => { const s = standing(w, g.id), own = w.own.includes(g.id); return { id: g.id, name: g.area, parts: g.parts, colour: own ? OURS.colour : g.colour, note: s === "own" ? "Yours" : s === "attacked" ? "Under attack!" : g.leader, look: `${s} ${own ? "ours" : ""} ${g.id === picked ? "picked" : ""}` }; });
const seed = () => 1 + Math.floor(Math.random() * 999999);
const freshSaga = () => newSaga(1 + Math.floor(Math.random() * 999999));
/** The map in the days before visarjan: what is yours, who is angry and who is a friend. */
const standings = (s: Saga): Turf[] => GANGS.map((g) => { const own = s.own.includes(g.id), hit = s.attack?.area === g.id, now = gangOf(holder(s, g.id)), a = s.anger[now.id] ?? 0; return { id: g.id, name: g.area, parts: g.parts, colour: own ? OURS.colour : now.colour, note: hit ? "Under attack!" : own ? "Yours" : s.guests.includes(now.id) ? "Friend" : a >= 2 ? `${now.leader} is angry` : now.leader, look: hit ? "attacked" : own ? "own ours" : "open" }; });
/** How hard the next search for Krish is. */
const nextLevel = () => { try { return Math.max(1, Math.min(5, Number(keep()?.getItem("missing:level")) || 1)); } catch { return 1; } };
type Wind = { done: number; time: number; to: number };

/** Straight alpha: the edges of hair are cut out, not blended. */
const picture = (b: Blob) => createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
export function App() {
  const stage = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), world = useRef<World | null>(null), worker = useRef<Worker | null>(null);
  const [city, setCity] = useState<City | null>(null), [areas, setAreas] = useState<string[]>([]), [trainLines, setTrainLines] = useState<number[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [closures, setClosures] = useState<Closures>(OPEN_CITY);
  const [speed, setSpeed] = useState(1), [playing, setPlaying] = useState(true), [wind, setWind] = useState<Wind | null>({ done: 0, time: 5 * 3600, to: START_AT }), [failed, setFailed] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [war, setWar] = useState<War>(() => readWar(keep())), [warOpen, setWarOpen] = useState(false), [picked, setPicked] = useState<string>(HOME_AREA), [warNews, setWarNews] = useState(""), night = useRef(false), warRef = useRef(false);
  const [hunt, setHunt] = useState(false), [night0, setNight0] = useState<{ night: Night; world: World; /** The one of the ten days. */ story: boolean } | null>(null), ours = useRef(false), replay = useRef(false), tapes = useRef<{ tape: Recording; atlas: Atlas; areas: string[] } | null>(null), hear = useRef<((kind: "station" | "sight" | "mark" | "train", id: number | string) => void) | null>(null), makeNight = useRef<(r: Recording) => void>(() => {}), lines = useRef<((t: Tape) => void) | null>(null);
  const [setup, setSetup] = useState<"" | "life" | "trip">(""), [home, setHome] = useState(true), [opening, setOpening] = useState(true), [invited, setInvited] = useState(!!room.invite), [choice, setChoice] = useState<Choice | null>(null), [game, setGame] = useState<{ journey: Journey; world: World; run: number } | null>(null);
  const [saga, setSaga] = useState<Saga | null>(() => readSaga(keep())), [diary, setDiary] = useState(false), [endings, setEndings] = useState(() => readEndings(keep())), riding = useRef(false), started = useRef<Story | null>(null);
  /** The stories in chapters, and the one that is open. */
  const [dramas, setDramas] = useState<Record<DramaId, Drama | null>>(() => ({ undercover: readDrama(keep(), "undercover"), crore: readDrama(keep(), "crore") })), [drama, setDrama] = useState<DramaId | null>(null);
  const pickTurf = useRef<(id: string) => void>(() => {}); useEffect(() => { pickTurf.current = (id) => { if (diary) { world.current?.showTurf(id, 1.4); return; } setPicked(id); world.current?.setWar(turfs(war, id)); }; }, [war, diary]);
  const run = useRef(0);

  const tell = useCallback((m: ToWorker, transfer: Transferable[] = []) => worker.current?.postMessage(m, transfer), []);
  const change = useCallback((edit: (c: Closures) => Closures) => setClosures(edit), []);

  // Start: load the map, draw it, then let the simulation run from 5 am to the morning rush.
  useEffect(() => {
    let gone = false; const w = new Worker(new URL("../sim/worker.ts", import.meta.url), { type: "module" }); worker.current = w;
    w.onmessage = ({ data: m }: MessageEvent<FromWorker>) => {
      if (gone) return;
      switch (m.type) {
        case "ready": setAreas(m.areas); setTrainLines(m.trainLines); world.current?.start(m.people, m.trainLines); break;
        case "progress": setWind((old) => (old ? { ...old, done: m.done, time: m.time } : old)); break;
        case "tape": if (m.run === run.current) lines.current?.(m.tape); break;
        case "frame": {
          const give = (f: typeof m.frame) => w.postMessage({ type: "frame", frame: f } satisfies ToWorker, [f.xz.buffer, f.angle.buffer, f.kind.buffer, f.trains.buffer]);
          if (m.run !== run.current || (replay.current && !m.totals)) { give(m.frame); break; } if (replay.current) { give(m.frame); setTotals(m.totals); setWind(null); break; }
          const used = world.current?.frame(m.frame); world.current?.setTime(m.frame.time);
          world.current?.setScenes(m.scenes, (s) => [TROUBLE[s.kind].name, progress(s)]);
          const over = m.scenes.filter((s) => s.phase === "over");
          if (over.length) change((c) => (c.incidents.some((i) => over.some((s) => s.id === i.id)) ? { ...c, incidents: c.incidents.filter((i) => !over.some((s) => s.id === i.id)) } : c));
          if (m.totals) { setTotals(m.totals); setWind(null); }
          if (m.queues) { world.current?.setQueues(m.queues); }
          if (m.roads) world.current?.setRoads(m.roads);
          if (used) give(used);
        }
      }
    };
    w.onerror = () => setFailed("The simulation stopped working. Reload the page to start again.");
    (async () => {
      try {
        const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; };
        const [map, blocks, trees, local, scene, folk, skins] = await Promise.all([get("/city.json").then((r) => r.json() as Promise<City>), get("/buildings.bin").then((r) => r.arrayBuffer()), get("/trees.bin").then((r) => r.arrayBuffer()), get("/places.json").then((r) => r.json() as Promise<Place[]>), import("../scene/world"), get("/people.bin").then((r) => r.arrayBuffer()), get("/people.webp").then((r) => r.blob()).then(picture)]);
        if (gone) return;
        scene.loadPeople(folk, skins); const found = seatSights(map, project);
        try {
          world.current = new scene.World(stage.current!, overlay.current!, map, unpack(blocks, 7), unpack(trees, 3), found, {
            person: () => {}, train: (t) => hear.current?.("train", t), station: (i) => hear.current?.("station", i), put: () => {}, place: () => {}, sight: (s) => hear.current?.("sight", s.name), mark: (id) => hear.current?.("mark", id), turf: (id) => pickTurf.current(id),
          });
          world.current.setPlaces(local);
        } catch { setFailed("This page needs 3D graphics (WebGL), and this browser could not start them."); return; }
        setPlaces(local); setSeats(found); setCity(map); tell({ type: "start", city: map, at: START_AT });
      } catch { if (!gone) setFailed("The map did not load. Check your connection and reload the page."); }
    })();
    return () => { gone = true; w.terminate(); world.current?.dispose(); world.current = null; };
  }, [tell, change]);

  useEffect(() => { if (city) { tell({ type: "close", closures }); world.current?.setClosures(closures); } }, [closures, city, tell]);
  useEffect(() => { if (city && !choice) tell({ type: "speed", speed: playing && !hunt ? SPEEDS[speed].rate : 0 }); }, [speed, playing, city, choice, hunt, tell]);
  const front = home && !choice;
  useEffect(() => {
    const fit = () => world.current?.setInset(warOpen || hunt || diary || drama ? (window.innerWidth >= 900 ? { left: 0, right: hunt ? 410 : 360, top: 0, bottom: 0 } : { left: 0, right: 0, top: 50, bottom: 0 }) : window.innerWidth >= 900 ? { left: 300, right: 300, top: 0, bottom: 100 } : { left: 0, right: 0, top: 50, bottom: 0 });
    fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, [city, warOpen, hunt, diary, drama]);

  const time = totals?.time ?? START_AT, usual = useMemo(() => normalAt(time), [time]);
  const list = useMemo(() => (totals ? areas.map((name, index) => ({ name, index, count: totals.areas[index], extra: Math.round(totals.areas[index] - usual.areas[index]) })).sort((a, b) => b.count - a.count) : []), [totals, areas, usual]);
  useEffect(() => { if (totals && !replay.current) world.current?.setStuck(list.filter((a) => a.count >= 25).slice(0, 5), totals.areas.map((n) => Math.max(0, (n - 20) / 190))); }, [list, totals]);

  // The picture behind the first screen follows the line that is chosen.
  useEffect(() => { world.current?.cover(front); }, [front, city]);
  const start = useCallback(() => setOpening(false), []);

  /** The game always starts at half past eight on a fresh day. */
  const begin = (c: Choice) => {
    const w = world.current; if (!w) return; if (!c.rescue) { setHunt(false); setNight0(null); } replay.current = false; w.setWar(null); setWarOpen(false); setDiary(false); setDrama(null); w.play(null); setGame(null); w.setPlace(null); setSetup(""); setHome(false); setChoice(c); started.current = null;
    const j = c.villa ? w.makeRoam(life.read()) : c.tale ? w.makeStory(c.tale) : w.makeJourney(c.home, c.work, c.day), from = j.time, shut = { ...OPEN_CITY, roads: j.trouble.roads ?? [], floods: j.trouble.floods, incidents: j.trouble.incidents }; setClosures(shut); setWind({ done: 0, time: 5 * 3600, to: from });
    tell({ type: "speed", speed: 0 }); tell({ type: "jump", run: ++run.current, to: from, closures: shut, quick: from > 12 * 3600 }); if (c.saga && j instanceof Story) started.current = j; if (j instanceof Story && j.battle && !c.rescue && !c.saga) { const id = areaOf(c.tale!.id)!; j.last = !hasWon(war) && hasWon(after(war, id, true).war); } setGame({ journey: j, world: w, run: run.current });
  };
  /** Shows the city in the colours of the gangs. from is how it looked before the last fight. */
  const showWar = (w: War, id: string) => { setPicked(id); world.current?.setWar(turfs(w, id)); };
  const openWar = (id?: string) => { setSetup(""); setHome(false); setWarOpen(true); world.current?.setPlace(null); const next = id ?? GANGS.find((g) => standing(war, g.id) === "attacked")?.id ?? GANGS.find((g) => standing(war, g.id) === "open")?.id ?? HOME_AREA; showWar(war, next); world.current?.showTurf(null); };
  const closeWar = () => { world.current?.setWar(null); setWarOpen(false); setWarNews(""); goHome(); };
  /** Back to the first screen. If the clock was moved, the city gets a new morning behind it. */
  const goHome = () => { setHome(true); setPlaying(true); if (night.current) morning(); };
  const inviting = invited && !!city && trainLines.length > 0 && !failed;
  const playItem = (i: Item) => { if (i === "villa") { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", villa: true }); } else if (i === "undercover" || i === "crore") openDrama(i); else if (i === "story") openDiary(); else if (i === "war") openWar(); else if (i === "krish") startHunt(); else setSetup(i); };
  /** Most of an evening is skipped, so the city starts a new day after it. */
  const morning = () => { night.current = false; setWind({ done: 0, time: 5 * 3600, to: 8.7 * 3600 }); tell({ type: "jump", run: ++run.current, to: 8.7 * 3600, closures: OPEN_CITY }); world.current?.overview(); };
  const fight = (id: string) => { const b = battleFor(war, id), z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", war: true, tale: "tale" in b ? TALES.find((t) => t.id === b.tale)! : battleTale(id, b.defend, attacker(war, id).id) }); };
  // ---- The stories in chapters ------------------------------------------------------------------------------------
  const openDrama = (id: DramaId, s = dramas[id] ?? newDrama(id, seed())) => {
    sound.wake(); setSetup(""); setHome(false); setDrama(id); writeDrama(keep(), s); setDramas((d) => ({ ...d, [id]: s })); world.current?.setWar(null);
    const c = chapter(s), to = c?.tale.stages.at(-1)!.to, at = PLACES[to ?? "goregaon"] ?? gangOf(to!.slice(5)), [x, z] = project(at.lon, at.lat); world.current?.setPlace([c?.name ?? "Goregaon", x, z, 0, 0, 0, 0]);
  };
  const closeDrama = () => { sound.hush(); world.current?.setPlace(null, false); setDrama(null); goHome(); };
  const playDrama = (id: DramaId, c: Chapter) => { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", saga: c.id, drama: id, tale: c.tale }); };
  // ---- The ten days ------------------------------------------------------------------------------------------------
  const put10 = (s: Saga) => { writeSaga(keep(), s); setSaga(s); if (s.end) { writeEnding(keep(), s.end); setEndings(readEndings(keep())); } world.current?.setWar(standings(s)); };
  const openDiary = (s = saga ?? freshSaga()) => { setSetup(""); setHome(false); setDiary(true); world.current?.setPlace(null); put10(s); world.current?.showTurf(null); };
  const closeDiary = () => { world.current?.setWar(null); setDiary(false); goHome(); };
  const trip10 = (id: string, tale: Tale) => { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", saga: id, tale }); };
  const play10 = (c: Card) => { if (!saga) return; if (c.id === "hunt") { startHunt(true); return; } const ride = c.id.startsWith("fight:") ? rideTo(saga, c.id.slice(6)) : null; riding.current = !!ride; trip10(c.id, ride ?? c.tale!); };
  /** After a part of the story: back to the panel, or on to the fight at the end of a ride. */
  const goOn = () => {
    if (choice?.drama) { const id = choice.drama, s = dramas[id], g = started.current; world.current?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); setPlaying(true); setSpeed(1); night.current = true; if (s) openDrama(id, g && g.mode === "over" ? settleDrama(s, { won: !g.late, onTime: g.inTime, clean: g.clean, money: g.money, choices: g.choices, failed: g.failed }) : s); return; }
    if (!saga) return; const j = started.current, id = choice?.saga ?? ""; if (riding.current && j) { riding.current = false; trip10(id, j.inTime ? cards(saga).find((c) => c.id === id)!.tale! : lateFight(saga, id)); return; }
    const w = world.current; w?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); setPlaying(true); setSpeed(1); night.current = true;
    openDiary(settle(saga, id, j && j.mode === "over" ? { won: !j.late, stars: j.stars, money: j.money, onTime: j.inTime } : null));
  };
  /** Leaves a part before its end. Nothing has happened yet. */
  const putDown = () => { world.current?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); setPlaying(true); setSpeed(1); night.current = true; riding.current = false; if (choice?.drama) openDrama(choice.drama); else openDiary(); };

  /** Records the evening, and then makes up a night in it. */
  const startHunt = (story = false) => {
    ours.current = story;
    const w = world.current; if (!w || !city) return; setSetup(""); setHome(false); setWarOpen(false); setDiary(false); w.setWar(null); w.play(null); setGame(null); setChoice(null); w.setPlace(null); setClosures(OPEN_CITY); setNight0(null); setHunt(true); replay.current = true;
    if (tapes.current) { makeNight.current(tapes.current.tape); return; }
    setWind({ done: 0, time: 17 * 3600, to: EVENING.to }); tell({ type: "speed", speed: 0 }); tell({ type: "jump", run: ++run.current, to: EVENING.to, closures: OPEN_CITY, quick: true, record: true });
  };
  useEffect(() => {
    makeNight.current = (tape) => { if (!city) return; const home = PLACES.goregaon, far = PLACES.college, [x, z] = project(home.lon, home.lat), [cx, cz] = project(far.lon, far.lat); tapes.current ??= { tape, areas, atlas: { city, cams: cameras(city, seats, places, areas), places, home: { x, z }, hears: surroundings(city, places, seats) } }; setNight0({ world: world.current!, story: ours.current, night: ours.current && saga?.taken ? newNight(saga.seed + saga.day, saga.day < 7 ? 2 : 4, tapes.current.atlas, tape, areas, { x: cx, z: cz }, { culprit: saga.taken, ours: saga.own.flatMap((id) => gangOf(id).parts), without: ["Anand", "Vedant", "Rishiraj"].filter((n) => !team(saga).includes(n)), noDogs: !saga.hearts.dogs }) : newNight(1 + Math.floor(Math.random() * 99999), nextLevel(), tapes.current.atlas, tape, areas, { x: cx, z: cz }) }); };
    lines.current = (t) => makeNight.current(new Recording(city!, trainLines, t));
  }, [city, seats, places, areas, trainLines, saga]);
  /** Krish is home, or in a bus from Pune. */
  const huntOver = () => { const n = night0?.night; hear.current = null; setHunt(false); setNight0(null); replay.current = false; setPlaying(true); setSpeed(1); night.current = true; if (saga && n) openDiary(n.phase === "home" || n.phase === "late" ? settle(saga, "hunt", { won: n.phase === "home", stars: n.stars, money: 0, onTime: true }) : saga); };
  const endHunt = () => { hear.current = null; setHunt(false); setNight0(null); replay.current = false; setPlaying(true); setSpeed(1); night.current = true; goHome(); };
  const rescue = (area: string, against: string) => { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", rescue: night0?.night.now ?? 1, tale: night0?.story && saga ? { ...rescueTale(area, against), team: team(saga) } : rescueTale(area, against) }); };
  /** From the fight back to the night. */
  const backToNight = () => { const w = world.current; w?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); replay.current = true; };
  const over = (victory: boolean) => {
    if (choice?.saga) return;
    if (choice?.rescue && night0) { night0.night.fought(victory); if (victory && !night0.story) try { keep()?.setItem("missing:level", String(Math.min(5, night0.night.mystery.level + 1))); } catch { /* private window */ } return; } const id = areaOf(choice?.tale?.id ?? ""); if (!id) return; const r = after(war, id, victory); writeWar(keep(), r.war); setWar(r.war); setWarNews(r.news); };
  /** From the end of a fight to the map. The area changes its colour while you watch. */
  const backToWar = () => {
    const id = areaOf(choice?.tale?.id ?? "") ?? HOME_AREA, w = world.current; w?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); setPlaying(true); setSpeed(1); night.current = true; setWarOpen(true); const goal = id === HOME_AREA && war.own.length === 2 ? FIRST : id; setPicked(goal);
    const before = { ...war, own: war.own.filter((x) => x !== goal || goal === HOME_AREA) }; w?.setWar(turfs(warNews ? before : war, goal)); w?.showTurf(goal, 1.8);
    setTimeout(() => { if (world.current === w) w?.setWar(turfs(war, goal)); }, 1900); setTimeout(() => { if (world.current === w && warRef.current) w?.showTurf(null, 2.6); }, 4600);
  };
  useEffect(() => { warRef.current = warOpen; }, [warOpen]);
  const leave = () => { setWarNews(""); world.current?.play(null); setGame(null); setChoice(null); setClosures(OPEN_CITY); setSpeed(1); night.current = true; goHome(); };

  return (
    <div className={`app ${front ? "fronted" : ""} ${choice ? "gaming" : ""} ${warOpen || diary || drama ? "warring" : ""} ${hunt && !choice ? "warring hunting" : ""}`}>
      <div className="stage" ref={stage} /><div className="labels" ref={overlay} />
      <header className="sign"><div><span lang="mr">मुंबई</span><h1>Mumbai City Twin</h1></div>{(!hunt || wind) && <time>{clock(wind ? wind.time : time)}</time>}</header>
      {front && inviting && <Invite onJoin={() => { setInvited(false); setOpening(false); playItem("villa"); }} onClose={() => { room.refuse(); setInvited(false); }} />}
      {front && !inviting && (opening ? <Opening ready={!!city && trainLines.length > 0 && !failed} done={wind?.done ?? 0} onStart={start} /> : <Missions dramas={dramas} saga={saga} war={war} level={nextLevel()} onPlay={playItem} onBack={() => setOpening(true)} />)}
      {setup && city && <GameSetup key={setup} trip={setup === "trip"} city={city} places={places} areas={areas} seats={seats} first={choice} onStart={begin} onClose={() => setSetup("")} />}
      {choice && game && !wind && <Game key={game.run} world={game.world} journey={game.journey} choice={choice} tell={tell} onTrouble={(incidents) => change((c) => ({ ...c, incidents: [...c.incidents, ...incidents] }))} onOver={over} onWar={choice.saga ? goOn : choice.rescue ? backToNight : backToWar} onAgain={() => { if (choice.war) { const id = areaOf(choice.tale!.id)!; if (standing(war, id) !== "own") { fight(id); return; } } begin(choice); }} onChange={() => { const next = choice.tale ? "life" : "trip"; leave(); setSetup(next); }} onLeave={choice.saga ? putDown : choice.rescue ? backToNight : leave} />}

      {city && drama && dramas[drama] && !choice && <DramaPanel story={dramas[drama]} seen={readSeen(keep(), drama)} onPlay={(c) => playDrama(drama, c)} onNew={() => openDrama(drama, newDrama(drama, seed()))} onClose={closeDrama} />}
      {city && diary && saga && !choice && <StoryPanel saga={saga} seen={endings} onPlay={play10} onRest={() => put10(settle(saga, "rest", null))} onAnswer={(yes) => put10(answer(saga, yes))} onSleep={(bed) => put10(sleep(saga, bed))} onNew={() => openDiary(freshSaga())} onClose={closeDiary} />}
      {city && warOpen && !choice && <WarRoom war={war} picked={picked} news={warNews} onPick={(id) => { showWar(war, id); world.current?.showTurf(id, 1.4); }} onFight={fight} onReset={() => { const w = newWar(); writeWar(keep(), w); setWar(w); setWarNews(""); showWar(w, FIRST); world.current?.showTurf(null); }} onClose={closeWar} />}

      {city && hunt && night0 && !choice && !wind && <Detective key={night0.night.mystery.seed} night={night0.night} world={night0.world} city={city} places={places} areas={areas} seats={seats} listen={(f) => { hear.current = f; }} onFight={rescue} story={night0.story} onAgain={() => startHunt()} onClose={night0.story ? huntOver : endHunt} />}

      {((wind && !front && !diary && !drama && !warOpen) || failed) && <div className="wait" role="status">{failed ? <p>{failed}</p> : <><p>{totals ? hunt && !choice ? `Recording 30,000 people, ${clock(wind!.time)}` : `Running the city to ${clock(wind!.to)}` : city ? "30,000 people are leaving home" : "Laying out the city"}</p><progress value={wind!.done} max={1} /></>}</div>}
      <p className="credit">Map: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://github.com/datameet">DataMeet</a>. Simulated people, not live data.</p>
    </div>
  );
}

