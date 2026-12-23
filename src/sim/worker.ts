import { EVENING, pack, type Moment } from "../game/recording";
import type { City } from "./city";
import type { Frame, FromWorker, Person, Spot, ToWorker } from "./messages";
import { IDLE, isOpen, ON_TRAIN, PEOPLE, QUEUEING, Simulation, STEP, type Closures, type Point } from "./simulation";

const send = (m: FromWorker, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer);
const DAY = 24 * 3600, MAX_STEPS = 60, VISITORS = 3600;
let run = 0;
let city: City, sim: Simulation, rate = 0, owed = 0, last = 0, task = 0, followed = -1, sinceTotals = 0;
let first = 0; // how long the followed person's trip would have taken when they were picked
const spare: Frame[] = [];
let wanted: Closures = { incidents: [], stations: [], lines: [], floods: [], roads: [] };
let watched: Spot | null = null, trip: { from: Point; to: Point } | null = null, reachTo: Point | null = null, reports = 0;
const anyShut = () => !isOpen(wanted);

const makeFrame = (): Frame => ({ time: 0, xz: new Float32Array(sim.state.length * 2), angle: new Float32Array(sim.state.length), kind: new Uint8Array(sim.state.length), trains: new Float32Array(sim.trainLine.length * 3) });

function post(withTotals: boolean) {
  const frame = spare.pop(); if (!frame) return false;
  frame.time = sim.time; sim.snapshot(frame.xz, frame.angle, frame.kind, frame.trains);
  let queues: number[] | null = null, roads: Float32Array | null = null;
  if (withTotals) {
    queues = new Array(city.stations.length).fill(0);
    sim.queueCount.forEach((n, q) => { queues![sim.graph.platformHub[q >> 1]] += n; });
    // Speed of each road as a share of its free speed, the slower direction.
    roads = Float32Array.from(city.roads, (r, i) => (sim.roadShut[i] === 1 || sim.roadShut[i] === 2 ? -sim.roadShut[i] : (Math.min(sim.roadSpeed[i * 2], sim.roadSpeed[i * 2 + 1]) * 360) / r[2]));
  }
  send({ type: "frame", run, frame, scenes: sim.scenes(), totals: withTotals ? sim.totals() : null, crowds: withTotals ? sim.crowds() : null, queues, roads }, [frame.xz.buffer, frame.angle.buffer, frame.kind.buffer, frame.trains.buffer]);
  if (withTotals && followed >= 0) person(false);
  if (withTotals) report();
  return true;
}

const report = () => { if (watched) send({ type: "around", around: sim.around(watched.x, watched.z, watched.r) }); if (trip) send({ type: "plan", plan: sim.plan(trip.from, trip.to) }); if (reachTo && reports++ % 5 === 0) send({ type: "reach", minutes: sim.reach(reachTo) }); };

function person(fresh: boolean) {
  const i = followed, s = sim.state[i], [from, to] = sim.ends(i);
  const legs = sim.journey(i), total = (sim.time - sim.started[i]) / 60 + legs.reduce((n, l) => n + l.minutes, 0);
  if (fresh) first = total;
  const out: Person = {
    id: i, from, to, left: sim.started[i], state: s, stuck: sim.isStuck(i), waited: s === QUEUEING ? (sim.time - sim.since[i]) / 60 : 0,
    place: sim.nameOf(sim.nodeOf(i)), at: sim.placeOf(i), train: s === ON_TRAIN ? sim.at[i] : -1, legs, before: first, done: s === IDLE,
  };
  send({ type: "person", person: out });
  if (s === IDLE) followed = -1;
}

/** Someone on a platform or a train with a long way to go. */
function someone() {
  let best = -1, far = 0;
  for (let k = 0; k < 400; k++) {
    const i = Math.floor(Math.random() * sim.state.length); if (sim.state[i] !== QUEUEING && sim.state[i] !== ON_TRAIN) continue;
    const goal = sim.goalNode[sim.goal[i]], [x, z] = sim.placeOf(i), d = Math.hypot(city.roadNodes[goal * 2] - x, city.roadNodes[goal * 2 + 1] - z);
    if (d > far) { far = d; best = i; }
  }
  return best;
}

