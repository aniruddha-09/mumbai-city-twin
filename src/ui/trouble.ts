import type { IncidentKind, Scene } from "../sim/simulation";

/** What each kind of trouble is called, and who comes to sort it out. */
export const TROUBLE: Record<IncidentKind, { name: string; help: string }> = {
  fight: { name: "Street fight", help: "Police" },
  accident: { name: "Accident", help: "Ambulance" },
  fire: { name: "Fire", help: "Fire engine" },
  march: { name: "Morcha", help: "" },
  roadworks: { name: "Road dug up", help: "" },
  breakdown: { name: "Train breakdown", help: "" },
};

const mins = (m: number) => (m < 1 ? "under a minute" : `${Math.ceil(m)} min`);
export function progress(s: Scene) {
  const { help } = TROUBLE[s.kind];
  if (s.kind === "roadworks") return "Shut until you clear it";
  if (s.kind === "march") return `Ends in ${mins(s.minutes)}`;
  if (s.kind === "breakdown") return `Moving again in ${mins(s.minutes)}`;
  if (s.phase === "called") return `${help} called`;
  return s.phase === "coming" ? `${help} ${mins(s.minutes)} away` : `${help} there, ${mins(s.minutes)} left`;
}
