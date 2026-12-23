import type { City } from "./city";
import type { Frame, FromWorker, Person, ToWorker } from "./messages";
import { IDLE, ON_TRAIN, QUEUEING, Simulation, STEP } from "./simulation";

const send = (m: FromWorker, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer);
const DAY = 24 * 3600, MAX_STEPS = 60;
let city: City, sim: Simulation, rate = 0, owed = 0, last = 0, task = 0, followed = -1, sinceTotals = 0;
let first = 0; // how long the followed person's trip would have taken when they were picked
const spare: Frame[] = [];

const makeFrame = (): Frame => ({ time: 0, xz: new Float32Array(sim.state.length * 2), angle: new Float32Array(sim.state.length), kind: new Uint8Array(sim.state.length), trains: new Float32Array(sim.trainLine.length * 3) });

function post(withTotals: boolean) {
  const frame = spare.pop(); if (!frame) return false;
  frame.time = sim.time; sim.snapshot(frame.xz, frame.angle, frame.kind, frame.trains);
  let queues: number[] | null = null, roads: Float32Array | null = null;
  if (withTotals) {
    queues = new Array(city.stations.length).fill(0);
    sim.queueCount.forEach((n, q) => { queues![sim.graph.platformHub[q >> 1]] += n; });
    // Speed of each road as a share of its free speed, the slower direction.
    roads = Float32Array.from(city.roads, (r, i) => (sim.roadShut[i] ? -1 : (Math.min(sim.roadSpeed[i * 2], sim.roadSpeed[i * 2 + 1]) * 360) / r[2]));
  }
  send({ type: "frame", frame, totals: withTotals ? sim.totals() : null, queues, roads }, [frame.xz.buffer, frame.angle.buffer, frame.kind.buffer, frame.trains.buffer]);
  if (withTotals && followed >= 0) person(false);
  return true;
}

function person(fresh: boolean) {
  const i = followed, s = sim.state[i], p = sim.people;
  const going = sim.goal[i] === p.work[i] ? [p.home[i], p.work[i]] : [p.work[i], p.home[i]], name = (z: number) => city.zones[z][4] ?? city.wards[city.zones[z][1]].name;
  const legs = sim.journey(i), total = (sim.time - sim.started[i]) / 60 + legs.reduce((n, l) => n + l.minutes, 0);
  if (fresh) first = total;
  const out: Person = {
    id: i, from: name(going[0]), to: name(going[1]), left: sim.started[i], state: s, stuck: sim.isStuck(i), waited: s === QUEUEING ? (sim.time - sim.since[i]) / 60 : 0,
    place: sim.nameOf(sim.nodeOf(i)), at: sim.placeOf(i), train: s === ON_TRAIN ? sim.at[i] : -1, legs, before: first, done: s === IDLE,
  };
  send({ type: "person", person: out });
  if (s === IDLE) followed = -1;
}

/** Runs quickly to a time of day, telling the page how far it has got. */
async function wind(to: number) {
  const mine = ++task, begin = sim.time;
  let told = performance.now();
  while (sim.time < to) {
    sim.step();
    if (performance.now() - told > 60) {
      send({ type: "progress", done: (sim.time - begin) / (to - begin), time: sim.time });
      await new Promise((r) => setTimeout(r)); told = performance.now();
      if (mine !== task) return false;
    }
  }
  return true;
}

function loop() {
  const now = performance.now(), passed = Math.min(0.25, (now - last) / 1000); last = now;
  if (rate > 0 && spare.length) {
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
      city = m.city; sim = new Simulation(city);
      for (let i = 0; i < 3; i++) spare.push(makeFrame());
      send({ type: "ready", areas: sim.areas, people: sim.state.length, trainLines: [...sim.trainLine], roomLocal: sim.room(0) });
      if (await wind(m.at)) { post(true); begin(going); }
      break;
    case "speed": going = m.speed; if (ticking) { rate = m.speed; last = performance.now(); } break;
    case "close": sim.close(m.closures); post(true); break;
    case "jump": {
      // Going back in time starts the day again. The closures come back at the end, so the jump lands on a normal city.
      clearInterval(ticking); ticking = 0; followed = -1; send({ type: "person", person: null });
      if (m.to < sim.time % DAY || sim.time >= DAY) sim = new Simulation(city);
      if (await wind(m.to)) { sim.close(m.closures); post(true); begin(going); }
      break;
    }
    case "follow": followed = m.id; if (m.id < 0) send({ type: "person", person: null }); else person(true); break;
    case "frame": spare.push(m.frame); break;
  }
};
