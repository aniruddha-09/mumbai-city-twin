import fs from "node:fs";
import { Journey, START_TIME, turn, type DayKind, type View } from "../src/game/journey";
import { Town } from "../src/game/town";
import { Track, type City } from "../src/sim/city";
import { place } from "../src/sim/scenarios";
import { Simulation, type Closures } from "../src/sim/simulation";

export const city: City = JSON.parse(fs.readFileSync("public/city.json", "utf8"));
export const blocks = new Int16Array(new Uint8Array(fs.readFileSync("public/buildings.bin")).buffer);
export const town = new Town(city, blocks);
export const HOME = { name: "Oshiwara BEST Colony", x: -53.7, z: -59.9 }, WORK = { name: "Lower Parel office", x: -66.6, z: 113 };
export const at = (name: string, lon: number, lat: number) => { const [x, z] = place(lon, lat); return { name, x, z }; };
const tracks = city.lines.map((l) => new Track(l.path));

/** Plays a whole morning. lazy never leaves home. */
export function play(day: DayKind, lazy = false, home = HOME, work = WORK) {
  const sim = new Simulation(city, 8000); while (sim.time < START_TIME) sim.step();
  const n = sim.state.length, xz = new Float32Array(n * 2), angle = new Float32Array(n), kind = new Uint8Array(n), trains = new Float32Array(sim.trainLine.length * 3), spot = [0, 0, 0], log: string[] = [];
  const game = new Journey(town, [...sim.trainLine], home, work, day), DT = 0.05; let owed = 0, told = game.trouble, mode = ""; const shut = (): Closures => ({ stations: [], lines: [], roads: [], ...game.trouble }); sim.close(shut());
  for (let clock = 0; clock < 1500 && game.mode !== "over"; clock += DT) {
    if (game.trouble !== told) { told = game.trouble; sim.close(shut()); }
    owed += game.rate * DT; while (owed >= 4) { sim.step(); owed -= 4; } sim.snapshot(xz, angle, kind, trains);
    const roads = Float32Array.from(city.roads, (r, i) => (Math.min(sim.roadSpeed[i * 2], sim.roadSpeed[i * 2 + 1]) * 360) / r[2]);
    const view: View = { time: sim.time, trains, roads, scenes: sim.scenes(), place: (t) => { tracks[sim.trainLine[t]].point(trains[t * 3], spot); return spot; } };
    const input = { x: 0, y: 0, run: false, look: 0 };
    if (!lazy && game.mode === "walk") {
      const h = game.hud(view), here = game.platform(), s = game.steps[game.step];
      if (h.main?.id === "board" && s.kind === "train" && here?.side === s.side && h.main.text.includes(game.destination(s.line, s.side))) { if (Math.round(clock / DT) % 4 === 0) game.press("board", view); }
      else if (h.main?.id === "auto" && !h.main.off && game.far() > 9) game.press("auto", view);
      else if (h.main?.id === "bus" && !h.main.off && game.far() > 9 && game.steps[game.step].kind === "walk") game.press("bus", view);
      else if (!h.task.startsWith("Wait")) {
        const stop = game.far() > 9 && game.steps[game.step].kind === "walk" ? game.stands.find((t) => t.kind === "bus" && Math.hypot(t.x - game.x, t.z - game.z) < 1.2) : undefined;
        const p = stop ? town.way(game, stop, null, 0) : game.path; let i = 2; while (i < p.length - 2 && Math.hypot(p[i] - game.x, p[i + 1] - game.z) < 0.08) i += 2;
        const dir = Math.atan2(p[i + 1] - game.z, p[i] - game.x); input.x = Math.sin(turn(dir - game.yaw)); input.y = Math.cos(turn(dir - game.yaw)); input.run = game.energy > 30;
      }
    } else if (!lazy) { const [a] = game.options(view), s = game.steps[game.step]; if (a?.id === "down" || a?.id === "around" || (a?.id === "off" && s.kind === "train" && a.text.endsWith(s.to.hub))) game.press(a.id, view); }
    game.update(DT, input, view);
    if (process.env.TRACE && Math.round(clock / DT) % 200 === 0) log.push(`  ${clock.toFixed(0)}s ${game.mode} ${game.x.toFixed(2)},${game.z.toFixed(2)} far ${game.far().toFixed(2)} | ${game.hud(view).task} | ${game.hud(view).main?.text ?? ""} | ${game.path.slice(0, 6).map((v) => v.toFixed(2)).join(" ")}`);
    if (game.mode !== mode) { mode = game.mode; log.push(`${(sim.time / 3600).toFixed(2)} ${clock.toFixed(0)}s ${mode} ${game.steps[game.step]?.kind} ${game.news}`); }
    if (!Number.isFinite(game.x + game.z)) throw new Error("lost");
  }
  if (process.env.LOG) fs.appendFileSync(process.env.LOG, `${home.name} to ${work.name} [${game.steps.map((s) => (s.kind === "train" ? `${s.from.hub}>${s.to.hub}` : "walk")).join(", ")}] ${day} deadline ${(game.deadline / 3600).toFixed(2)} late ${game.late} stars ${game.stars} money ${game.money}\n  ${log.join("\n  ")}\n`);
  return game;
}

