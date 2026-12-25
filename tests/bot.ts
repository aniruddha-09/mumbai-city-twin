import fs from "node:fs";
import { Journey, START_TIME, turn, type Stand, type DayKind, type View } from "../src/game/journey";
import { Revenge } from "../src/game/battle";
import { Escape, Scene, Tail } from "../src/game/acts";
import { Story } from "../src/game/story";
import { battleTale, rescueTale } from "../src/game/war";
import { doorAt } from "../src/game/coach";
import { QUESTIONS, TALES, type Tale } from "../src/data/my-life";
import { Town } from "../src/game/town";
import { Track, unpack, type City } from "../src/sim/city";
import { place } from "../src/sim/scenarios";
import { Simulation, type Closures } from "../src/sim/simulation";

export const city: City = JSON.parse(fs.readFileSync("public/city.json", "utf8"));
export const blocks = unpack(new Uint8Array(fs.readFileSync("public/buildings.bin")).buffer, 7);
export const town = new Town(city, blocks);
export const HOME = { name: "Oshiwara BEST Colony", x: -53.7, z: -59.9 }, WORK = { name: "Lower Parel office", x: -66.6, z: 113 };
export const at = (name: string, lon: number, lat: number) => { const [x, z] = place(lon, lat); return { name, x, z }; };
const tracks = city.lines.map((l) => new Track(l.path));

