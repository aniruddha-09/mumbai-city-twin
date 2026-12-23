/** One over each, on the ground beside the garden. x runs along the pitch from the batter to the bowler and y across it, from the middle of the ground. */
export const FIELD = 0.3, CREASE = 0.13, BALLS = 6, WICKETS = 2;
const RELEASE = 0.105, BAT = -0.112, REACH = 0.15, GREEN = 0.8;
export type Man = { x: number; y: number; face: number; run: boolean; arms: [number, number] };
/** What happens after a ball is hit: where it goes, how high, and what it is worth. */
export type Shot = { angle: number; far: number; loft: boolean; runs: number; out: "" | "caught"; catcher: number; time: number };
type Phase = "idle" | "ready" | "run" | "fly" | "hit" | "after" | "break" | "done";
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** How far it is from the bat to the rope in some direction. */
export function rope(angle: number) { const c = Math.cos(angle), b = -CREASE * c; return -b + Math.sqrt(b * b + FIELD * FIELD - CREASE * CREASE); }

/** What a ball is worth. late is how many seconds after the best moment it was hit. */
export function play(late: number, loft: boolean, aim: number, men: Man[], random: () => number): Shot | null {
  const off = Math.abs(late); if (off > REACH) return null;
  const good = 1 - off / REACH, angle = clamp(aim * 0.95 + late * 4 + (random() - 0.5) * 0.12, -2.2, 2.2), edge = rope(angle), power = clamp(good * 0.98 + (random() - 0.5) * 0.34, 0.08, 1.12);
  const near = (from: number, to: number, wide: number) => { let best = -1, least = wide; for (let i = 2; i < men.length; i++) { const dx = men[i].x + CREASE, dy = men[i].y, along = dx * Math.cos(angle) + dy * Math.sin(angle), side = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)); if (along > from && along < to && side < least) { least = side; best = i; } } return best; };
  if (loft) {
    const far = 0.12 + power * 0.46; if (far > edge + 0.06 && good > 0.7) return { angle, far: far + 0.12, loft, runs: 6, out: "", catcher: -1, time: 1.5 }; if (far > edge) return { angle, far: far + 0.05, loft, runs: 4, out: "", catcher: -1, time: 1.4 };
    const c = near(far - 0.1, far + 0.1, 0.1); return { angle, far, loft, runs: c >= 0 ? 0 : 2, out: c >= 0 ? "caught" : "", catcher: c, time: 1.2 };
  }
  const far = power * 0.56, stop = near(0.03, Math.min(far, edge), power > 0.95 ? 0.022 : 0.045); if (stop >= 0) { const m = men[stop], d = Math.hypot(m.x + CREASE, m.y); return { angle, far: d, loft, runs: d > 0.2 ? 1 : 0, out: "", catcher: stop, time: 0.8 }; }
  return far > edge ? { angle, far: edge + 0.03, loft, runs: 4, out: "", catcher: -1, time: 1.1 } : { angle, far, loft, runs: far > 0.32 ? 2 : far > 0.14 ? 1 : 0, out: "", catcher: near(0, 9, 9), time: 0.9 };
}

export class Cricket {
  phase: Phase = "idle"; /** 0 is the batter, 1 the bowler, 2 the keeper, the rest are fielders. */ readonly men: Man[] = []; ball = { x: 0, y: 0, z: 0, seen: true }; bat = 0.25;
  /** Whether the player bats now, and which innings it is. */ batting = true; innings = 0; /** Mine and theirs. */ runs = [0, 0]; wickets = [0, 0]; balls = 0; log: string[] = []; text = ""; result: "" | "won" | "lost" | "tied" = "";
  /** For bowling: where the ball is aimed, from -1 to 1, and the pace on the meter, from 0 to 1. */ aim = 0; meter = 0; slower = false; private lastSlower = false;
  private t = 0; private flight = 1; private line = 0; private swung: Shot | null | undefined; private shot: Shot | null = null; private theirs: { loft: boolean; plan: "" | "out" | "wide" } = { loft: false, plan: "" }; private good = 0; private idleAt = 0; private stick = 0;

