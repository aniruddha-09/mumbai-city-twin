import { MEMES, type Meme } from "../data/memes";
import { MemeCard } from "./meme";
import { sound } from "./sound";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { gangOf, GANGS } from "../data/gangs";
import { MOTIVES } from "../data/missing";
import type { Seat } from "../data/sights";
import { film, LENGTH } from "../game/clip";
import { lookOf, SLOT, SLOTS, slotAt, slotTime, wears, type Named } from "../game/mystery";
import { COST, hm, near, type Night } from "../game/night";
import { EVENING, type Run } from "../game/recording";
import type { Cctv } from "../scene/cctv";
import { Track, type City } from "../sim/city";
import type { Leg } from "../sim/simulation";
import type { Mark, Place, World } from "../scene/world";
import { Cross } from "./person-card";
import { Search } from "./places";

type Tab = "notes" | "place" | "six" | "find";
const TABS: [Tab, string][] = [["notes", "Notebook"], ["place", "Place"], ["six", "The six"], ["find", "Find him"]];
const minutes = (s: number) => { const m = Math.ceil(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const span = (slot: number) => `${hm(slotTime(slot)).replace(/ [ap]m/, "")} to ${hm(slotTime(slot) + SLOT)}`;

/** The way of a train between two of its stops, or a straight line for a car, for the map. */
function legsOf(night: Night, city: City, upTo: (i: number) => boolean): Leg[] {
  const { stops } = night.mystery; return stops.slice(0, -1).flatMap((s, i): Leg[] => {
    if (!upTo(i)) return []; const a = night.cam(s.cam), b = night.cam(stops[i + 1].cam), base = { from: a.name, to: b.name, minutes: 0 }; if (s.out.kind !== "train") return [{ ...base, mode: "drive", line: -1, path: [a.x, a.z, b.x, b.z] }];
    const line = city.lines[s.out.run.line], track = new Track(line.path), at = (n: string) => line.stops.find((x) => x.hub === n)!.at, p = at(a.name), q = at(b.name), n = Math.max(2, Math.ceil(Math.abs(q - p) / 1.5)), path: number[] = [], o = [0, 0, 0]; for (let k = 0; k <= n; k++) { track.point(p + ((q - p) * k) / n, o); path.push(o[0], o[1]); } return [{ ...base, mode: "train", line: s.out.run.line, path }];
  });
}

/** The search for Krish: the city of this evening on the map, and everything his friends can do about it. */
export function Detective({ night, world, city, places, areas, seats, listen, story, onFight, onAgain, onClose }: { night: Night; world: World; city: City; places: Place[]; areas: string[]; seats: Seat[]; /** Hears what is clicked on the map. */ listen: (f: ((kind: "station" | "sight" | "mark" | "train", id: number | string) => void) | null) => void; /** A night of the ten days: it counts once. */ story: boolean; onFight: (area: string, against: string) => void; onAgain: () => void; onClose: () => void }) {
  const { mystery: m, tape } = night, [oops, setOops] = useState<Meme | null>(null), [, redraw] = useReducer((n: number) => n + 1, 0), [tab, setTab] = useState<Tab>("notes"), [cam, setCam] = useState(m.first[0]), [time, setTime] = useState(night.leftHome), [playing, setPlaying] = useState(false), [run, setRun] = useState<{ run: Run; from: number } | null>(null), [video, setVideo] = useState<{ cam: number; slot: number } | null>(null), [who, setWho] = useState(""), [house, setHouse] = useState(-1), [brief, setBrief] = useState(night.notes.length <= 3 && !night.watched.size), [read, setRead] = useState(night.notes.length), [quit, setQuit] = useState(false);
  const slot = slotAt(time), spot = night.cam(cam), body = useRef<HTMLDivElement>(null), latest = night.notes[night.notes.length - 1], fresh = night.notes.length - read, over = night.phase !== "search";
  useEffect(() => { if (!oops) return; sound.wake(); sound.sting(oops.sting); const a = setTimeout(() => void sound.say(oops.line), 420), b = setTimeout(() => setOops(null), 4200); return () => { clearTimeout(a); clearTimeout(b); }; }, [oops]);
  const act = (f: () => void) => { f(); redraw(); }, turn = (t: Tab) => { setTab(t); setRead(night.notes.length); body.current?.scrollTo({ top: 0 }); };
  const go = useCallback((c: number, at?: number, close = true) => { const p = night.cam(c); setCam(c); setTab("place"); if (at !== undefined) setTime(at); world.flyTo(p.x, p.z, close ? 34 : 70, 1.6); body.current?.scrollTo({ top: 0 }); }, [night, world]);

  // The map shows the city as it was at the chosen time.
  const spare = useRef([tape.frame(), tape.frame(), tape.frame()]);
  useEffect(() => { const f = spare.current.pop() ?? tape.frame(), back = world.frame(tape.read(time, f)); if (back) spare.current.push(back); world.setTime(time); }, [time, tape, world]);
  useEffect(() => { if (!playing || video) return; const t = setInterval(() => setTime((x) => { if (x + 60 > EVENING.to) { setPlaying(false); return x; } return x + 60; }), 260); return () => clearInterval(t); }, [playing, video]);
  useEffect(() => { world.setStuck([], []); world.setScenes([], () => ["", ""]); world.overview(2.6); return () => { world.setMarks([]); world.setTrip([]); world.chase(-1); world.select(null); world.rest(false); }; }, [world]);
  useEffect(() => { world.rest(!!video); }, [video, world]);
  useEffect(() => { listen((kind, id) => {
    if (kind === "train") { const r = tape.runs.find((x) => x.train === id && x.calls[0].at <= time + 60 && x.calls[x.calls.length - 1].at >= time - 60); if (r) { setRun({ run: r, from: r.calls.findIndex((c) => c.at >= time - 60) }); setTab("place"); world.chase(r.train); } return; }
    if (kind === "mark") { const [what, n] = String(id).split(":"); if (what === "cam") go(Number(n)); else if (what === "house") { setHouse(Number(n)); setTab("find"); } else turn("place"); return; }
    const c = kind === "station" ? Number(id) : night.atlas.cams.find((x) => x.name === id)?.id; if (c !== undefined) go(c);
  }); return () => listen(null); });
  const known = night.seen.filter((s) => s.came || s.went), end = night.trailEnd, now = night.now;
  useEffect(() => {
    const marks: Mark[] = [], c = night.cam(cam); if (!known.some((s) => m.stops[s.stop].cam === cam)) marks.push({ id: `cam:${cam}`, name: c.name, note: m.dead.includes(cam) && night.watched.has(`${cam}:x`) ? "Dead camera" : "Camera", x: c.x, z: c.z, look: "picked" });
    for (const s of known) { const st = m.stops[s.stop], p = night.cam(st.cam); marks.push({ id: `cam:${st.cam}`, name: p.name, note: `Krish, ${hm(st.arrive)}`, x: p.x, z: p.z, look: "seen" }); }
    if (!known.length) for (const f of m.first) if (f !== cam) { const p = night.cam(f); marks.push({ id: `cam:${f}`, name: p.name, note: "Maybe here", x: p.x, z: p.z, look: "maybe" }); }
    if (end && tab === "find") m.hideouts.forEach((h, i) => marks.push({ id: `house:${i}`, name: h.name, note: night.tried.has(i) ? (over ? "He is here" : "Empty") : `House ${i + 1}`, x: h.x, z: h.z, look: `house ${i === house ? "chosen" : ""} ${night.tried.has(i) ? "empty" : ""}` }));
    for (const h of night.helpers) { const p = night.where(h); if (h.cam >= 0) marks.push({ id: `friend:${h.name}`, name: h.name, note: h.busy ? minutes(h.until - now) : "Ready", x: p.x, z: p.z, look: "friend" }); }
    world.setMarks(marks); world.select(cam < city.stations.length ? cam : null); world.setTrip(legsOf(night, city, (i) => night.phase === "home" || night.phase === "late" || (known.some((s) => s.stop === i) && known.some((s) => s.stop === i + 1))));
  });
  useEffect(() => { if (tab === "find" && end) { const c = night.cam(end.cam); world.flyTo(c.x, c.z, 85, 1.8, [0, 1, 0.45]); } }, [tab, end, night, world]);
  const trains = useMemo(() => (spot.station ? tape.trainsAt(spot.name, slotTime(slot), slotTime(slot) + SLOT) : []), [spot, slot, tape]);

  const watch = (c: number, s: number) => { let ok = false; act(() => { ok = night.watch(c, s); }); if (ok) setVideo({ cam: c, slot: s }); };
  const share = Math.max(0, Math.min(1, night.left / (5 * 3600)));
  return (
    <>
      {oops && <MemeCard meme={oops} />}
      <aside className="war-room hunt card" aria-label="Finding friend">
        <header><h2>{night.phase === "home" ? "Krish is home" : "Finding friend"}</h2><button type="button" className="x" aria-label="Stop searching" onClick={() => setQuit(true)}><Cross /></button></header>
        <div className={`dawn ${night.left < 3600 ? "short" : ""}`}><b>{hm(night.now)}</b><span>{night.phase === "home" || night.phase === "late" ? "" : `${minutes(night.left)} until they leave`}</span><button type="button" disabled={over} onClick={() => act(() => night.wait())}>Wait</button><i><em style={{ width: `${share * 100}%` }} /></i></div>
        <div className="rewind"><button type="button" className="play" aria-label={playing ? "Stop the rewind" : "Play the evening"} onClick={() => setPlaying(!playing)}>{playing ? <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 3h3.5v14H5zM11.500 3H15v14h-3.500z" fill="currentColor" /></svg> : <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 2.500v15L17 10z" fill="currentColor" /></svg>}</button><label><span>The city at <b>{hm(time)}</b></span><input type="range" min={EVENING.from} max={EVENING.to - 60} step={60} value={time} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} /></label></div>
        <nav className="leaves" aria-label="Pages">{TABS.map(([id, name]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => turn(id)}>{name}{id === "notes" && fresh > 0 && tab !== "notes" && <em>{fresh}</em>}</button>)}</nav>
        <div className="leaf" ref={body}>
          {tab === "notes" && <>
            {night.plates.some((v) => !night.searched.has(v.plate)) && <div className="leads">{night.plates.filter((v) => !night.searched.has(v.plate)).map((v) => <button key={v.plate} type="button" onClick={() => act(() => night.search(v.plate))}><b>Find {v.plate}</b><small>{v.name}, traffic police, {COST.plate} min</small></button>)}</div>}
            {night.rides.length > 0 && <div className="leads">{night.rides.map((r) => { const i = m.stops.findIndex((s) => s.out.kind === "train" && s.out.run === r), from = m.stops[i], c = night.cam(from.cam); return <button key={i} type="button" className="quiet" onClick={() => { setRun({ run: r, from: r.calls.findIndex((x) => x.hub === c.name) }); setTab("place"); setCam(c.id); setTime(from.leave); world.flyTo(c.x, c.z, 60, 1.6); body.current?.scrollTo({ top: 0 }); }}><b>Follow the {hm(from.leave)} train</b><small>{c.name} to {r.toward}</small></button>; })}</div>}
            <p className="war-news" role="status"><b>Do this next.</b> {night.advice()}</p>
            <ol className="notes">{[...night.notes].reverse().map((n) => <li key={n.id} className={n.tone}><p><b>{n.who}</b><time>{hm(n.at)}</time></p><p>{n.text}</p>{n.cam !== undefined && <button type="button" onClick={() => go(n.cam!, n.slot !== undefined ? slotTime(n.slot) : undefined)}>Go to {night.cam(n.cam).name}{n.slot !== undefined ? `, ${hm(slotTime(n.slot))}` : ""}</button>}</li>)}</ol>
          </>}
          {tab === "place" && <>
            {run ? <section className="line-run"><h3><i style={{ background: city.lines[run.run.line].colour }} />To {run.run.toward}<button type="button" className="x" aria-label="Close the train" onClick={() => { setRun(null); world.chase(-1); }}><Cross /></button></h3><p>Where it stopped. Pick a station to look at its camera at that time.</p><ol>{run.run.calls.slice(Math.max(0, run.from), run.from + 14).map((c, i) => { const p = night.atlas.cams.find((x) => x.station && x.name === c.hub)!, first = night.atlas.cams.find((x) => x.station && x.name === run.run.calls[Math.max(0, run.from)].hub)!, k = `${p.id}:${slotAt(c.at)}`; return <li key={c.hub}><button type="button" onClick={() => go(p.id, c.at, false)}><time>{hm(c.at).replace(" pm", "")}</time><b>{c.hub}</b><span>{night.watched.has(k) ? "Seen" : i ? `${(Math.hypot(p.x - first.x, p.z - first.z) / 10).toFixed(1)} km` : ""}</span></button></li>; })}</ol></section> : null}
            <section className="scene"><h3>{spot.name}</h3><p>{spot.area}{m.first.includes(cam) && !known.length ? ". He may have gone here." : ""}</p>
              <div className="when"><button type="button" aria-label="Ten minutes earlier" disabled={slot === 0} onClick={() => setTime(slotTime(slot - 1))}>−10</button><b>{span(slot)}</b><button type="button" aria-label="Ten minutes later" disabled={slot === SLOTS - 1} onClick={() => setTime(slotTime(slot + 1))}>+10</button></div>
              <button type="button" className="follow" disabled={over || night.watched.has(`${cam}:x`)} onClick={() => watch(cam, slot)}>{night.watched.has(`${cam}:x`) ? "This camera is dead" : <>Watch the camera <small>{night.watched.has(`${cam}:${slot}`) ? "again" : `${COST.watch} min`}</small></>}</button>
              <button type="button" className="follow light" disabled={over || night.watched.has(`phone:${cam}:${slot}`)} onClick={() => act(() => { night.phone(cam, slot); setTab("notes"); })}>Phone somebody who was here <small>{COST.phone} min</small></button>
              {night.canProve(cam) && <button type="button" className="follow alarm" onClick={() => act(() => { night.prove(cam); setTab("notes"); })}>Show them the video <small>{COST.proof} min</small></button>}
            </section>
            <section><h4>Send a friend to ask around</h4><div className="friends">{night.helpers.map((h) => <button key={h.name} type="button" disabled={over || !!h.busy || night.asked.has(cam)} onClick={() => act(() => night.send(h.name, cam))}><b>{h.name}</b><small>{h.busy ? `${night.cam(h.cam).name}, ${minutes(h.until - night.now)}` : h.cam === cam ? "Is here" : night.asked.has(cam) ? "Asked already" : `${night.ride(h, spot) + COST.ask} min`}</small></button>)}</div>
              {!night.dogs && !night.noDogs && <button type="button" className="dogs" disabled={over} onClick={() => act(() => night.bring(cam))}><b>Bring Nora and Simba here</b><small>Only once, {night.ride(night.atlas.home, spot) + 5} min. They smell where he walked.</small></button>}</section>
            {trains.length > 0 && <section><h4>Trains from {span(slot)}</h4><ul className="turfs">{trains.map(({ run: r, call, at }) => <li key={`${r.train}-${at}`}><button type="button" onClick={() => { setRun({ run: r, from: call }); world.chase(r.train); body.current?.scrollTo({ top: 0 }); }}><i style={{ background: city.lines[r.line].colour }} /><b>{r.toward}</b><span>{hm(at)}</span></button></li>)}</ul></section>}
            <div className="find-cam"><Search id="cam" label="Go to another place" city={city} places={places} areas={areas} seats={seats} onPick={(p) => { let best = 0, least = Infinity; for (const c of night.atlas.cams) { const d = Math.hypot(c.x - p[1], c.z - p[2]); if (d < least) { least = d; best = c.id; } } go(best); }} /></div>
          </>}
          {tab === "six" && <><p className="lead">One of them took Krish. Watch the one who holds his arm, and compare: cap, height, bag, walk.</p><ul className="six">{m.suspects.map((s) => { const g = gangOf(s.id), state = night.claims.get(s.id), off = night.out.has(s.id) || state === "true"; return <li key={s.id} className={off ? "off" : ""}><h3><i style={{ background: g.colour }} />{s.name}<small>{s.area}</small></h3><p>{MOTIVES[s.id]}</p><ul className="traits">{lookOf(s.look).map((x) => <li key={x}>{x}</li>)}</ul>
            {state ? <p className={state === "true" ? "good" : ""}>{state === "true" ? "Was somewhere else. Seen on the camera." : `Says: ${night.cam(s.claim.cam).name}, ${span(s.claim.slot)}.`}</p> : null}<div>{!state ? <button type="button" disabled={over} onClick={() => act(() => night.confront(s.id))}>Where were you? {COST.suspect} min</button> : state === "said" ? <button type="button" onClick={() => go(s.claim.cam, slotTime(s.claim.slot))}>Check the camera</button> : null}{state !== "true" && <button type="button" onClick={() => act(() => { if (off) night.out.delete(s.id); else night.out.add(s.id); })}>{off ? "Maybe it was" : "Not this one"}</button>}</div></li>; })}</ul></>}
          {tab === "find" && (!end ? <p className="lead">First follow the way to the last place, where they walk away. Then his friends can make a list of the empty houses around it.</p> : <>
            <p className="lead">They walked <b>{end.out.kind === "walk" ? end.out.way : ""}</b> from {night.cam(end.cam).name}{night.distance && end.out.kind === "walk" ? (end.out.far ? ", more than a kilometre" : ", less than a kilometre") : ""}. {night.sounds ? <>Behind his voice: <b>{near(night.sounds)}</b>, and nothing else.</> : "Krish has not called yet."}</p>
            <ul className="houses">{m.hideouts.map((h, i) => <li key={h.name}><button type="button" aria-pressed={house === i} disabled={night.tried.has(i)} onClick={() => { setHouse(i); world.flyTo(h.x, h.z, 45, 1.2); }}><em>{i + 1}</em><b>{h.name}</b><small>{night.tried.has(i) ? (over ? "He is here" : "Empty") : `Close to: ${near(h.near)}`}</small></button></li>)}</ul>
            <h4>Who is at the door?</h4><div className="names">{m.suspects.map((s) => <button key={s.id} type="button" aria-pressed={who === s.id} className={night.out.has(s.id) || night.claims.get(s.id) === "true" ? "off" : ""} onClick={() => setWho(s.id)}>{s.name}</button>)}</div>
            <button type="button" className="follow" disabled={over || house < 0 || !who || night.tried.has(house)} onClick={() => act(() => { const wrong = night.wrong; night.raid(house, who); setHouse(-1); if (night.wrong > wrong) setOops(MEMES.filter((x) => x.mood === "fail")[0]); })}>{house < 0 ? "Pick a house" : !who ? "Pick a name" : <>Everybody go in <small>{night.raidTime(house)} min</small></>}</button><p className="fine">A wrong house warns them, and they leave {COST.warned} minutes earlier.</p></>)}
        </div>
      </aside>
      {!video && !over && fresh > 0 && tab !== "notes" && latest && <button type="button" className="flash card" onClick={() => turn("notes")}><b>{latest.who}</b>{latest.text}</button>}
      {video && <Video key={`${video.cam}:${video.slot}`} night={night} cam={video.cam} slot={video.slot} onClose={() => { setVideo(null); redraw(); }} onMove={(d) => { setVideo(null); setTime(slotTime(video.slot + d)); watch(video.cam, video.slot + d); }} />}
      {brief && <Card title="Finding friend"><p>It is {hm(night.now)}. {night.notes[0].text}</p><p>{night.notes[1].text} {night.notes[2].text}</p>
        <ul className="tips"><li><b>Rewind the city.</b> You have the whole evening from 7 to 11 pm, with every train and every camera.</li><li><b>Find Krish on a camera</b> and click him. Then you know where he went next. Everything you do takes time.</li><li><b>Follow the yellow box.</b> It always tells you what to do next, and every video tells you whether he is on it.</li><li><b>Find the house and the name</b> before the first local leaves.</li></ul><p className="fine">Night {m.seed}, level {m.level}. Every night is new.</p><button type="button" className="follow" autoFocus onClick={() => setBrief(false)}>Start searching</button></Card>}
      {quit && !over && <Card title="Stop searching?"><p>Krish is still out there, and {story ? "you would have to begin this night again" : "this night will not come again"}.</p><button type="button" className="follow" autoFocus onClick={() => setQuit(false)}>Keep searching</button><button type="button" className="follow light" onClick={onClose}>Stop</button></Card>}
      {night.phase === "found" && <Card title="He is here!"><p>{latest?.text}</p>{!night.right && <p>You thought it was {gangOf(night.named).leader}. It was {gangOf(m.culprit).leader} all the time.</p>}<p>There is only one way to get Krish out.</p><button type="button" className="follow" autoFocus onClick={() => onFight(areaOf(m.hideouts[m.hideout], places, areas), m.culprit)}>Go in</button></Card>}
      {(night.phase === "home" || night.phase === "late") && <Truth night={night} story={story} onAgain={onAgain} onClose={onClose} />}
    </>
  );
}
const Card = ({ title, children }: { title: string; children: ReactNode }) => <div className="over"><section className="card setup short case" role="dialog" aria-label={title}><h2>{title}</h2>{children}</section></div>;
/** The gang area in which a house is. */
function areaOf(h: { x: number; z: number }, places: Named[], areas: string[]) { let best = 0, least = Infinity; for (const p of places) { const d = (p[1] - h.x) ** 2 + (p[2] - h.z) ** 2; if (d < least) { least = d; best = p[3]; } } const g = GANGS.find((x) => x.parts.includes(areas[best]))?.id ?? "malad"; return g === "goregaon" ? "malad" : g; }

/** What really happened, once it is over. */
function Truth({ night, story, onAgain, onClose }: { night: Night; story: boolean; onAgain: () => void; onClose: () => void }) {
  const { mystery: m } = night, won = night.phase === "home", g = gangOf(m.culprit), [seeMap, setSeeMap] = useState(false); if (seeMap) return <button type="button" className="start back" onClick={() => setSeeMap(false)}>Back to the story</button>;
  return <Card title={won ? "Krish is home!" : "Too late"}>
    {won ? <span className="stars" role="img" aria-label={`${night.stars} of 3 stars`}>{[1, 2, 3].map((i) => <i key={i} className={i <= night.stars ? "won" : ""}>★</i>)}</span> : <p>At {hm(night.dawn)} they took Krish out of the city. He called from Pune in the morning. He is fine, but he missed the aarti.</p>}
    <p>It was <b>{g.leader}</b> from {g.area}. {MOTIVES[m.culprit]}</p>
    <ol className="truth">{m.stops.map((s) => <li key={s.cam}><time>{hm(s.arrive).replace(" pm", "")}</time><b>{night.cam(s.cam).name}</b><span>{s.out.kind === "train" ? `train to ${s.out.run.toward}` : s.out.kind === "road" ? s.out.vehicle.name : `on foot, ${s.out.way}`}</span></li>)}<li><time /><b>{m.hideouts[m.hideout].name}</b><span>{won ? "found him" : "he was here"}</span></li></ol>
    {won && <p className="fine">Stars: Krish is home{night.right ? ", the right name" : ""}{night.wrong ? "" : ", no wrong house"}.</p>}
    {story ? <button type="button" className="follow" autoFocus onClick={onClose}>Go on</button> : <button type="button" className="follow" autoFocus onClick={onAgain}>{won && m.level < 5 ? `Next night, level ${m.level + 1}` : "A new night"}</button>}<button type="button" className="follow light" onClick={() => setSeeMap(true)}>See the way on the map</button>{!story && <button type="button" className="follow light" onClick={onClose}>Back to the menu</button>}
  </Card>;
}

/** The video of one camera. Clicking a person says who it is. */
function Video({ night, cam, slot, onClose, onMove }: { night: Night; cam: number; slot: number; onClose: () => void; onMove: (d: number) => void }) {
  const clip = useMemo(() => film(night, cam, slot), [night, cam, slot]), here = clip.bodies.findIndex((b) => b.who === "krish" && !b.box), box = useRef<HTMLDivElement>(null), view = useRef<Cctv | null>(null), [t, setT] = useState(0), [stampText, setStamp] = useState(""), [playing, setPlaying] = useState(true), [slow, setSlow] = useState(false), [said, setSaid] = useState(""), [close, setClose] = useState(false), closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; }, [onClose]);
  useEffect(() => { let gone = false; void import("../scene/cctv").then(({ Cctv: Make, stamp }) => { if (gone || !box.current) return; view.current = new Make(box.current, clip, (x) => { setT(x); setStamp(stamp(clip, x)); if (x >= LENGTH) setPlaying(false); }); }); return () => { gone = true; view.current?.dispose(); view.current = null; }; }, [clip]);
  const play = useCallback((on: boolean) => { const v = view.current; if (!v) return; if (on && v.time >= LENGTH) v.seek(0); v.playing = on; setPlaying(on); }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") closing.current(); if (e.code === "Space") { e.preventDefault(); play(!view.current?.playing); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [play]);
  const wide = () => { view.current?.close(-1); setClose(false); }, down = useRef([0, 0]);
  return (
    <div className="video" role="dialog" aria-label={`Camera at ${clip.name}`}>
      <div className="screen" ref={box} onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const v = view.current; if (!v || Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 9) return; const i = v.pick(e.clientX, e.clientY); if (i < 0) { wide(); return; } v.close(i); setClose(true); setSaid(night.point(cam, slot, clip.bodies[i].who)); }} />
      <div className="osd"><b>{clip.name}</b><time>{stampText}</time></div><span className="north" aria-label="North is at the back">N</span>
      {said && <p className="found" role="status">{said}</p>}
      <div className="deck">
        <button type="button" onClick={() => play(!playing)}>{playing ? "Pause" : t >= LENGTH ? "Again" : "Play"}</button>
        <input type="range" aria-label="Time in the video" min={0} max={LENGTH} step={0.05} value={t} onChange={(e) => { play(false); view.current?.seek(Number(e.target.value)); }} />
        <button type="button" aria-pressed={slow} onClick={() => { if (view.current) view.current.rate = slow ? 1 : 0.4; setSlow(!slow); }}>Slow</button>{close && <button type="button" onClick={wide}>Zoom out</button>}
        <button type="button" disabled={slot === 0 || night.phase !== "search"} onClick={() => onMove(-1)}>−10 min</button><button type="button" disabled={slot === SLOTS - 1 || night.phase !== "search"} onClick={() => onMove(1)}>+10 min</button><button type="button" className="done" onClick={onClose}>Close</button>
      </div>
      {!said && (here >= 0 ? <p className="found hint-video">He is on this video! Look for the {wears(night.mystery, night.visit(cam, slot)?.i ?? 0).name}.<button type="button" onClick={() => { const v = view.current; if (!v) return; v.close(here); setClose(true); setSaid(night.point(cam, slot, "krish")); }}>Show me</button></p> : <p className="found hint-video">Krish is not on this video.</p>)}
    </div>
  );
}
