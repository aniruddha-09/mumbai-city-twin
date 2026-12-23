import type { City } from "../sim/city";
import type { Leg } from "../sim/simulation";

const VERB = { walk: "Walk", ride: "Bus or auto", drive: "Drive", train: "" };
export function Legs({ legs, city }: { legs: Leg[]; city: City }) {
  return (
    <ol className="legs">{legs.filter((l) => l.minutes >= 1).slice(0, 8).map((l, i) => (
      <li key={i} className={l.mode} style={l.mode === "train" ? { ["--c" as string]: city.lines[l.line].colour } : undefined}>
        <span>{l.mode === "train" ? `${city.lines[l.line].name} to ${l.to}` : `${VERB[l.mode]} to ${l.to}`}</span><b>{Math.round(l.minutes)} min</b>
      </li>))}</ol>
  );
}