/** Someone who is close to a place right now, or failing that, the next person nearest to it. */
function someoneNear(spot: Spot) {
  let best = -1, least = Infinity;
  for (let i = 0; i < sim.state.length; i++) {
    if (sim.state[i] === IDLE) continue; const [x, z] = sim.placeOf(i), d = Math.hypot(x - spot.x, z - spot.z), score = d < spot.r ? Math.random() * spot.r : d;
    if (score < least) { least = score; best = i; }
  }
  return best;
}

/** Runs quickly to a time of day, telling the page how far it has got. */
async function wind(to: number, each?: () => void) {
  const mine = ++task, begin = sim.time;
  let told = performance.now();
  while (sim.time < to) {
    sim.step(); each?.();
    if (sim.time % 600 < STEP) send({ type: "mark", totals: sim.totals() });
    if (performance.now() - told > 60) {
      send({ type: "progress", done: (sim.time - begin) / (to - begin), time: sim.time });
      await new Promise((r) => setTimeout(r)); told = performance.now();
      if (mine !== task) return false;
    }
  }
  return true;
}

function loop() {
  if (!spare.length) return; // the page is still drawing the last moments
  const now = performance.now(), passed = Math.min(1, (now - last) / 1000); last = now;
  if (rate > 0) {
    owed += (passed * rate) / STEP;
    let n = Math.min(MAX_STEPS, Math.floor(owed)); owed = Math.min(owed - n, 2);
    if (n > 0) { while (n-- > 0) sim.step(); const totals = now - sinceTotals > 400; if (totals) sinceTotals = now; post(totals); }
  }
}

let ticking = 0, going = 0;
const begin = (speed: number) => { rate = speed; owed = 0; last = performance.now(); if (!ticking) ticking = setInterval(loop, 50) as unknown as number; };

self.onmessage = async ({ data: m }: MessageEvent<ToWorker>) => {
  switch (m.type) {
    case "start":
      city = m.city; sim = new Simulation(city, PEOPLE, VISITORS);
      for (let i = 0; i < 3; i++) spare.push(makeFrame());
      send({ type: "ready", areas: sim.areas, people: sim.state.length, trainLines: [...sim.trainLine], roomLocal: sim.room(0) });
      if (await wind(m.at)) { if (anyShut()) sim.close(wanted); post(true); begin(going); }
      break;
    case "speed": going = m.speed; if (ticking) { rate = m.speed; last = performance.now(); } break;
    case "close":
      // While the clock is being wound forward, closures wait until it gets there.
      wanted = m.closures; if (ticking) { sim.close(wanted); post(true); } break;
    case "jump": {
      // Going back in time starts the day again. The closures come back at the end, so the jump lands on a normal city.
      clearInterval(ticking); ticking = 0; followed = -1; wanted = m.closures; run = m.run; send({ type: "person", person: null });
      if (m.quick || m.to < sim.time % DAY || sim.time >= DAY) sim = new Simulation(city, PEOPLE, VISITORS);
      if (m.quick) sim.skipTo((m.record ? EVENING.from : m.to) - 2.2 * 3600); // long enough for the trains to fill the lines
      const moments: Moment[] = [], one = m.record ? makeFrame() : null, keep = () => { if (one && sim.time >= EVENING.from + moments.length * EVENING.every && sim.time <= EVENING.to) { one.kind.fill(0); sim.snapshot(one.xz, one.angle, one.kind, one.trains); moments.push(pack(one)); } };
      if (await wind(m.to, keep)) { if (one) send({ type: "tape", run, tape: { moments, homes: sim.homes() } }, moments.flatMap((x) => [x.xz.buffer, x.angle.buffer, x.kind.buffer, x.trains.buffer])); if (anyShut()) sim.close(wanted); post(true); begin(going); }
      break;
    }
    case "follow": followed = m.train !== undefined ? sim.state.findIndex((s, i) => s === ON_TRAIN && sim.at[i] === m.train) : m.near ? someoneNear(m.near) : m.id === -2 ? someone() : m.id; if (followed < 0) send({ type: "person", person: null }); else person(true); break;
    case "watch": watched = m.spot; if (sim) report(); break;
    case "gather": if (ticking) { if (!sim.gather(m.venue, m.way)) send({ type: "full" }); post(true); } break;
    case "plan": trip = m.trip; if (sim) report(); break;
    case "reach": reachTo = m.to; reports = 0; if (sim) report(); break;
    case "frame": spare.push(m.frame); break;
  }
};
