import day from "../data/normal-day.json";
import type { Totals } from "../sim/simulation";

export const DAY = 24 * 3600, OPEN = day.start, SLOT = day.every, SLOTS = day.stuck.length;
/** Which ten-minute slot of the day a moment falls in, counted from 5 am. */
export const slotOf = (time: number) => Math.floor((((time - OPEN) % DAY) + DAY) % DAY / SLOT);

/** What a day with nothing shut looks like at this moment. */
export function normalAt(time: number): Totals {
  const i = slotOf(time), j = Math.min(SLOTS - 1, i + 1), t = (((time - OPEN) % DAY) % SLOT) / SLOT, mix = (a: number, b: number) => a + (b - a) * t;
  return { time, travelling: mix(day.travelling[i], day.travelling[j]), stuck: mix(day.stuck[i], day.stuck[j]), detours: 0, trip: mix(day.trip[i], day.trip[j]), areas: day.areas[i].map((a, k) => mix(a, day.areas[j][k])) };
}
export const normalStuck = day.stuck;

export function clock(time: number) {
  const m = Math.floor(time / 60) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
export const count = (n: number) => Math.round(n).toLocaleString("en-IN");
