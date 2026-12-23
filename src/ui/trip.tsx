import { useState } from "react";
import type { City } from "../sim/city";
import type { Leg, Plan } from "../sim/simulation";
import { clock } from "./normal";
import { Cross } from "./person-card";
import { Legs } from "./legs";

const total = (m: number) => (m < 60 ? `${Math.max(1, Math.round(m))} min` : `${Math.floor(Math.round(m) / 60)} hr ${Math.round(m) % 60} min`);

/** Compares the train with a car for one trip, and keeps up with what happens on the way. */
export function TripCard({ from, plan, first, time, city, onLegs, onClose }: { from: string; plan: Plan | null; first: Plan | null; time: number; city: City; onLegs: (way: "transit" | "drive") => void; onClose: () => void }) {
  const [way, setWay] = useState<"transit" | "drive">("transit"), now = plan?.[way], late = now && first?.[way] ? Math.round(now.minutes - first[way].minutes) : 0;
  return (
    <div className="trip" aria-live="polite">
      <header><h3>From {from}</h3><button type="button" className="x" aria-label="Close directions" onClick={onClose}><Cross /></button></header>
      <div className="ways" role="group" aria-label="Way to travel">{(["transit", "drive"] as const).map((w) => <button key={w} type="button" aria-pressed={way === w} onClick={() => { setWay(w); onLegs(w); }}><span>{w === "transit" ? "Train and bus" : "Car"}</span><b>{plan ? (plan[w] ? total(plan[w].minutes) : "No way") : "…"}</b></button>)}</div>
      {now && <p className="eta">Leave now, arrive <b>{clock(time + now.minutes * 60)}</b>{late >= 3 && <span>{late} min longer than when you first asked</span>}{late <= -3 && <em>{-late} min shorter than when you first asked</em>}</p>}
      {now && <Legs legs={now.legs as Leg[]} city={city} />}
    </div>
  );
}
