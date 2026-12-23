import type { City } from "../sim/city";
import type { Person } from "../sim/messages";
import { DRIVING, ON_TRAIN, QUEUEING, RIDING, WALKING } from "../sim/simulation";
import { clock } from "./normal";

const VERB = { walk: "Walk", ride: "Bus or auto", drive: "Drive", train: "" };

function doing(p: Person, city: City, trainLines: number[]) {
  if (p.done) return `Reached ${p.to}`;
  switch (p.state) {
    case ON_TRAIN: return `On a ${city.lines[trainLines[p.train]]?.name ?? "train"} train near ${p.place}`;
    case QUEUEING: return p.waited >= 1 ? `Waiting at ${p.place} for ${Math.round(p.waited)} min` : `On the platform at ${p.place}`;
    case DRIVING: return p.stuck ? `Stuck in traffic in ${p.place}` : `Driving through ${p.place}`;
    case RIDING: return p.stuck ? `Stuck in traffic in ${p.place}` : `On a bus or auto in ${p.place}`;
    case WALKING: return `Walking in ${p.place}`;
    default: return `Changing at ${p.place}`;
  }
}

export function PersonCard({ person: p, time, city, trainLines, onClose, onAnother }: { person: Person; time: number; city: City; trainLines: number[]; onClose: () => void; onAnother: () => void }) {
  const left = p.legs.reduce((n, l) => n + l.minutes, 0), total = (time - p.left) / 60 + left, late = Math.round(total - p.before), legs = p.legs.filter((l) => l.minutes >= 1);
  return (
    <section className="card person" aria-label="Person you are following">
      <header><h2>{p.from} to {p.to}</h2><button type="button" className="x" aria-label="Stop following" onClick={onClose}><Cross /></button></header>
      <p className={p.stuck ? "doing bad" : "doing"} aria-live="polite">{doing(p, city, trainLines)}</p>
      {!p.done && <>
        <p className="eta"><b>{clock(time + left * 60)}</b> arrival{late >= 3 && <span>{late} min later than when you started following</span>}{late <= -3 && <em>{-late} min sooner than expected</em>}</p>
        <ol>{legs.slice(0, 7).map((l, i) => (
          <li key={i} className={l.mode} style={l.mode === "train" ? { ["--c" as string]: city.lines[l.line].colour } : undefined}>
            <span>{l.mode === "train" ? `${city.lines[l.line].name} to ${l.to}` : l.mode === "walk" ? `Walk to ${l.to}` : `${VERB[l.mode]} to ${l.to}`}</span><b>{Math.round(l.minutes)} min</b>
          </li>))}</ol>
      </>}
      <button type="button" className="plain" onClick={onAnother}>Follow someone else</button>
    </section>
  );
}
export const Cross = () => <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;