  constructor(private readonly random: () => number) { for (let i = 0; i < 8; i++) this.men.push({ x: 0, y: 0, face: 0, run: false, arms: [0, 0] }); this.field(); this.idle(0); }
  get on() { return this.phase !== "idle" && this.phase !== "done"; }
  /** The number of the man that the player is, or -1. */
  get me() { return this.on ? (this.batting ? 0 : 1) : -1; }
  get target() { return this.innings ? this.runs[this.batting ? 1 : 0] + 1 : 0; }
  /** Seconds until the ball is at the bat. */
  get left() { return this.phase === "fly" ? this.flight - this.t : 9; }
  start(batFirst: boolean) { this.batting = batFirst; this.innings = 0; this.runs = [0, 0]; this.wickets = [0, 0]; this.result = ""; this.over(); }
  private over() { this.balls = 0; this.log = []; this.next(); this.text = this.batting ? "You are batting" : "You are bowling"; }
  private next() { this.phase = "ready"; this.t = 0; this.shot = null; this.swung = undefined; this.text = ""; this.aim = 0; this.slower = false; this.field(); }
  private field() { const spots = [[-CREASE + 0.012, 0.016], [0.24, -0.012], [-0.2, 0.05], [0.04, 0.215], [0.07, -0.205], [-0.12, 0.2], [-0.13, -0.19], [0.13, 0.2]]; spots.forEach(([x, y], i) => { const k = i > 2 ? 0.03 : 0; Object.assign(this.men[i], { x: x + (this.random() - 0.5) * k, y: y + (this.random() - 0.5) * k, run: false, arms: [0, 0], face: i === 0 ? 0 : i === 1 ? Math.PI : Math.atan2(-y, -CREASE - x) }); }); this.bat = 0.25; }

  /** The player swings, or lets the ball go. */
  press(id: "shot" | "big" | "bowl" | "slow") {
    if (this.batting) { if (this.phase !== "fly" || this.swung !== undefined || this.left > 0.45) return false; this.swung = play(this.t - this.flight, id === "big", this.stick, this.men, this.random); this.swing = 0.3; if (this.swung && this.left <= 0) this.contact(this.swung); return true; }
    if (this.phase !== "ready" || this.t < 0.5) return false; this.slower = id === "slow"; this.good = clamp(1 - Math.abs(this.meter - GREEN) / 0.5, 0, 1); this.phase = "run"; this.t = 0; this.text = ""; return true;
  }
  private swing = 0;
  private contact(s: Shot) { this.shot = s; this.phase = "hit"; this.t = 0; this.swing = Math.max(this.swing, 0.2); }

  update(dt: number, input: { x: number }) {
    this.t += dt; this.stick = clamp(input.x, -1, 1); this.swing = Math.max(0, this.swing - dt); const [batter, bowler] = this.men; for (const m of this.men) m.run = false;
    if (this.phase === "idle" || this.phase === "done") { this.idle(dt); return; }
    this.bat = this.swing ? -1.9 * Math.sin((this.swing / 0.3) * Math.PI) : 0.25; batter.arms = this.swing ? [1.6, 1.6] : [0.9, 0.9];
    switch (this.phase) {
      case "ready":
        this.ball = { x: bowler.x - 0.012, y: bowler.y + 0.02, z: 0.03, seen: true };
        if (this.batting) { if (this.t > 1.3) { this.phase = "run"; this.t = 0; this.text = ""; this.line = (this.random() - 0.5) * 1.3; this.flight = 0.78 + this.random() * 0.4; } }
        else { this.aim = clamp(this.aim + input.x * dt * 1.5, -1, 1); this.meter = 0.5 - 0.5 * Math.cos(this.t * 2.9); }
        break;
      case "run": { const k = Math.min(1, this.t / 0.8); bowler.x = 0.24 - 0.115 * k; bowler.run = true; bowler.arms = [k * 6.2, -0.6]; this.ball = { x: bowler.x, y: bowler.y + 0.012, z: 0.03 + k * 0.032, seen: true }; if (k === 1) { this.release(); } break; }
      case "fly": {
        const k = this.t / this.flight, y = this.line * 0.022, bounce = 0.68; bowler.arms = [0.4, 0]; this.ball = { x: RELEASE + (BAT - RELEASE) * k, y: bowler.y + (y - bowler.y) * Math.min(1, k), z: k < bounce ? 0.06 - 0.057 * (k / bounce) ** 1.6 : 0.003 + 0.022 * Math.sin(((k - bounce) / (1 - bounce)) * 1.5), seen: true };
        if (!this.batting && this.swung === undefined && this.left < 0.1 && this.theirs.plan !== "wide") { this.swing = 0.3; this.swung = null; }
        if (k >= 1) { const s = this.batting ? this.swung : this.reply(); if (s) this.contact(s); else if (this.t - this.flight > (this.batting && this.swung === undefined ? REACH : 0)) this.missed(); }
        break;
      }
      case "hit": this.travel(); break;
      case "after": if (this.t > 1.5) this.finish(); break;
      case "break": if (this.t > 2.6) { this.batting = !this.batting; this.innings = 1; this.over(); } break;
    }
  }

