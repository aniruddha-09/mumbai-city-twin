import { useEffect, useRef, useState } from "react";
import { BOOKS, chapter, type Chapter, type Drama } from "../game/drama";
import type { Line } from "../game/lines";
import { clock } from "./normal";
import { Cross } from "./person-card";
import { sound } from "./sound";

export const SoundButton = ({ className = "" }: { className?: string }) => { const [off, setOff] = useState(sound.muted); return <button type="button" className={className} aria-pressed={!off} onClick={() => { sound.setMuted(!off); setOff(!off); }}>{off ? "Sound off" : "Sound on"}</button>; };
const Play = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M7 4.5v15l12-7.5z" /></svg>;

/** A story in chapters: messages on the phone, both bars, and the next chapter. */
export function DramaPanel({ story: s, seen, onPlay, onNew, onClose }: { story: Drama; /** Endings that were reached before. */ seen: string[]; onPlay: (c: Chapter) => void; onNew: () => void; onClose: () => void }) {
  const book = BOOKS[s.id], c = chapter(s), end = s.end ? book.endings[s.end] : null, box = useRef<HTMLElement>(null), [now, setNow] = useState(-1), [sure, setSure] = useState(false), day = c?.day ?? book.days;
  const lines: Line[] = end ? [end.say] : s.tries ? [] : c?.inbox ?? [], key = `${s.id}${s.seed}${s.at}${s.end}`;
  const latest = useRef(lines); useEffect(() => { latest.current = lines; });
  // The messages are read out one after the other, like voice notes.
  useEffect(() => {
    box.current?.scrollTo({ top: 0 }); let on = true; const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    void (async () => { await wait(500); for (const [i, l] of latest.current.entries()) { if (!on) return; setNow(i); sound.play("ting"); await wait(450); if (!on) return; await sound.say(l); await wait(250); } if (on) setNow(-1); })();
    return () => { on = false; sound.hush(); };
  }, [key]);
  const say = (l: Line, i: number) => { setNow(i); void sound.say(l).then(() => setNow((n) => (n === i ? -1 : n))); };
  return (
    <aside ref={box} className="war-room diary drama card" aria-label={book.name}>
      <header><h2>{end ? end.title : book.name}</h2><button type="button" className="x" aria-label="Back to the missions" onClick={onClose}><Cross /></button></header>
      <ol className="ten week" aria-label={`Day ${day} of ${book.days}`}>{Array.from({ length: book.days }, (_, i) => <li key={i} className={i + 1 < day || end ? "gone" : i + 1 === day ? "now" : ""}><span>{i + 1}</span></li>)}</ol>
      {!end && c && <p className="part"><b>Day {c.day}, {c.part.toLowerCase()}</b><span className="purse">₹{s.money}</span></p>}
      {s.at === 0 && !s.tries && !end && <p className="intro">{book.intro}</p>}
      {s.news && !end && <p className="setback" role="status">{s.news}</p>}
      <ul className="inbox voices">{lines.map((l, i) => <li key={`${key}${i}`} className={`from ${now === i ? "on" : ""}`}><button type="button" aria-label={`Hear ${l.who}`} onClick={() => say(l, i)}><Play /></button><div><b>{l.who}</b><p lang="hi-Latn">{l.say}</p><small>{l.en}</small></div></li>)}</ul>
      {end && <p className="after">{end.text}</p>}
      {c && <section className="plans"><button type="button" className="urgent" onClick={() => onPlay(c)}><time>{clock(((c.tale.start * 3600) % 86400))}</time><b>{c.name}</b><small>{c.note}</small><em>{s.tries ? "Try again" : `Play chapter ${s.at + 1}`}</em></button></section>}
      <dl className="trust">{book.bars.map((b, i) => <div key={b} className={s.bars[i] < 25 ? "low" : ""}><dt>{b}</dt><dd><progress max={100} value={s.bars[i]} aria-label={b} /></dd><dd className="does">{book.why[i]}</dd></div>)}</dl>
      {end ? <><h3 className="with">Endings you have seen</h3><ul className="endings">{Object.entries(book.endings).map(([e, x]) => <li key={e} className={e === s.end ? "now" : ""}>{seen.includes(e) ? x.title : "?"}</li>)}</ul><button type="button" className="follow" onClick={onNew}>Play it again, differently</button><button type="button" className="follow light" onClick={onClose}>Back to the missions</button></>
        : s.at > 0 && (sure ? <p className="again">Start again from day 1? <button type="button" onClick={() => { setSure(false); onNew(); }}>Yes, start again</button><button type="button" onClick={() => setSure(false)}>No</button></p> : <button type="button" className="link" onClick={() => setSure(true)}>Start this story again</button>)}
      <SoundButton className="link" />
    </aside>
  );
}
