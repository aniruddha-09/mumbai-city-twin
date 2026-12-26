import { useMemo, useState, type ReactNode } from "react";
import type { City } from "../sim/city";
import type { Seat } from "../data/sights";
import type { Place } from "../scene/world";

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").trim();
/** Drops vowels and doubled letters, so that Goregoan still finds Goregaon. */
const loose = (s: string) => plain(s).split(/\s+/).map((w) => w[0] + w.slice(1).replace(/[aeiouhy]/g, "").replace(/(.)\1+/g, "$1")).join(" ");
/** Any point as a place, with its area and stations taken from the nearest local name. */
function asPlace(name: string, x: number, z: number, places: Place[]): Place { let near = places[0], d = Infinity; for (const p of places) { const e = Math.hypot(p[1] - x, p[2] - z); if (e < d) { d = e; near = p; } } return [name, x, z, near[3], near[4], near[5], 0]; }
type Entry = { place: Place; where: string; station: boolean; kind?: string; name: string; all: string; rough: string };

function find(entries: Entry[], text: string) {
  const words = plain(text).split(/\s+/).filter(Boolean), rough = loose(text).split(" ").filter((w) => w.length > 1); if (!words.length) return [];
  let hits = entries.filter((e) => words.every((w) => ` ${e.all}`.includes(` ${w}`)));
  if (!hits.length && rough.length) hits = entries.filter((e) => rough.every((w) => ` ${e.rough}`.includes(` ${w}`)));
  const q = words.join(" "), r = rough.join(" "), score = (e: Entry) => (e.name === q || e.rough.startsWith(`${r} `) && loose(e.name) === r ? 0 : e.name.startsWith(q) ? 2 : e.name.includes(q) ? 3 : 4) - (e.station || e.kind ? 1 : 0);
  return hits.sort((a, b) => score(a) - score(b) || b.place[6] - a.place[6]).slice(0, 6);
}

export function Search({ city, places, areas, seats, label, id, focus, onPick, children }: { city: City; places: Place[]; areas: string[]; seats: Seat[]; label: string; id: string; focus?: boolean; onPick: (p: Place) => void; children?: ReactNode }) {
  const [text, setText] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const entries = useMemo(() => {
    const entry = (place: Place, station: boolean, kind?: string): Entry => { const all = `${place[0]} ${areas[place[3]]} ${city.stations[place[4]].name}`; return { place, station, kind, where: station ? "Station" : `${kind ? `${kind}, ` : ""}${areas[place[3]]}`, name: plain(place[0]), all: plain(all), rough: loose(all) }; };
    const stations = city.stations.map((s) => asPlace(s.name, s.x, s.z, places));
    return places.length ? [...stations.map((p) => entry(p, true)), ...seats.map((s) => entry(asPlace(s.name, s.x, s.z, places), false, s.kind === "college" ? "College" : "Famous place")), ...places.filter((p) => !seats.some((s) => s.name === p[0])).map((p) => entry(p, false))] : [];
  }, [city, places, areas, seats]);
  const found = useMemo(() => find(entries, text), [entries, text]), pick = (e: Entry | undefined) => { if (!e) return; setText(""); setOpen(false); onPick(e.place); };
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); pick(found[at]); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <input type="text" role="combobox" aria-label={label} autoFocus={focus} aria-expanded={open && !!text} aria-controls={id} aria-activedescendant={open && found[at] ? `${id}-${at}` : undefined} placeholder={label} autoComplete="off" value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(0, Math.min(found.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); } if (e.key === "Escape") setText(""); }} />
      {open && plain(text) && <ul id={id} role="listbox">{found.map((e, i) => <li key={`${e.place[0]}${e.place[1]}${e.station}`} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerDown={(x) => x.preventDefault()} onClick={() => pick(e)}><b>{e.place[0]}</b><span>{e.where}</span></li>)}{!found.length && <li className="none">No place with that name. Try a nearby bus stop or station.</li>}</ul>}
      {children}
    </form>
  );
}
