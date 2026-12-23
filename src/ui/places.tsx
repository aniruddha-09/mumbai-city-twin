import { useMemo, useState } from "react";
import type { City } from "../sim/city";
import type { Around } from "../sim/messages";
import type { IncidentKind } from "../sim/simulation";
import type { Place } from "../scene/world";
import { count } from "./normal";
import { Cross } from "./person-card";
import { ICONS, KINDS, TROUBLE } from "./trouble";

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").trim();
/** Drops vowels and doubled letters, so that Goregoan still finds Goregaon. */
const loose = (s: string) => plain(s).split(/\s+/).map((w) => w[0] + w.slice(1).replace(/[aeiouhy]/g, "").replace(/(.)\1+/g, "$1")).join(" ");
type Entry = { place: Place; where: string; station: boolean; name: string; all: string; rough: string };

function find(entries: Entry[], text: string) {
  const words = plain(text).split(/\s+/).filter(Boolean), rough = loose(text).split(" ").filter((w) => w.length > 1); if (!words.length) return [];
  let hits = entries.filter((e) => words.every((w) => ` ${e.all}`.includes(` ${w}`)));
  if (!hits.length && rough.length) hits = entries.filter((e) => rough.every((w) => ` ${e.rough}`.includes(` ${w}`)));
  const q = words.join(" "), r = rough.join(" "), score = (e: Entry) => (e.name === q || e.rough.startsWith(`${r} `) && loose(e.name) === r ? 0 : e.name.startsWith(q) ? 2 : e.name.includes(q) ? 3 : 4) - (e.station ? 1 : 0);
  return hits.sort((a, b) => score(a) - score(b) || b.place[6] - a.place[6]).slice(0, 6);
}

export function Search({ city, places, areas, onPick }: { city: City; places: Place[]; areas: string[]; onPick: (p: Place) => void }) {
  const [text, setText] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const entries = useMemo(() => {
    const entry = (place: Place, station: boolean): Entry => { const all = `${place[0]} ${areas[place[3]]} ${city.stations[place[4]].name}`; return { place, station, where: station ? "Station" : areas[place[3]], name: plain(place[0]), all: plain(all), rough: loose(all) }; };
    const stations = city.stations.map((s): Place => { let near = places[0], d = Infinity; for (const p of places) { const e = Math.hypot(p[1] - s.x, p[2] - s.z); if (e < d) { d = e; near = p; } } return [s.name, s.x, s.z, near[3], near[4], near[5], 0]; });
    return places.length ? [...stations.map((p) => entry(p, true)), ...places.map((p) => entry(p, false))] : [];
  }, [city, places, areas]);
  const found = useMemo(() => find(entries, text), [entries, text]), pick = (e: Entry | undefined) => { if (!e) return; setText(""); setOpen(false); onPick(e.place); };
  return (
    <form className="card search" role="search" onSubmit={(e) => { e.preventDefault(); pick(found[at]); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <input type="text" role="combobox" aria-label="Find your area" aria-expanded={open && !!text} aria-controls="found" aria-activedescendant={open && found[at] ? `found-${at}` : undefined} placeholder="Find your area" autoComplete="off" value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(0, Math.min(found.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); } if (e.key === "Escape") setText(""); }} />
      {open && plain(text) && <ul id="found" role="listbox">{found.map((e, i) => <li key={`${e.place[0]}${e.place[1]}${e.station}`} id={`found-${i}`} role="option" aria-selected={i === at} onPointerDown={(x) => x.preventDefault()} onClick={() => pick(e)}><b>{e.place[0]}</b><span>{e.where}</span></li>)}{!found.length && <li className="none">No place with that name. Try a nearby bus stop or station.</li>}</ul>}
    </form>
  );
}

export function PlaceCard({ place, around, city, areas, onTrouble, onFollow, onClose }: { place: Place; around: Around | null; city: City; areas: string[]; onTrouble: (kind: IncidentKind | "flood") => void; onFollow: () => void; onClose: () => void }) {
  const near = city.stations[place[4]], km = Math.hypot(near.x - place[1], near.z - place[2]) / 10, flow = around?.flow ?? 1;
  return (
    <section className="card place" aria-label={place[0]}>
      <header><h2>{place[0]}</h2><button type="button" className="x" aria-label="Close" onClick={onClose}><Cross /></button></header>
      <p className="compare">{km < 0.05 ? `Station in ${areas[place[3]]}.` : <>{areas[place[3]]}. {near.name} station is {km < 0.95 ? `${Math.max(1, Math.round(km * 10)) * 100} m` : `${km.toFixed(1)} km`} away.</>}</p>
      <dl><div><dt>People about</dt><dd>{count(around?.people ?? 0)}</dd></div><div className={around?.stuck ? "bad" : ""}><dt>Stuck</dt><dd>{count(around?.stuck ?? 0)}</dd></div><div className={flow < 0.4 ? "bad" : ""}><dt>Traffic</dt><dd>{flow > 0.75 ? "Clear" : flow > 0.55 ? "Busy" : flow > 0.4 ? "Slow" : "Jammed"}</dd></div></dl>
      <h3>Make trouble here</h3>
      <div className="here-tools">{([...KINDS.filter((k) => k !== "breakdown"), "flood"] as (IncidentKind | "flood")[]).map((k) => <button key={k} type="button" onClick={() => onTrouble(k)}>{ICONS[k]}{k === "flood" ? "Flood" : { ...TROUBLE, roadworks: { name: "Dig up" }, fight: { name: "Fight" } }[k].name}</button>)}</div>
      <button type="button" className="plain" onClick={onFollow}>Follow someone here</button>
    </section>
  );
}
