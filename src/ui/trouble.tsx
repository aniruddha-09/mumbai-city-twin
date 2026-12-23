import type { ReactNode } from "react";
import type { City } from "../sim/city";
import type { IncidentKind, Scene } from "../sim/simulation";

/** What each kind of trouble is called, what to tell people who are placing it, and who comes to sort it out. */
export const TROUBLE: Record<IncidentKind, { name: string; button: string; pick: string; help: string }> = {
  fight: { name: "Street fight", button: "Start a fight", pick: "Pick a road for the fight", help: "Police" },
  accident: { name: "Accident", button: "Cause an accident", pick: "Pick a road for the accident", help: "Ambulance" },
  fire: { name: "Fire", button: "Start a fire", pick: "Pick a road for the fire", help: "Fire engine" },
  march: { name: "Morcha", button: "Send a morcha", pick: "Pick where the morcha starts", help: "" },
  roadworks: { name: "Road dug up", button: "Dig up a road", pick: "Pick a road to dig up", help: "" },
  breakdown: { name: "Train breakdown", button: "Break a train", pick: "Pick a spot, the nearest train breaks down", help: "" },
};
export const KINDS = Object.keys(TROUBLE) as IncidentKind[];

const mins = (m: number) => (m < 1 ? "under a minute" : `${Math.ceil(m)} min`);
export function progress(s: Scene) {
  const { help } = TROUBLE[s.kind];
  if (s.kind === "roadworks") return "Shut until you clear it";
  if (s.kind === "march") return `Ends in ${mins(s.minutes)}`;
  if (s.kind === "breakdown") return `Moving again in ${mins(s.minutes)}`;
  if (s.phase === "called") return `${help} called`;
  return s.phase === "coming" ? `${help} ${mins(s.minutes)} away` : `${help} there, ${mins(s.minutes)} left`;
}
export const title = (kind: IncidentKind, where: string | undefined, city: City, line = -1) => (kind === "breakdown" ? (line >= 0 ? `${city.lines[line].name} train broken down` : "Train broken down") : where ? `${TROUBLE[kind].name}, ${where}` : TROUBLE[kind].name);

const Svg = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">{children}</svg>;
export const ICONS: Record<IncidentKind | "station" | "flood", ReactNode> = {
  station: <Svg><path d="M3 5h18v9H3z" fill="#ffc917" /><path d="M7 14v6M17 14v6M7 9.500h10" /></Svg>,
  flood: <Svg><path d="M8 3h8l1.500 9h-11z" fill="#c9c3b6" /><path d="M2 15q2.500-2.500 5 0t5 0 5 0 5 0M2 20q2.500-2.500 5 0t5 0 5 0 5 0" stroke="#2b93ba" strokeWidth="2.200" /></Svg>,
  fight: <Svg><circle cx="6" cy="5" r="2.500" fill="#e4572e" /><circle cx="18" cy="5" r="2.500" fill="#5ab6c9" /><path d="M6 8v7l-3 6M6 15l3 6M18 8v7l-3 6M18 15l3 6M6 10.500l6-1M18 10.500l-5 2" /></Svg>,
  accident: <Svg><path d="M1.500 17v-4l2-1 1.500-4h4l2 5v4z" fill="#5ab6c9" /><path d="M22.500 17v-4l-2-1-1.500-4h-4l-2 5v4z" fill="#ffc917" /><path d="M12 2v4M8 3l1.500 2.500M16 3l-1.500 2.500" stroke="#cf1f2b" /></Svg>,
  fire: <Svg><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2 3.500C12 9 12.500 6 12 2z" fill="#ff8420" /></Svg>,
  march: <Svg><path d="M5 21V3" /><path d="M5 3h14l-3 4 3 4H5z" fill="#ffc917" /><path d="M10 21v-4M15 21v-4M20 21v-4" /></Svg>,
  roadworks: <Svg><path d="M10 3h4l5 17H5z" fill="#ff7a2f" /><path d="M8.300 9h7.400M6.800 14.500h10.400M2.500 20.500h19" /></Svg>,
  breakdown: <Svg><rect x="5" y="2.500" width="14" height="15" rx="2.500" fill="#ffc917" /><path d="M5 10h14M8 21l2-3.500M16 21l-2-3.500M12 5v2.500" /></Svg>,
};
