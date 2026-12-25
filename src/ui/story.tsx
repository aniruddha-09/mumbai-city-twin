import { useEffect, useRef, useState } from "react";
import { GANGS, gangOf, OURS } from "../data/gangs";
import { CIRCLES, DAYS_LEFT, ENDINGS, MERCY, SKY, WEEK } from "../data/ten-days";
import type { DayKind } from "../game/journey";
import { angry, cards, CIRCLE_IDS, endingOf, epilogue, INVITE, krishAway, skyOf, weekday, type Bed, type Card, type EndingSeen, type Saga } from "../game/saga";
import { Cross } from "./person-card";

const Sky = ({ kind }: { kind: DayKind }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{kind === "normal" ? <><circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></> : kind === "rain" ? <><path d="M7 14a4 4 0 1 1 .7-7.9A5 5 0 0 1 17.4 8 3 3 0 0 1 17 14z" fill="currentColor" stroke="none" /><path d="M8 17l-1 4M12.5 17l-1 4M17 17l-1 4" /></> : <><rect x="6" y="3" width="12" height="13" rx="2" /><path d="M6 10h12M8 20l2-4M16 20l-2-4" /><path d="M3 21L21 3" strokeWidth="2.5" /></>}</svg>;
const Hearts = ({ n }: { n: number }) => <span className="hearts" role="img" aria-label={`${n} of 3`}>{[1, 2, 3].map((i) => <svg key={i} viewBox="0 0 20 18" width="17" height="15" className={i <= n ? "full" : ""}><path d="M10 17S1.5 11.5 1.5 6A4.3 4.3 0 0 1 10 4.2 4.3 4.3 0 0 1 18.5 6C18.5 11.5 10 17 10 17Z" /></svg>)}</span>;
/** A message on the phone. Everything before the colon is who wrote it. */
const Message = ({ text }: { text: string }) => { const m = /^([A-Z][\w' ]{1,24}): (.*)$/s.exec(text); return <li className={m ? "from" : "fact"}>{m && <b>{m[1]}</b>}<p>{m ? m[2] : text}</p></li>; };
const PARTS = { morning: "Morning", evening: "Evening", night: "Night", over: "Visarjan" };

/** The ten days before visarjan: what happened, who is with you, and what to do next. */
export function StoryPanel({ saga: s, seen, onPlay, onRest, onAnswer, onSleep, onNew, onClose }: { saga: Saga; /** Endings that were reached before. */ seen: EndingSeen; onPlay: (c: Card) => void; onRest: () => void; onAnswer: (invite: boolean) => void; onSleep: (bed: Bed) => void; onNew: () => void; onClose: () => void }) {
  const box = useRef<HTMLElement>(null), all = cards(s), sky = skyOf(s, s.day), foes = angry(s), [sure, setSure] = useState(false), must = all.length === 1 && all[0].urgent, over = s.part === "over";
  useEffect(() => { box.current?.scrollTo({ top: 0 }); }, [s]);
  return (
    <aside ref={box} className="war-room diary card" aria-label="Ten days to visarjan">
      <header><h2>{over ? endingOf(s).title : s.day === DAYS_LEFT ? "Visarjan" : `Day ${s.day}, ${weekday(s.day)}`}</h2><button type="button" className="x" aria-label="Back to the city" onClick={onClose}><Cross /></button></header>
      <ol className="ten" aria-label={`Day ${s.day} of ${DAYS_LEFT}`}>{WEEK.map((_, i) => <li key={i} className={`${i + 1 < s.day || over ? "gone" : i + 1 === s.day ? "now" : ""}`}><span>{i + 1}</span></li>)}</ol>
      {over ? <Ending s={s} seen={seen} onNew={onNew} onClose={onClose} /> : <>
        <p className="part"><b>{PARTS[s.part]}</b>{s.day > 1 && s.day < DAYS_LEFT && <span className={sky}><Sky kind={sky} />{SKY[sky].name}</span>}<span className="purse">₹{s.money}</span></p>
        {s.news.length > 0 && <ul className="inbox" aria-live="polite">{s.news.map((n, i) => <Message key={`${s.day}${s.part}${i}`} text={n} />)}</ul>}
        {s.ask ? <section className="mercy"><h3>{MERCY.ask.replace("{leader}", gangOf(s.ask).leader)}</h3>
            <button type="button" disabled={s.money < INVITE} onClick={() => onAnswer(true)}><b>{MERCY.invite.text}</b><small>{s.money < INVITE ? `You need ₹${INVITE}` : MERCY.invite.note.replace("{price}", String(INVITE))}</small></button>
            <button type="button" onClick={() => onAnswer(false)}><b>{MERCY.shame.text}</b><small>{MERCY.shame.note.replace("{leader}", gangOf(s.ask).leader)}</small></button></section>
          : s.part === "night" ? <Night s={s} onSleep={onSleep} />
          : <section className="plans"><h3>{must ? (s.taken ? "Drop everything" : "Everybody is waiting") : s.part === "morning" ? "Where do you go?" : "And tonight?"}</h3>
              {all.map((c) => <button key={c.id} type="button" className={c.urgent ? "urgent" : ""} disabled={!!c.off} onClick={() => onPlay(c)}><time>{c.time}</time><b>{c.name}</b><small>{c.off ?? c.note}</small><em>{c.gain}</em></button>)}
              {!must && <button type="button" className="rest" onClick={onRest}>{s.part === "morning" ? "Sleep until noon" : "Stay at home"}</button>}</section>}
        <h3 className="with">Who is with you</h3>
        <dl className="circles">{CIRCLE_IDS.map((c) => <div key={c} className={s.hearts[c] ? "" : "gone"}><dt>{CIRCLES[c].name}</dt><dd><Hearts n={s.hearts[c]} /></dd><dd className="does">{c === "building" && krishAway(s) && s.hearts[c] ? "Krish is asleep, the others come" : c === "rishiraj" && s.hearts[c] === 1 ? "One more heart and Rishiraj comes to help" : s.hearts[c] ? CIRCLES[c].good : CIRCLES[c].bad}</dd></div>)}</dl>
        <h3 className="with">Leaders</h3>
        <p className="moods">{foes.map((id) => <span key={id} className="foe"><i style={{ background: gangOf(id).colour }} />{gangOf(id).leader} {s.anger[id] === 3 ? "is furious" : "is angry"}</span>)}{s.guests.map((id) => <span key={id}><i style={{ background: gangOf(id).colour }} />{gangOf(id).leader} comes as a friend</span>)}{!foes.length && !s.guests.length && "Nobody is angry with you today."}</p>
        <p className="fine">{s.own.length} of {GANGS.length} areas are <i className="ours" style={{ background: OURS.colour }} /> yours{s.flowers ? ", flowers are ready" : ""}{s.dhol ? ", the dhol is booked" : ""}.</p>
        {sure ? <p className="again">Start again from day 1? <button type="button" onClick={() => { setSure(false); onNew(); }}>Yes, start again</button><button type="button" onClick={() => setSure(false)}>No</button></p> : <button type="button" className="link" onClick={() => setSure(true)}>Start a new story</button>}
      </>}
    </aside>
  );
}

/** Where to sleep, and what is known about tomorrow. */
function Night({ s, onSleep }: { s: Saga; onSleep: (b: Bed) => void }) {
  const next = s.day + 1, sky = skyOf(s, next);
  return <section className="plans"><h3>Where do you sleep?</h3><p className="tomorrow"><Sky kind={sky} /><span><b>Tomorrow: {next === DAYS_LEFT ? "visarjan" : `${weekday(next)}, ${SKY[sky].name.toLowerCase()}`}</b>{sky !== "normal" && ` ${SKY[sky].note}`}</span></p>
    <button type="button" onClick={() => onSleep("goregaon")}><b>Goregaon</b><small>Close to the office and the dogs, far from college.</small></button><button type="button" onClick={() => onSleep("virar")}><b>Virar</b><small>Close to college, far from everything else.</small></button></section>;
}

function Ending({ s, seen, onNew, onClose }: { s: Saga; seen: EndingSeen; onNew: () => void; onClose: () => void }) {
  const ids = Object.keys(ENDINGS) as (keyof typeof ENDINGS)[];
  return <section className="ending"><p>{endingOf(s).text}</p><p className="walked"><b>{s.crowd}</b> people walked with Bappa</p><ul>{epilogue(s).map((e) => <li key={e}>{e}</li>)}</ul>
    <h3 className="with">Endings you have seen</h3><ul className="endings">{ids.map((e) => <li key={e} className={e === s.end ? "now" : ""}>{seen.includes(e) ? ENDINGS[e].title : "?"}</li>)}</ul>
    <button type="button" className="follow" onClick={onNew}>Live ten other days</button><button type="button" className="follow light" onClick={onClose}>Back to the city</button></section>;
}