  /** The ball leaves the hand. For the player as bowler the batter decides now what to do with it. */
  private release() {
    this.phase = "fly"; this.t = 0; if (this.batting) return;
    this.line = this.aim * 1.5; const surprise = this.slower && !this.lastSlower ? 0.16 : this.slower ? -0.1 : 0; this.lastSlower = this.slower; this.flight = this.slower ? 1.25 : 1.05 - this.meter * 0.3; const straight = Math.abs(this.aim) < 0.3, s = clamp(this.good * 0.62 + (straight ? 0.2 : 0.08) + surprise, 0, 1), r = this.random();
    this.theirs = Math.abs(this.aim) > 0.82 || this.meter > 0.985 ? { loft: false, plan: "wide" } : r < 0.05 + 0.25 * s ? { loft: !straight, plan: "out" } : { loft: this.random() < 0.55 - 0.35 * s, plan: "" }; this.good = s;
  }
  /** What their batter makes of it. */
  private reply(): Shot | null {
    const { plan, loft } = this.theirs; if (plan === "wide" || (plan === "out" && !loft)) return null; const aim = (this.random() - 0.5) * 2;
    if (plan === "out") { const c = 3 + Math.floor(this.random() * 5), m = this.men[c]; return { angle: Math.atan2(m.y, m.x + CREASE), far: Math.hypot(m.x + CREASE, m.y), loft: true, runs: 0, out: "caught", catcher: c, time: 1.2 }; }
    const late = (this.random() - 0.5) * 2 * (0.015 + this.good * 0.095), s = play(late, loft, aim, this.men, this.random); return s?.out ? { ...s, out: "", runs: 1 } : s;
  }
  /** Past the bat: into the stumps, or to the keeper. */
  private missed() { const wide = !this.batting && this.theirs.plan === "wide", hits = !wide && (this.batting ? Math.abs(this.line) < 0.3 : this.theirs.plan === "out"); this.score(hits ? "W" : wide ? "wd" : "0", wide ? 1 : 0); this.text = hits ? "Bowled!" : wide ? "Wide" : "Missed it"; this.ball = hits ? { x: -CREASE, y: 0, z: 0.02, seen: true } : { x: this.men[2].x + 0.012, y: this.men[2].y, z: 0.03, seen: true }; this.men[2].arms = [1.4, 1.4]; }
  private travel() {
    const s = this.shot!, k = Math.min(1, this.t / s.time), far = s.far * (s.loft ? k : 1 - (1 - k) ** 1.7), x = -CREASE + Math.cos(s.angle) * far, y = Math.sin(s.angle) * far; this.ball = { x, y, z: s.loft ? 0.02 + Math.sin(k * Math.PI) * (s.runs === 6 ? 0.34 : 0.22) : 0.004 + Math.abs(Math.sin(k * 9)) * 0.008 * (1 - k), seen: true };
    const ex = -CREASE + Math.cos(s.angle) * s.far, ey = Math.sin(s.angle) * s.far; if (s.catcher >= 0) { const m = this.men[s.catcher], d = Math.hypot(ex - m.x, ey - m.y); if (d > 0.012) { m.x += (ex - m.x) * Math.min(1, k * 0.16); m.y += (ey - m.y) * Math.min(1, k * 0.16); m.run = true; m.face = Math.atan2(ey - m.y, ex - m.x); } if (k > 0.8) m.arms = [2.4, 2.4]; }
    if (s.runs && s.runs < 4) { const leg = (this.t / s.time) * s.runs, p = leg % 2 < 1 ? leg % 1 : 1 - (leg % 1); this.men[0].x = -CREASE + 0.012 + p * 0.22; this.men[0].run = k < 1; }
    if (k === 1) { this.score(s.out ? "W" : String(s.runs), s.runs); const roof = s.runs === 6 && Math.abs(s.angle) < 0.7; this.text = s.out ? "Caught!" : s.runs === 6 ? (roof ? "SIX! Right into the building!" : "SIX! Out of the college!") : s.runs === 4 ? "FOUR!" : s.runs ? `${s.runs} run${s.runs > 1 ? "s" : ""}` : "Straight to the fielder"; }
  }
  private score(what: string, runs: number) { const side = this.batting ? 0 : 1; this.runs[side] += runs; if (what === "W") this.wickets[side]++; if (what !== "wd") this.balls++; this.log.push(what); this.phase = "after"; this.t = 0; }
  private finish() {
    const side = this.batting ? 0 : 1, passed = this.innings === 1 && this.runs[side] > this.runs[1 - side]; if (this.balls < BALLS && this.wickets[side] < WICKETS && !passed) { this.next(); return; }
    if (!this.innings) { this.phase = "break"; this.t = 0; this.text = this.batting ? `They need ${this.runs[0] + 1} from ${BALLS} balls` : `You need ${this.runs[1] + 1} from ${BALLS} balls`; return; }
    const [a, b] = this.runs; this.result = a > b ? "won" : a < b ? "lost" : "tied"; this.phase = "done"; this.t = 0; this.field();
  }

