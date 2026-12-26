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
import type { Around, FromWorker, Person, ToWorker } from "../sim/messages";
import { CROWD, seatSights, type Seat } from "../data/sights";
import { place as project, SCENARIOS } from "../sim/scenarios";
import type { Journey } from "../game/journey";
import type { Closures, Crowd, IncidentKind, Plan, Scene, Totals } from "../sim/simulation";
import type { Place, Tool, World } from "../scene/world";
import { clock, count, normalAt, SLOTS, slotOf } from "./normal";
import { Cross, PersonCard } from "./person-card";
import { asPlace, PlaceCard, Search } from "./places";
import { Timeline } from "./timeline";
import { TripCard } from "./trip";
import { life } from "./life";
import { Invite } from "./friends";
import { room } from "./room";
import { Game, GameSetup, type Choice } from "./play";
import { ICONS, KINDS, progress, title, TROUBLE } from "./trouble";

const OPEN_CITY: Closures = { incidents: [], stations: [], lines: [], floods: [], roads: [] };
const SPEEDS = [{ label: "Slow", rate: 12 }, { label: "Normal", rate: 45 }, { label: "Fast", rate: 200 }];
const START_AT = 8.6 * 3600;
const NEAR = 8; // how far "here" reaches around a chosen place: 800 m
/** The best-known local name close to a point. */
const nameOf = (places: Place[], x: number, z: number) => { let best = "", least = Infinity; for (const p of places) { const d = Math.hypot(p[1] - x, p[2] - z); if (d < least) { least = d; best = p[0]; } } return least < 15 ? best : undefined; };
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

