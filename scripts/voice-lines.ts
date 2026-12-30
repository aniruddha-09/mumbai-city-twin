import { MUMMY, SALUTES } from "../src/data/bungalow";
import { BADA_LINES } from "../src/data/bada";
import { MEMES } from "../src/data/memes";
import { CHEER, COACH, COME, DJ, JOIN, LIFEGUARD, SCENES, TALK, THANKS, TRAINER } from "../src/data/role";
import { VOWS } from "../src/data/wedding";
import { DRIVERS } from "../src/data/people";
import { PILLION } from "../src/data/my-life";
import { BOOKS, chapters, newDrama, type DramaId } from "../src/game/drama";
import { voiceOf, YOU, type Beat, type Line } from "../src/game/lines";

/** Prints every line that can be spoken, once, with the name of its sound file. */
const all = new Map<string, Line>(), add = (l: Line) => all.set(voiceOf(l), l);
const walk = (beats: Beat[]) => { for (const b of beats) if ("ask" in b) { add(b.ask); for (const p of b.picks) { add({ who: YOU, say: p.say, en: p.en, hi: p.hi }); walk(p.then ?? []); } } else add(b); };
DRIVERS.forEach(add); [...MUMMY, ...SALUTES, ...MEMES.map((m) => m.line), ...BADA_LINES].forEach(add);
[...Object.values(TALK).flat(), ...Object.values(COME).map((c) => ({ who: YOU, ...c })), ...THANKS, CHEER.win, CHEER.lose, DJ, TRAINER, COACH, LIFEGUARD, ...Object.values(JOIN)].forEach(add); Object.values(SCENES).forEach((b) => walk(b)); Object.values(VOWS).forEach((b) => walk(b));
for (const id of Object.keys(BOOKS) as DramaId[]) {
  Object.values(BOOKS[id].endings).forEach((e) => add(e.say));
  const ends = Object.keys(BOOKS[id].endings).map((e) => `end:${e}`), friends = [["Krish", "Anand"], ["Krish", "Vedant"], ["Anand", "Vedant"]];
  for (let seed = 1; seed <= 24; seed++) for (const end of ends) for (const f of friends) for (const bars of [[60, 60], [30, 30]] as [number, number][]) for (const c of chapters({ ...newDrama(id, seed), bars, marks: [...f, "krish", "didi", "bed", end] })) {
    c.inbox.forEach(add); const t = c.tale; if (t.pillion) for (const [say, en, hi] of [PILLION.start, PILLION.off, ...PILLION.bump]) add({ who: t.pillion, say, en, hi });
    if (t.words) { const w = t.words; [w.hello, w.beaten, w.boast].forEach(add); for (const [say, en, hi] of w.picks) add({ who: YOU, say, en, hi }); }
    for (const s of t.stages) { const a = s.activity!; if (a.kind === "scene") walk(a.beats); else if (a.kind === "tail" || a.kind === "escape") a.lines.forEach(add); }
  }
}
export const lines = [...all].map(([id, l]) => ({ id, who: l.who, hi: l.hi }));
if (process.argv[2] === "print") console.log(JSON.stringify(lines));