/** Plays a whole morning. lazy never leaves home. */
export function play(day: DayKind, lazy = false, home = HOME, work = WORK, tale?: Tale, sleepy = false, answers: boolean[] = []) {
  const sim = new Simulation(city, 8000); if (tale && tale.start > 12) sim.skipTo((tale.start - 2.2) * 3600); while (sim.time < (tale ? tale.start * 3600 : START_TIME)) sim.step();
  const n = sim.state.length, xz = new Float32Array(n * 2), angle = new Float32Array(n), kind = new Uint8Array(n), trains = new Float32Array(sim.trainLine.length * 3), spot = [0, 0, 0], log: string[] = [];
  let seed = 5; const game = tale ? new Story(town, [...sim.trainLine], tale, () => ((seed = (seed * 16807) % 2147483647) / 2147483647)) : new Journey(town, [...sim.trainLine], home, work, day), DT = 0.05; let owed = 0, told = game.trouble, mode = "", said: string | undefined, stop: Stand | undefined; const shut = (): Closures => ({ stations: [], lines: [], roads: [], ...game.trouble }); sim.close(shut());
  for (let clock = 0; clock < (tale ? 640 : 1500) && game.mode !== "over"; clock += DT) {
    if (game.trouble !== told) { told = game.trouble; sim.close(shut()); }
    owed += game.rate * DT; while (owed >= 4) { sim.step(); owed -= 4; } sim.snapshot(xz, angle, kind, trains);
    const roads = Float32Array.from(city.roads, (r, i) => (Math.min(sim.roadSpeed[i * 2], sim.roadSpeed[i * 2 + 1]) * 360) / r[2]);
    const view: View = { time: sim.time, trains, roads, scenes: sim.scenes(), place: (t) => { tracks[sim.trainLine[t]].point(trains[t * 3], spot); return spot; } };
    const input = { x: 0, y: 0, run: false, look: 0 };
    const act = game instanceof Story ? game.act : null;
    if (act instanceof Scene) { const [a, b] = act.options(); if (a && Math.round(clock / DT) % 6 === 0) act.press(b && answers.shift() ? b.id : a.id); }
    else if (act && !lazy) {
      if (act instanceof Escape && act.options()[0] && !act.options()[0]!.off) act.press("shove");
      const p = game.path; let i = 2; while (i < p.length - 2 && Math.hypot(p[i] - game.x, p[i + 1] - game.z) < 0.08) i += 2; const dir = turn(Math.atan2(p[i + 1] - game.z, p[i] - game.x) - game.yaw), d = act instanceof Tail ? Math.hypot(act.who.x - game.x, act.who.z - game.z) : 9;
      if (!sleepy && p.length > 3 && !(act instanceof Tail && (act.looks > 0 || act.warn > 0 || d < 0.6))) { input.x = Math.sin(dir); input.y = Math.cos(dir); input.run = act instanceof Escape || d > 1.3; }
    } else if (!lazy && game.mode === "walk") {
      const h = game.hud(view), here = game.platform(), s = game.steps[game.step];
      if (h.lift) { const to = (game as Story).goal.floor; if (h.lift.at !== to && h.lift.to !== to) game.press(`floor:${to}`, view); }
      if (sleepy && (game as Story).matter) { /* stands there */ } else if (h.main?.id === "job") game.press("job", view); else if (h.main?.id === "cricket" && h.task.startsWith("Play cricket")) game.press("cricket", view); else if (h.main?.id === "leave") game.press("leave", view); else if (h.main?.id === "call" && !h.main.off) game.press("call", view); else if (h.main?.id === "ride" && !(sleepy && (game as Story).matter)) game.press("ride", view); else if (h.main?.id === "throw") { if (Math.round(clock / DT) % 40 === 0) game.press("throw", view); }
      else if (h.task === "Catch Simba!") { const d = game.cast[1], dir = Math.atan2(d.z - game.z, d.x - game.x); input.x = Math.sin(turn(dir - game.yaw)); input.y = Math.cos(turn(dir - game.yaw)); input.run = true; }
      else if (h.task.startsWith("Play with")) { /* the dogs are bringing the ball back */ }
      else if (h.main?.id === "board" && s.kind === "train" && here?.side === s.side && h.main.text.includes(game.destination(s.line, s.side))) { if (Math.round(clock / DT) % 4 === 0) game.press("board", view); }
      else if (h.main?.id === "auto" && !h.main.off && game.far() > 9) game.press("auto", view);
      else if (h.main?.id === "bus" && !h.main.off && game.far() > 8 && game.steps[game.step].kind === "walk") game.press("bus", view);
      else if (!h.task.startsWith("Wait")) {
        if (game.far() < 8 || game.steps[game.step].kind !== "walk") stop = undefined; else if (game.far() > 9.5) stop ??= game.stands.find((t) => t.kind === "bus" && Math.hypot(t.x - game.x, t.z - game.z) < 1.2);
        const p = stop ? town.way(game, stop, null, 0) : game.path; let i = 2; while (i < p.length - 2 && Math.hypot(p[i] - game.x, p[i + 1] - game.z) < (game instanceof Story && game.campus ? 0.02 : 0.08)) i += 2;
        const dir = Math.atan2(p[i + 1] - game.z, p[i] - game.x); input.x = Math.sin(turn(dir - game.yaw)); input.y = Math.cos(turn(dir - game.yaw)); input.run = game.energy > 30 && !(game instanceof Story && game.campus); if (p.length < 3) input.y = input.x = 0;
      }
    } else if (game instanceof Story && game.battle && game.mode === "brawl") {
      const w = game.battle, b = w.brawl, tick = Math.round(clock / DT), to = (p: { x: number; z: number }, away = false) => { const dir = turn(Math.atan2(p.z - game.z, p.x - game.x) - game.yaw) + (away ? Math.PI : 0); input.x = Math.sin(dir); input.y = Math.cos(dir); };
      if (sleepy) { /* stands there */ }
      else if (w instanceof Revenge && w.phase === "roof") { const s = town.society!, foe = b.fighters.filter((f) => !f.ours && !f.gone && !f.wait).sort((p, q) => s.local(q.who).v - s.local(p.who).v)[0]?.who; if (foe) { const l = s.local(foe), at = s.at(l.v + 0.09, l.u), dir = turn(Math.atan2(at.z - w.aim.z, at.x - w.aim.x) - Math.atan2(w.aim.z - game.z, w.aim.x - game.x)), d = Math.hypot(at.x - w.aim.x, at.z - w.aim.z); if (d > 0.03) { input.x = Math.sin(dir) * Math.min(1, d * 12); input.y = Math.cos(dir) * Math.min(1, d * 12); } if (d < 0.07 && tick % 14 === 0) game.press("swing", view); } }
      else { const near = b.nearest(game, true), k = b.boss!; if (near) { const d = near.d; if (!k.wait && k.wind > 0) { if (tick % 20 > 5) to(k.who, true); else to(b.place.middle); } else if (!k.wait && !k.tired && k.cool < 0.25 && d < 0.13) { /* waits for the swing */ } else if (d > 0.06) to(near.f.who); if (tick % (d < 0.075 ? 9 : 12) === 0 && !(k.wind > 0)) game.press(d < 0.075 ? "swing" : "fruit", view); } }
    } else if (game.mode === "brawl") {
      const m = (game as Story).matter!, foe = m.fighters.filter((f) => !f.ours && !f.gone && f.down <= 0).sort((a, b) => Math.hypot(a.who.x - game.x, a.who.z - game.z) - Math.hypot(b.who.x - game.x, b.who.z - game.z))[0]?.who;
      if (foe) { const d = Math.hypot(foe.x - game.x, foe.z - game.z), dir = turn(Math.atan2(foe.z - game.z, foe.x - game.x) - game.yaw); if (d > 0.06) { input.x = Math.sin(dir); input.y = Math.cos(dir); } if (Math.round(clock / DT) % 12 === 0) game.press(d < 0.075 ? "swing" : "fruit", view); }
    } else if (game.mode === "scooty") {
      const p = game.path; let i = 2; while (i < p.length - 2 && Math.hypot(p[i] - game.x, p[i + 1] - game.z) < 0.2) i += 2; const off = turn(Math.atan2(p[i + 1] - game.z, p[i] - game.x) - game.heading); const nx = p[i + 2] ?? p[i], nz = p[i + 3] ?? p[i + 1], corner = Math.hypot(p[i] - game.x, p[i + 1] - game.z) < 0.75 ? Math.abs(turn(Math.atan2(nz - p[i + 1], nx - p[i]) - Math.atan2(p[i + 1] - game.z, p[i] - game.x))) : 0; input.x = Math.max(-1, Math.min(1, off * 2)); input.y = Math.abs(off) > 0.7 || corner > 0.9 || game.far() < 0.6 ? 0.4 : 1; input.run = !!(game as Story).matter && Math.abs(off) < 0.25 && corner < 0.4;
    } else if (game.mode === "cricket") { const k = (game as Story).life!.cricket; if (k.batting ? k.left < 0.03 : k.phase === "ready" && k.meter > 0.76 && k.meter < 0.85) game.press(k.batting ? "shot" : k.balls % 2 ? "slow" : "bowl", view);
    } else if (game.mode === "act") {
      const [a, b] = game.options(view); if (a?.id === "flag") game.press("flag", view); if (a && b && Math.round(clock / DT) % 10 === 0) { const q = QUESTIONS.find((x) => x.ask === game.talk?.text); game.press(q && b.text === q.right ? b.id : a.id, view); }
    } else if (game.mode === "festival") { const f = (game as Story).festival!; if (f.step === "aarti" ? Math.abs(f.meter - 0.8) < 0.04 : Math.round(clock / DT) % 8 === 0) game.press(f.step === "aarti" ? "clap" : "jump", view);
    } else if (!lazy) { const c = game.coach; if (c) { const da = doorAt(c.me.a) - c.me.a, ds = 0.05 - c.me.s, d = Math.hypot(da, ds) || 1, out = Math.abs(da) > 0.03 ? 0.2 : 1; if (!sleepy || game.hud(view).task.includes("next station")) { input.x = da / d; input.y = (ds / d) * out; if (Math.round(clock / DT) % 5 === 0) game.press("shove", view); } } const [a] = game.options(view), s = game.steps[game.step]; if (game.options(view)[1]?.id === "down" || a?.id === "around" || (a?.id === "off" && s.kind === "train" && (a.text.endsWith(s.to.hub) || game.hud(view).task.includes("next station")))) game.press(game.options(view)[1]?.id === "down" ? "down" : a!.id, view); }
    game.update(DT, input, view);
    if (process.env.TRACE && Math.round(clock / DT) % 200 === 0) log.push(`  ${clock.toFixed(0)}s ${game.mode} ${game.x.toFixed(2)},${game.z.toFixed(2)} far ${game.far().toFixed(2)} | ${game.hud(view).task} | ${game.hud(view).main?.text ?? ""} | ${game.path.slice(0, 6).map((v) => v.toFixed(2)).join(" ")}`);
    if (game.talk?.text !== said) { said = game.talk?.text; if (said) log.push(`    "${game.talk!.who}: ${said}"`); }
    if (game.mode !== mode) { mode = game.mode; log.push(`${(sim.time / 3600).toFixed(2)} ${clock.toFixed(0)}s ${mode} ${game.steps[game.step]?.kind} ${game.news}`); }
    if (!Number.isFinite(game.x + game.z)) throw new Error("lost");
  }
  if (process.env.LOG) fs.appendFileSync(process.env.LOG, `${tale?.id ?? ""} ${home.name} to ${work.name} [${game.steps.map((s) => (s.kind === "train" ? `${s.from.hub}>${s.to.hub}` : "walk")).join(", ")}] ${day} deadline ${(game.deadline / 3600).toFixed(2)} late ${game.late} stars ${game.stars} money ${game.money}\n  ${log.join("\n  ")}\n`);
  return game;
}
/** Lives one of the days in src/data/my-life.ts. */
export const live = (id: string, sleepy = false) => play("normal", false, HOME, WORK, TALES.find((t) => t.id === id), sleepy) as Story;

/** Plays any day. */
export const day = (t: Tale, sleepy = false, /** Takes the second answer where this is true. */ answers: boolean[] = []) => play(t.sky ?? "normal", false, HOME, WORK, t, sleepy, answers) as Story;
/** Gets Krish out. */
export const rescueFrom = (area: string, gang: string, sleepy = false) => play("normal", false, HOME, WORK, rescueTale(area, gang), sleepy) as Story;
/** Fights for an area of the gang war. */
export const fightFor = (id: string, sleepy = false, from = "") => play("normal", false, HOME, WORK, battleTale(id, !!from, from), sleepy) as Story;