export function App() {
  const stage = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), world = useRef<World | null>(null), worker = useRef<Worker | null>(null);
  const [city, setCity] = useState<City | null>(null), [areas, setAreas] = useState<string[]>([]), [trainLines, setTrainLines] = useState<number[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null), [today, setToday] = useState<(number | null)[]>(() => Array(SLOTS).fill(null)), [queues, setQueues] = useState<number[]>([]);
  const [closures, setClosures] = useState<Closures>(OPEN_CITY), [tool, setTool] = useState<Tool>("look"), [station, setStation] = useState<number | null>(null), [person, setPerson] = useState<Person | null>(null);
  const [speed, setSpeed] = useState(1), [playing, setPlaying] = useState(true), [wind, setWind] = useState<Wind | null>({ done: 0, time: 5 * 3600, to: START_AT }), [failed, setFailed] = useState(""), [tab, setTab] = useState<"change" | "stuck">("change");
  const [places, setPlaces] = useState<Place[]>([]), [spot, setSpot] = useState<Place | null>(null), [around, setAround] = useState<Around | null>(null), [scenes, setScenes] = useState<Scene[]>([]), [news, setNews] = useState("");
  const [seats, setSeats] = useState<Seat[]>([]), [crowds, setCrowds] = useState<Crowd[]>([]), [asking, setAsking] = useState(false), [trip, setTrip] = useState<{ from: string; plan: Plan | null; first: Plan | null } | null>(null), [reaching, setReaching] = useState(""), [browse, setBrowse] = useState<"" | "sights" | "colleges">(""), [tour, setTour] = useState(-1);
  const [war, setWar] = useState<War>(() => readWar(keep())), [warOpen, setWarOpen] = useState(false), [picked, setPicked] = useState<string>(HOME_AREA), [warNews, setWarNews] = useState(""), night = useRef(false), warRef = useRef(false);
  const [hunt, setHunt] = useState(false), [night0, setNight0] = useState<{ night: Night; world: World; /** The one of the ten days. */ story: boolean } | null>(null), ours = useRef(false), replay = useRef(false), tapes = useRef<{ tape: Recording; atlas: Atlas; areas: string[] } | null>(null), hear = useRef<((kind: "station" | "sight" | "mark" | "train", id: number | string) => void) | null>(null), makeNight = useRef<(r: Recording) => void>(() => {}), lines = useRef<((t: Tape) => void) | null>(null);
  const [setup, setSetup] = useState<"" | "life" | "trip">(""), [home, setHome] = useState(true), [opening, setOpening] = useState(true), [invited, setInvited] = useState(!!room.invite), [choice, setChoice] = useState<Choice | null>(null), [game, setGame] = useState<{ journey: Journey; world: World; run: number } | null>(null);
  const [saga, setSaga] = useState<Saga | null>(() => readSaga(keep())), [diary, setDiary] = useState(false), [endings, setEndings] = useState(() => readEndings(keep())), riding = useRef(false), started = useRef<Story | null>(null);
  const way = useRef<"transit" | "drive">("transit"), reachOn = useRef(false);
  const side = useRef<HTMLElement>(null), changes = useRef<HTMLElement>(null), known = useRef<Place[]>([]), goTo = useRef(-1), followed = person?.id;
  useEffect(() => { if (followed !== undefined || spot) side.current?.scrollTo({ top: 0 }); }, [followed, spot]);
  useEffect(() => { changes.current?.scrollTo({ top: 0 }); }, [closures]);
  useEffect(() => { if (!news) return; const t = setTimeout(() => setNews(""), 8000); return () => clearTimeout(t); }, [news]);
  /** The stories in chapters, and the one that is open. */
  const [dramas, setDramas] = useState<Record<DramaId, Drama | null>>(() => ({ undercover: readDrama(keep(), "undercover"), crore: readDrama(keep(), "crore") })), [drama, setDrama] = useState<DramaId | null>(null);
  const pickTurf = useRef<(id: string) => void>(() => {}); useEffect(() => { pickTurf.current = (id) => { if (diary) { world.current?.showTurf(id, 1.4); return; } setPicked(id); world.current?.setWar(turfs(war, id)); }; }, [war, diary]);
  const floodId = useRef(100), run = useRef(0);

  const tell = useCallback((m: ToWorker, transfer: Transferable[] = []) => worker.current?.postMessage(m, transfer), []);
  const change = useCallback((edit: (c: Closures) => Closures) => setClosures(edit), []);

  const put = useCallback((kind: IncidentKind | "flood", x: number, z: number, road: number) => {
    const id = ++floodId.current;
    if (kind === "flood") change((c) => ({ ...c, floods: [...c.floods, { id, x, z, r: 5 }] }));
    else change((c) => ({ ...c, incidents: [...c.incidents.filter((i) => road < 0 || i.road !== road), { id, kind, x, z, road, name: nameOf(known.current, x, z) }] }));
    if (kind === "breakdown" || kind === "march") goTo.current = id; else world.current?.closer(x, z);
    setTool("look"); setPlaying(true); if (kind !== "flood" && kind !== "roadworks") setSpeed(0); // slow enough to watch
  }, [change]);
  /** Puts away directions and the travel time map. */
  const tidy = useCallback(() => { setAsking(false); setTrip(null); setReaching(""); reachOn.current = false; way.current = "transit"; tell({ type: "plan", trip: null }); tell({ type: "reach", to: null }); world.current?.setTrip([]); world.current?.setReach(null); }, [tell]);
  const choose = useCallback((p: Place, fly: boolean) => { tell({ type: "follow", id: -1 }); tidy(); setBrowse(""); setSpot(p); setAround(null); setTab("stuck"); world.current?.setPlace(p, fly); if (!fly) world.current?.closer(p[1], p[2]); }, [tell, tidy]);
  const visit = useCallback((s: Seat, fly = true) => { choose(asPlace(s.name, s.x, s.z, known.current), false); if (fly) world.current?.flyTo(s.x, s.z, s.kind === "stadium" ? 9 : 6.5, 2.2); }, [choose]);

  // Start: load the map, draw it, then let the simulation run from 5 am to the morning rush.
  useEffect(() => {
    let gone = false; const w = new Worker(new URL("../sim/worker.ts", import.meta.url), { type: "module" }); worker.current = w;
    const mark = (t: Totals) => setToday((old) => { const next = old.slice(), i = slotOf(t.time); for (let k = i + 1; k < next.length; k++) next[k] = null; next[i] = t.stuck; return next; });
    w.onmessage = ({ data: m }: MessageEvent<FromWorker>) => {
      if (gone) return;
      switch (m.type) {
        case "ready": setAreas(m.areas); setTrainLines(m.trainLines); world.current?.start(m.people, m.trainLines); break;
        case "progress": setWind((old) => (old ? { ...old, done: m.done, time: m.time } : old)); break;
        case "plan": setTrip((old) => (old ? { ...old, plan: m.plan, first: old.first ?? m.plan } : old)); world.current?.setTrip(m.plan[way.current]?.legs ?? []); break;
        case "reach": if (reachOn.current) world.current?.setReach(m.minutes); break;
        case "full": setNews("Too many people are out already. Send another crowd home first."); break;
        case "around": setAround(m.around); break;
        case "mark": mark(m.totals); break;
        case "person": setPerson(m.person); world.current?.setPerson(m.person); break;
        case "tape": if (m.run === run.current) lines.current?.(m.tape); break;
        case "frame": {
          const give = (f: typeof m.frame) => w.postMessage({ type: "frame", frame: f } satisfies ToWorker, [f.xz.buffer, f.angle.buffer, f.kind.buffer, f.trains.buffer]);
          if (m.run !== run.current || (replay.current && !m.totals)) { give(m.frame); break; } if (replay.current) { give(m.frame); setTotals(m.totals); setWind(null); break; }
          const used = world.current?.frame(m.frame); world.current?.setTime(m.frame.time);
          world.current?.setScenes(m.scenes, (s) => [TROUBLE[s.kind].name, progress(s)]);
          const target = m.scenes.find((s) => s.id === goTo.current); if (target) { goTo.current = -1; world.current?.closer(target.x, target.z); }
          if (m.totals) setScenes(m.scenes);
          if (m.crowds) setCrowds(m.crowds);
          const over = m.scenes.filter((s) => s.phase === "over");
          if (over.length) { setNews(over.map((s) => `${TROUBLE[s.kind].name} over after ${Math.max(1, Math.round(s.age))} min`).join(". ")); change((c) => (c.incidents.some((i) => over.some((s) => s.id === i.id)) ? { ...c, incidents: c.incidents.filter((i) => !over.some((s) => s.id === i.id)) } : c)); }
          if (m.totals) { setTotals(m.totals); mark(m.totals); setWind(null); }
          if (m.queues) { setQueues(m.queues); world.current?.setQueues(m.queues); }
          if (m.roads) world.current?.setRoads(m.roads);
          if (used) give(used);
        }
      }
    };
    w.onerror = () => setFailed("The simulation stopped working. Reload the page to start again.");
    (async () => {
      try {
        const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; };
        const [map, blocks, trees, local, scene] = await Promise.all([get("/city.json").then((r) => r.json() as Promise<City>), get("/buildings.bin").then((r) => r.arrayBuffer()), get("/trees.bin").then((r) => r.arrayBuffer()), get("/places.json").then((r) => r.json() as Promise<Place[]>), import("../scene/world")]);
        if (gone) return;
        const found = seatSights(map, project);
        try {
          world.current = new scene.World(stage.current!, overlay.current!, map, unpack(blocks, 7), unpack(trees, 3), found, {
            person: (id) => { if (!replay.current) tell({ type: "follow", id }); }, train: (t) => { if (hear.current) hear.current("train", t); else tell({ type: "follow", id: 0, train: t }); }, station: (i) => { if (hear.current) hear.current("station", i); else setStation(i); },
            put, place: (p) => { if (!replay.current) choose(p, false); }, sight: (s) => { if (hear.current) hear.current("sight", s.name); else visit(s); }, mark: (id) => hear.current?.("mark", id), turf: (id) => pickTurf.current(id),
          });
          known.current = local; world.current.setPlaces(local);
        } catch { setFailed("This page needs 3D graphics (WebGL), and this browser could not start them."); return; }
        setPlaces(local); setSeats(found); setCity(map); tell({ type: "start", city: map, at: START_AT });
      } catch { if (!gone) setFailed("The map did not load. Check your connection and reload the page."); }
    })();
    return () => { gone = true; w.terminate(); world.current?.dispose(); world.current = null; };
  }, [tell, change, put, choose, visit]);

  useEffect(() => { if (city) { tell({ type: "close", closures }); world.current?.setClosures(closures); } }, [closures, city, tell]);
  useEffect(() => { if (city && !choice) tell({ type: "speed", speed: playing && !hunt ? SPEEDS[speed].rate : 0 }); }, [speed, playing, city, choice, hunt, tell]);
  useEffect(() => { world.current?.setTool(tool); }, [tool, city]);
  useEffect(() => { if (city) tell({ type: "watch", spot: spot && { x: spot[1], z: spot[2], r: NEAR } }); }, [spot, city, tell]);
  useEffect(() => { world.current?.select(station); }, [station, city]);
  const front = home && !choice;
  useEffect(() => {
    const fit = () => world.current?.setInset(warOpen || hunt || diary || drama ? (window.innerWidth >= 900 ? { left: 0, right: hunt ? 410 : 360, top: 0, bottom: 0 } : { left: 0, right: 0, top: 50, bottom: 0 }) : window.innerWidth >= 900 ? { left: 300, right: 300, top: 0, bottom: 100 } : { left: 0, right: 0, top: 50, bottom: 0 });
    fit(); window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit);
  }, [city, warOpen, hunt, diary, drama]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setTool("look"); setStation(null); setBrowse(""); setTour(-1); world.current?.setSpin(false); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, []);

  const anyShut = closures.stations.length + closures.lines.length + closures.floods.length + closures.roads.length + closures.incidents.length > 0;
  const time = totals?.time ?? START_AT, usual = useMemo(() => normalAt(time), [time]);
  const list = useMemo(() => (totals ? areas.map((name, index) => ({ name, index, count: totals.areas[index], extra: Math.round(totals.areas[index] - usual.areas[index]) })).sort((a, b) => b.count - a.count) : []), [totals, areas, usual]);
  useEffect(() => { if (totals && !replay.current) world.current?.setStuck(list.filter((a) => a.count >= 25).slice(0, 5), totals.areas.map((n) => Math.max(0, (n - 20) / 190))); }, [list, totals]);

  // The picture behind the first screen follows the line that is chosen.
  useEffect(() => { world.current?.cover(front); }, [front, city]);
  const start = useCallback(() => setOpening(false), []);

  const jump = (to: number) => { setWind({ done: 0, time: 5 * 3600, to }); setPerson(null); tell({ type: "jump", run: ++run.current, to, closures }); };
  /** The game always starts at half past eight on a fresh day. */
  const begin = (c: Choice) => {
    const w = world.current; if (!w) return; if (!c.rescue) { setHunt(false); setNight0(null); } replay.current = false; w.setWar(null); setWarOpen(false); setDiary(false); setDrama(null); w.play(null); setGame(null); tidy(); setSpot(null); setAround(null); w.setPlace(null); setStation(null); setTool("look"); setBrowse(""); setTour(-1); w.setSpin(false); setSetup(""); setHome(false); setChoice(c); started.current = null;
    const j = c.villa ? w.makeRoam(life.read()) : c.tale ? w.makeStory(c.tale) : w.makeJourney(c.home, c.work, c.day), from = j.time, shut = { ...OPEN_CITY, roads: j.trouble.roads ?? [], floods: j.trouble.floods, incidents: j.trouble.incidents }; setClosures(shut); setPerson(null); setWind({ done: 0, time: 5 * 3600, to: from });
    tell({ type: "speed", speed: 0 }); tell({ type: "jump", run: ++run.current, to: from, closures: shut, quick: from > 12 * 3600 }); if (c.saga && j instanceof Story) started.current = j; if (j instanceof Story && j.battle && !c.rescue && !c.saga) { const id = areaOf(c.tale!.id)!; j.last = !hasWon(war) && hasWon(after(war, id, true).war); } setGame({ journey: j, world: w, run: run.current });
  };
  /** Shows the city in the colours of the gangs. from is how it looked before the last fight. */
  const showWar = (w: War, id: string) => { setPicked(id); world.current?.setWar(turfs(w, id)); };
  const openWar = (id?: string) => { setSetup(""); setHome(false); setWarOpen(true); setTool("look"); setStation(null); setBrowse(""); endTour(); unplace(); tell({ type: "follow", id: -1 }); setPerson(null); const next = id ?? GANGS.find((g) => standing(war, g.id) === "attacked")?.id ?? GANGS.find((g) => standing(war, g.id) === "open")?.id ?? HOME_AREA; showWar(war, next); world.current?.showTurf(null); };
  const closeWar = () => { world.current?.setWar(null); setWarOpen(false); setWarNews(""); goHome(); };
  /** Back to the first screen. If the clock was moved, the city gets a new morning behind it. */
  const goHome = () => { setHome(true); setPlaying(true); if (night.current) morning(); };
  /** From the first screen to the live city. */
  const explore = () => { setHome(false); world.current?.setWar(null); world.current?.overview(); };
  const inviting = invited && !!city && trainLines.length > 0 && !failed;
  const playItem = (i: Item) => { if (i === "villa") { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", villa: true }); } else if (i === "undercover" || i === "crore") openDrama(i); else if (i === "story") openDiary(); else if (i === "war") openWar(); else if (i === "krish") startHunt(); else if (i === "city") explore(); else setSetup(i); };
  /** Most of an evening is skipped, so the city starts a new day after it. */
  const morning = () => { night.current = false; setWind({ done: 0, time: 5 * 3600, to: 8.7 * 3600 }); tell({ type: "jump", run: ++run.current, to: 8.7 * 3600, closures: OPEN_CITY }); world.current?.overview(); };
  const fight = (id: string) => { const b = battleFor(war, id), z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", war: true, tale: "tale" in b ? TALES.find((t) => t.id === b.tale)! : battleTale(id, b.defend, attacker(war, id).id) }); };
  // ---- The stories in chapters ------------------------------------------------------------------------------------
  const openDrama = (id: DramaId, s = dramas[id] ?? newDrama(id, seed())) => {
    sound.wake(); setSetup(""); setHome(false); setDrama(id); setTool("look"); setStation(null); setBrowse(""); endTour(); tidy(); setSpot(null); setAround(null); tell({ type: "follow", id: -1 }); setPerson(null); writeDrama(keep(), s); setDramas((d) => ({ ...d, [id]: s })); world.current?.setWar(null);
    const c = chapter(s), to = c?.tale.stages.at(-1)!.to, at = PLACES[to ?? "goregaon"] ?? gangOf(to!.slice(5)), [x, z] = project(at.lon, at.lat); world.current?.setPlace([c?.name ?? "Goregaon", x, z, 0, 0, 0, 0]);
  };
  const closeDrama = () => { sound.hush(); world.current?.setPlace(null, false); setDrama(null); goHome(); };
  const playDrama = (id: DramaId, c: Chapter) => { const z = { name: places[0][0], x: places[0][1], z: places[0][2] }; begin({ home: z, work: z, day: "normal", saga: c.id, drama: id, tale: c.tale }); };
  // ---- The ten days ------------------------------------------------------------------------------------------------
  const put10 = (s: Saga) => { writeSaga(keep(), s); setSaga(s); if (s.end) { writeEnding(keep(), s.end); setEndings(readEndings(keep())); } world.current?.setWar(standings(s)); };
  const openDiary = (s = saga ?? freshSaga()) => { setSetup(""); setHome(false); setDiary(true); setTool("look"); setStation(null); setBrowse(""); endTour(); unplace(); tell({ type: "follow", id: -1 }); setPerson(null); put10(s); world.current?.showTurf(null); };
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
    const w = world.current; if (!w || !city) return; setSetup(""); setHome(false); setWarOpen(false); setDiary(false); w.setWar(null); w.play(null); setGame(null); setChoice(null); tidy(); setSpot(null); setAround(null); w.setPlace(null); setStation(null); setTool("look"); setBrowse(""); endTour(); setPerson(null); setClosures(OPEN_CITY); setNight0(null); setHunt(true); replay.current = true;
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
  const toggle = (kind: "stations" | "lines", i: number) => change((c) => ({ ...c, [kind]: c[kind].includes(i) ? c[kind].filter((x) => x !== i) : [...c[kind], i] }));
  const cause = (id: string) => {
    if (!city) return; const s = SCENARIOS.find((x) => x.id === id)!; tell({ type: "close", closures: OPEN_CITY }); setClosures(s.make(city)); setStation(null); setTool("look");
    if (id === "bad-day") world.current?.flyTo(-46, -67, 32, 2.2); else if (id === "sea-link") world.current?.flyTo(-83, 90, 120, 2.2, [-0.75, 0.55, 0.5]); else if (id === "dadar") world.current?.flyTo(-49, 91, 60, 2.2, [-0.6, 0.7, 0.6]); else world.current?.overview();
  };
  const areaAt = (i: number) => { if (!city) return; const zones = city.zones.filter((z) => (i < city.wards.length ? z[1] === i : z[4] === areas[i])), n = city.roadNodes; world.current?.flyTo(zones.reduce((s, z) => s + n[z[0] * 2], 0) / zones.length, zones.reduce((s, z) => s + n[z[0] * 2 + 1], 0) / zones.length, 75); };
  const seat = spot ? seats.find((s) => s.name === spot[0]) : undefined;
  const gather = (name: string, dir: "in" | "out") => { const s = seats.find((x) => x.name === name); if (s) { tell({ type: "gather", venue: { name, x: s.x, z: s.z, crowd: s.crowd, clear: s.kind === "stadium" || s.kind === "beach" || s.name === "Shivaji Park" ? 0 : 0.5 }, way: dir }); setPlaying(true); } };
  const ask = (from: Place) => { if (!spot) return; setAsking(false); setTrip({ from: from[0], plan: null, first: null }); tell({ type: "plan", trip: { from: { x: from[1], z: from[2] }, to: { x: spot[1], z: spot[2] } } }); const far = Math.hypot(from[1] - spot[1], from[2] - spot[2]); world.current?.flyTo((from[1] + spot[1]) / 2, (from[2] + spot[2]) / 2, Math.max(14, far * 1.7), 2.2); };
  const reach = () => { if (!spot) return; const on = reaching !== spot[0]; reachOn.current = on; setReaching(on ? spot[0] : ""); tell({ type: "reach", to: on ? { x: spot[1], z: spot[2] } : null }); if (on) world.current?.overview(2.2); else world.current?.setReach(null); };
  const stops = useMemo(() => seats.filter((s) => s.tour), [seats]);
  useEffect(() => {
    if (tour < 0) return; const s = stops[tour]; if (!s) return;
    world.current?.flyTo(s.x, s.z, s.kind === "stadium" ? 9 : 7, 3.2); world.current?.setSpin(true);
    const t = setTimeout(() => { if (tour + 1 < stops.length) setTour(tour + 1); else { setTour(-1); world.current?.setSpin(false); world.current?.overview(3); } }, 9000);
    return () => clearTimeout(t);
  }, [tour, stops]);
  const endTour = () => { setTour(-1); world.current?.setSpin(false); };
  const unplace = () => { tidy(); setSpot(null); setAround(null); world.current?.setPlace(null); };
  const trouble = (kind: IncidentKind | "flood") => { const at = spot && world.current?.nearestRoad({ x: spot[1], z: spot[2] }); if (at) put(kind, at[0], at[1], at[2]); };
  const active: { key: string; text: string; undo?: () => void; word?: string; note?: string }[] = city ? [
    ...closures.incidents.map((i) => { const s = scenes.find((x) => x.id === i.id); return { key: `i${i.id}`, text: title(i.kind, i.name, city, s?.line), note: s && s.phase !== "over" ? progress(s) : "", word: "Clear", undo: () => change((c) => ({ ...c, incidents: c.incidents.filter((x) => x.id !== i.id) })) }; }),
    ...closures.lines.map((i) => ({ key: `l${i}`, text: `${city.lines[i].name} stopped`, undo: () => toggle("lines", i) })),
    ...closures.stations.map((i) => ({ key: `s${i}`, text: `${city.stations[i].name} shut`, undo: () => toggle("stations", i) })),
    ...(closures.roads.length ? [{ key: "r", text: "Sea Link shut", undo: () => change((c) => ({ ...c, roads: [] })) }] : []),
    ...(closures.floods.length ? [{ key: "f", text: closures.floods.length === 1 ? "1 flooded place" : `${closures.floods.length} flooded places`, undo: () => change((c) => ({ ...c, floods: [] })) }] : []),
    ...crowds.map((c) => { const k = seats.find((s) => s.name === c.name)?.kind ?? "sight"; return { key: `c${c.name}`, text: `${CROWD[k].name}, ${c.name}`, note: c.coming || c.inside ? `${count(c.inside)} there, ${count(c.coming)} on the way` : `${count(c.leaving)} going home`, word: "Send home", undo: c.coming || c.inside ? () => gather(c.name, "out") : undefined }; }),
  ] : [];
  const stop = station !== null && city ? city.stations[station] : null, more = totals ? Math.round(totals.stuck - usual.stuck) : 0, slower = totals ? Math.round(totals.trip - usual.trip) : 0, most = Math.max(60, ...list.map((a) => a.count));

  return (
    <div className={`app ${front ? "fronted" : ""} ${tour >= 0 ? "touring" : ""} ${choice ? "gaming" : ""} ${warOpen || diary || drama ? "warring" : ""} ${hunt && !choice ? "warring hunting" : ""}`}>
      <div className="stage" ref={stage} /><div className="labels" ref={overlay} />
      <header className="sign"><div><span lang="mr">मुंबई</span><h1>Mumbai City Twin</h1></div>{(!hunt || wind) && <time>{clock(wind ? wind.time : time)}</time>}</header>
      {front && inviting && <Invite onJoin={() => { setInvited(false); setOpening(false); playItem("villa"); }} onClose={() => { room.refuse(); setInvited(false); }} />}
      {front && !inviting && (opening ? <Opening ready={!!city && trainLines.length > 0 && !failed} done={wind?.done ?? 0} onStart={start} /> : <Missions dramas={dramas} saga={saga} war={war} level={nextLevel()} onPlay={playItem} onBack={() => setOpening(true)} />)}
      {city && !front && !choice && !wind && !warOpen && !diary && !drama && !hunt && <button type="button" className="start" onClick={() => { tidy(); unplace(); endTour(); tell({ type: "follow", id: -1 }); setPerson(null); setStation(null); setTool("look"); setBrowse(""); setClosures(OPEN_CITY); setHome(true); }}>Play the game</button>}
      {setup && city && <GameSetup key={setup} trip={setup === "trip"} city={city} places={places} areas={areas} seats={seats} first={choice} onStart={begin} onClose={() => setSetup("")} />}
      {choice && game && !wind && <Game key={game.run} world={game.world} journey={game.journey} choice={choice} tell={tell} onTrouble={(incidents) => change((c) => ({ ...c, incidents: [...c.incidents, ...incidents] }))} onOver={over} onWar={choice.saga ? goOn : choice.rescue ? backToNight : backToWar} onAgain={() => { if (choice.war) { const id = areaOf(choice.tale!.id)!; if (standing(war, id) !== "own") { fight(id); return; } } begin(choice); }} onChange={() => { const next = choice.tale ? "life" : "trip"; leave(); setSetup(next); }} onLeave={choice.saga ? putDown : choice.rescue ? backToNight : leave} />}

      {city && drama && dramas[drama] && !choice && <DramaPanel story={dramas[drama]} seen={readSeen(keep(), drama)} onPlay={(c) => playDrama(drama, c)} onNew={() => openDrama(drama, newDrama(drama, seed()))} onClose={closeDrama} />}
      {city && diary && saga && !choice && <StoryPanel saga={saga} seen={endings} onPlay={play10} onRest={() => put10(settle(saga, "rest", null))} onAnswer={(yes) => put10(answer(saga, yes))} onSleep={(bed) => put10(sleep(saga, bed))} onNew={() => openDiary(freshSaga())} onClose={closeDiary} />}
      {city && warOpen && !choice && <WarRoom war={war} picked={picked} news={warNews} onPick={(id) => { showWar(war, id); world.current?.showTurf(id, 1.4); }} onFight={fight} onReset={() => { const w = newWar(); writeWar(keep(), w); setWar(w); setWarNews(""); showWar(w, FIRST); world.current?.showTurf(null); }} onClose={closeWar} />}

      {city && hunt && night0 && !choice && !wind && <Detective key={night0.night.mystery.seed} night={night0.night} world={night0.world} city={city} places={places} areas={areas} seats={seats} listen={(f) => { hear.current = f; }} onFight={rescue} story={night0.story} onAgain={() => startHunt()} onClose={night0.story ? huntOver : endHunt} />}

      {city && !front && !choice && !warOpen && !diary && !drama && !hunt && <>
        <nav className="tabs" aria-label="Panels"><button type="button" aria-pressed={tab === "change"} onClick={() => setTab("change")}>What goes wrong</button><button type="button" aria-pressed={tab === "stuck"} onClick={() => setTab("stuck")}>Where people are stuck</button></nav>
        <aside ref={changes} className={`left ${tab === "change" ? "" : "away"}`}>
          <div className="card find">
            <Search id="found" label="Find a place" city={city} places={places} areas={areas} seats={seats} onPick={(p) => { const s = seats.find((x) => x.name === p[0]); if (s) visit(s); else choose(p, true); }} />
            <div className="chips"><button type="button" aria-expanded={browse === "sights"} onClick={() => setBrowse(browse === "sights" ? "" : "sights")}>Famous places</button><button type="button" aria-expanded={browse === "colleges"} onClick={() => setBrowse(browse === "colleges" ? "" : "colleges")}>Colleges</button><button type="button" onClick={() => { unplace(); setBrowse(""); setTool("look"); setStation(null); tell({ type: "follow", id: -1 }); setTour(0); }}>Tour</button></div>
            {browse && <ul className="browse">{seats.filter((s) => (s.kind === "college") === (browse === "colleges")).map((s) => <li key={s.name}><button type="button" onClick={() => visit(s)}>{s.name}</button></li>)}</ul>}
          </div>
          <section className="card">
            <h2>What goes wrong?</h2>
            <div className="tools">
              <button type="button" aria-pressed={tool === "station"} onClick={() => setTool(tool === "station" ? "look" : "station")}>{ICONS.station}Shut a station</button>
              <button type="button" aria-pressed={tool === "flood"} onClick={() => setTool(tool === "flood" ? "look" : "flood")}>{ICONS.flood}Flood a road</button>
              {KINDS.map((k) => <button key={k} type="button" aria-pressed={tool === k} onClick={() => setTool(tool === k ? "look" : k)}>{ICONS[k]}{TROUBLE[k].button}</button>)}
            </div>
            <ul className="ready">{SCENARIOS.map((s) => <li key={s.id}><button type="button" title={s.note} onClick={() => cause(s.id)}>{s.name}</button></li>)}</ul>
          </section>
          {active.length > 0 && <section className="card shut-now" aria-live="polite"><h2>Happening now</h2><ul>{active.map((a) => <li key={a.key}><span>{a.text}{a.note && <small>{a.note}</small>}</span>{a.undo && <button type="button" onClick={a.undo}>{a.word ?? "Open again"}</button>}</li>)}</ul>{anyShut && !!totals?.detours && <p><b>{count(totals.detours)}</b> people on their way had to change route. They are violet on the map; stuck people are red.</p>}</section>}
        </aside>

        <aside ref={side} className={`right ${tab === "stuck" ? "" : "away"}`}>
          {spot && !person && <PlaceCard key={spot[0]} place={spot} seat={seat} crowd={crowds.find((c) => c.name === spot[0])} reaching={reaching === spot[0]} onCrowd={(d) => gather(spot[0], d)} onAsk={() => setAsking(true)} onReach={reach}
            asking={asking && <div className="trip"><header><h3>Where do you start?</h3><button type="button" className="x" aria-label="Close directions" onClick={() => setAsking(false)}><Cross /></button></header><Search id="start" focus label="Your area, station or college" city={city} places={places} areas={areas} seats={seats} onPick={ask} /></div>}
            trip={trip && <TripCard from={trip.from} plan={trip.plan} first={trip.first} time={time} city={city} onLegs={(w) => { way.current = w; world.current?.setTrip(trip.plan?.[w]?.legs ?? []); }} onClose={tidy} />}
            around={around} city={city} areas={areas} onTrouble={trouble} onClose={unplace} onFollow={() => tell({ type: "follow", id: -2, near: { x: spot[1], z: spot[2], r: NEAR } })} />}
          {person && <PersonCard person={person} time={time} city={city} trainLines={trainLines} onClose={() => tell({ type: "follow", id: -1 })} onAnother={() => tell({ type: "follow", id: -2 })} />}
          <section className="card stuck">
            <h2>Where people are stuck</h2>
            <p className="big"><b>{count(totals?.stuck ?? 0)}</b> of {count(totals?.travelling ?? 0)} travelling</p>
            <p className="compare">{more > Math.max(110, usual.stuck * 0.2) ? <strong>{count(more)} more than a normal day</strong> : more < -Math.max(110, usual.stuck * 0.2) ? `${count(-more)} fewer than a normal day` : "About the same as a normal day"}{totals && totals.trip > 0 && <>. Trips take {Math.round(totals.trip)} min{slower >= 2 ? `, ${slower} longer` : ""}.</>}</p>
            <ol>{list.filter((a) => a.count > 0).slice(0, 6).map((a) => <li key={a.name}><button type="button" onClick={() => areaAt(a.index)}><span>{a.name}</span><b>{count(a.count)}{a.extra > 30 && <em>+{count(a.extra)}</em>}</b><i style={{ width: `${(a.count / most) * 100}%` }} /></button></li>)}</ol>
            {list.every((a) => a.count === 0) && <p className="compare">Everyone is moving.</p>}
            <p className="fine">Stuck means over 12 minutes on a platform, on a halted train, or in traffic slower than 5 km/h. + is extra compared with a normal day.</p>
            {!person && <button type="button" className="follow" onClick={() => { setTab("stuck"); tell({ type: "follow", id: -2 }); }}>Follow someone</button>}
          </section>
        </aside>

        {tool !== "look" && <p className="hint" role="status">{tool === "station" ? "Pick a station to shut" : tool === "flood" ? "Pick a road to flood" : TROUBLE[tool].pick}<button type="button" onClick={() => setTool("look")}>Cancel</button></p>}

        {reaching && <div className="legend" role="status"><b>Travel time to {reaching}</b><ul><li>Under 30 min</li><li>30 to 60</li><li>60 to 90</li><li>Over 90</li></ul></div>}
        {tour >= 0 && stops[tour] && <section className="card guide" aria-live="polite"><h2>{stops[tour].name}</h2><p>{stops[tour].note}</p><div><span>{tour + 1} of {stops.length}</span><button type="button" onClick={() => (tour + 1 < stops.length ? setTour(tour + 1) : endTour())}>Next</button><button type="button" onClick={endTour}>End tour</button></div></section>}
        {tool === "look" && news && <p className="hint" role="status">{news}</p>}

        {stop && station !== null && <section className="card stop" aria-label={`${stop.name} station`}>
          <header><h2>{stop.name}</h2><button type="button" className="x" aria-label="Close" onClick={() => setStation(null)}><Cross /></button></header>
          <p>{closures.stations.includes(station) ? "Trains pass without stopping." : `${count(queues[station] ?? 0)} waiting on the platforms`}</p>
          <ul>{city.lines.map((l, i) => l.stops.some((s) => s.hub === stop.name) && <li key={l.id}><i style={{ background: l.colour }} /><span>{l.name}</span><button type="button" onClick={() => toggle("lines", i)}>{closures.lines.includes(i) ? "Start line" : "Stop line"}</button></li>)}</ul>
          <button type="button" className={closures.stations.includes(station) ? "open" : "close"} onClick={() => { toggle("stations", station); setTool("look"); }}>{closures.stations.includes(station) ? "Open station again" : "Shut this station"}</button>
        </section>}

        <div className="zoom"><button type="button" aria-label="Zoom in" onClick={() => world.current?.zoom(0.55)}>+</button><button type="button" aria-label="Zoom out" onClick={() => world.current?.zoom(1.8)}>−</button><button type="button" aria-label="See the whole city" onClick={() => { tell({ type: "follow", id: -1 }); world.current?.overview(1.6); }}><Whole /></button></div>

        <footer className="card time">
          <button type="button" className="play" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>{playing ? <svg viewBox="0 0 20 20" width="20" height="20"><path d="M5 3h3.5v14H5zM11.500 3H15v14h-3.500z" fill="currentColor" /></svg> : <svg viewBox="0 0 20 20" width="20" height="20"><path d="M5 2.500v15L17 10z" fill="currentColor" /></svg>}</button>
          <Timeline time={time} today={today} onJump={jump} busy={!!wind} />
          <div className="speeds" role="group" aria-label="Speed">{SPEEDS.map((s, i) => <button key={s.label} type="button" aria-pressed={speed === i} onClick={() => { setSpeed(i); setPlaying(true); }}>{s.label}</button>)}</div>
          <p className="key"><span className="a">People stuck on a normal day</span><span className="b">Today</span></p>
        </footer>
      </>}

      {((wind && !front && !diary && !drama && !warOpen) || failed) && <div className="wait" role="status">{failed ? <p>{failed}</p> : <><p>{totals ? hunt && !choice ? `Recording 30,000 people, ${clock(wind!.time)}` : `Running the city to ${clock(wind!.to)}` : city ? "30,000 people are leaving home" : "Laying out the city"}</p><progress value={wind!.done} max={1} /></>}</div>}
      <p className="credit">Map: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://github.com/datameet">DataMeet</a>. Simulated people, not live data.</p>
    </div>
  );
}

const Whole = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