  /** The boys' own game, which goes on until someone joins in. */
  private idle(dt: number) {
    this.idleAt += dt; const t = this.idleAt, k = (t % 5) / 5, no = Math.floor(t / 5), way = Math.sin(no * 12.9) * 1.1, fly = clamp((k - 0.56) / 0.3, 0, 1), run = Math.min(1, k / 0.4), bowl = clamp((k - 0.4) / 0.16, 0, 1), [batter, bowler] = this.men; if (k < 0.02) this.field();
    bowler.x = 0.24 - run * 0.115; bowler.run = k > 0.02 && k < 0.4; bowler.arms = k < 0.45 ? [run * 6.2, -0.6] : [0, 0]; batter.arms = k > 0.5 && k < 0.62 ? [1.6, 1.6] : [0.9, 0.9]; this.bat = k > 0.5 && k < 0.62 ? -1.9 * Math.sin(((k - 0.5) / 0.12) * Math.PI) : 0.25;
    const x = -CREASE + Math.cos(way) * 0.27 * fly, y = Math.sin(way) * 0.27 * fly; this.ball = fly ? { x, y, z: 0.012 + Math.sin(fly * Math.PI) * 0.07, seen: true } : { x: RELEASE - bowl * 0.217, y: 0, z: 0.055 - bowl * 0.03, seen: true };
    let c = 3; for (let i = 3; i < 8; i++) if (Math.hypot(this.men[i].x - x, this.men[i].y - y) < Math.hypot(this.men[c].x - x, this.men[c].y - y)) c = i; if (fly > 0 && fly < 1) { const m = this.men[c]; m.x += (x - m.x) * Math.min(1, dt * 3); m.y += (y - m.y) * Math.min(1, dt * 3); m.run = true; m.face = Math.atan2(y - m.y, x - m.x); }
  }
}
