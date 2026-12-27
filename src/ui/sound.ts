import { voiceOf, type Line } from "../game/lines";
import { SONGS, type Song } from "../data/songs";
import type { Sting } from "../data/memes";
import type { Noise } from "../game/journey";

/** Which background can be heard, and how loud, from 0 to 1. */
export type Bed = { street: number; rain: number; engine: number; /** 0 is standing, 1 is full speed. */ revs: number; train: number; drums: number; heart: number };
const KEY = "sound", SILENT: Bed = { street: 0, rain: 0, engine: 0, revs: 0, train: 0, drums: 0, heart: 0 };

/** What the dance floor plays. Sixteen steps to a bar. A dot is a rest, a digit a note. */
const BEAT = { bpm: 116, swing: 0.12, roots: [50, 50, 55, 50], scale: [0, 2, 4, 7, 9, 12, 14, 16], kick: "x..x..x.x..x..x.", snare: "..x..x.x..x.xx.x", hat: "x.x.x.x.x.x.x.x.", bass: "0..0..0.7..7..0.", tune: ["5.4.3.4.5..43...", "3.2.1.2.3..21...", "4.5.6.5.4.3.2...", "2.3.4.32.1.0...."], long: 1.7, bright: 1100 };

/** Auld Lang Syne, a folk tune: note and beats. */
const AULD = [[67, 1], [72, 1.5], [72, 0.5], [72, 1], [76, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1], [72, 1.5], [72, 0.5], [76, 1], [79, 1], [81, 3], [81, 1], [79, 1.5], [76, 0.5], [76, 1], [72, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1], [72, 1.5], [69, 0.5], [69, 1], [67, 1], [72, 3]];

/** Every sound of the game is made here in the browser, except the voices and the songs, which are files. */
class Sound {
  private ctx: AudioContext | null = null; private out!: GainNode; private low!: GainNode; private air!: AudioBuffer; private loops!: { street: GainNode; rain: GainNode; train: GainNode; engine: GainNode; motor: OscillatorNode }; private bed: Bed = SILENT; private next = 0; private beat = 0;
  private known: Set<string> | null = null; private asked = false; private voice: AudioBufferSourceNode | null = null; private turn = 0; private readonly files = new Map<string, Promise<AudioBuffer | null>>(); /** Somebody is speaking. */ speaking = false; private last = 0;
  muted = (() => { try { return localStorage.getItem(KEY) === "off"; } catch { return false; } })();

  /** Browsers allow sound only after the first click or key. */
  wake() {
    if (this.muted || typeof AudioContext === "undefined") return; if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext(), n = c.sampleRate * 2, a = c.createBuffer(1, n, c.sampleRate), d = a.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.air = a;
    this.out = c.createGain(); this.out.gain.value = 0.85; const flat = c.createDynamicsCompressor(); this.out.connect(flat).connect(c.destination); this.low = c.createGain(); this.low.connect(this.out);
    const noise = (kind: BiquadFilterType, f: number) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = a; s.loop = true; q.type = kind; q.frequency.value = f; g.gain.value = 0; s.connect(q).connect(g).connect(this.low); s.start(); return g; };
    const motor = c.createOscillator(), soft = c.createBiquadFilter(), engine = c.createGain(); motor.type = "sawtooth"; motor.frequency.value = 45; soft.type = "lowpass"; soft.frequency.value = 380; engine.gain.value = 0; motor.connect(soft).connect(engine).connect(this.low); motor.start();
    this.loops = { street: noise("lowpass", 420), rain: noise("highpass", 2600), train: noise("lowpass", 170), engine, motor }; this.hear(this.bed); this.load();
  }
  private load() { if (this.asked) return; this.asked = true; fetch(`${import.meta.env.BASE_URL}voice/list.json`).then((r) => (r.ok ? r.json() : [])).then((l: string[]) => { this.known = new Set(l); }).catch(() => { this.known = new Set(); }); }
  setMuted(on: boolean) { this.muted = on; try { localStorage.setItem(KEY, on ? "off" : "on"); } catch { /* private window */ } if (on) { this.hush(); void this.ctx?.suspend(); } else this.wake(); }

  private tone(f: number, to: number, at: number, long: number, loud: number, type: OscillatorType = "sine") { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(g).connect(this.out); o.start(t); o.stop(t + long + 0.02); }
  private puff(f: number, at: number, long: number, loud: number, kind: BiquadFilterType = "lowpass") { const c = this.ctx!, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = this.air; q.type = kind; q.frequency.value = f; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(q).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + long + 0.02); }
  /** The sound that comes with a meme. */
  sting(s: Sting) {
    if (this.muted || !this.ctx) return;
    switch (s) {
      case "boom": this.puff(140, 0, 0.9, 0.8); this.tone(88, 26, 0, 1.1, 0.75); this.tone(44, 24, 0.05, 1.2, 0.5, "triangle"); break;
      case "sad": [466, 440, 415].forEach((f, i) => this.tone(f, f * 0.98, i * 0.26, 0.26, 0.12, "sawtooth")); this.tone(392, 330, 0.78, 0.8, 0.13, "sawtooth"); break;
      case "scratch": this.puff(1900, 0, 0.12, 0.6, "bandpass"); this.puff(900, 0.12, 0.2, 0.6, "bandpass"); this.tone(900, 120, 0.02, 0.28, 0.14, "sawtooth"); break;
      case "fanfare": [392, 392, 523, 659].forEach((f, i) => this.tone(f, f, [0, 0.12, 0.24, 0.42][i], i === 3 ? 0.5 : 0.13, 0.13, "square")); this.tone(784, 784, 0.42, 0.5, 0.1, "square"); break;
      case "crickets": for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) this.tone(4300, 4250, k * 0.42 + i * 0.045, 0.03, 0.06); break;
      case "bell": this.tone(1240, 1235, 0, 0.9, 0.16); this.tone(2480, 2470, 0, 0.5, 0.07); break;
      case "rise": this.tone(160, 1100, 0, 0.55, 0.12, "sawtooth"); this.puff(2600, 0.1, 0.5, 0.2, "highpass"); break;
      case "boing": this.tone(180, 620, 0, 0.12, 0.25, "triangle"); this.tone(620, 210, 0.12, 0.16, 0.22, "triangle"); this.tone(210, 420, 0.28, 0.12, 0.14, "triangle"); break;
    }
  }
  play(kind: Noise | "ting" | "shutter" | "win" | "lose" | "dhol") {
    if (this.muted || !this.ctx) return;
    switch (kind) {
      case "horn": for (const t of [0, 0.24]) for (const f of [415, 523]) this.tone(f, f * 0.98, t, 0.19, 0.09, "square"); break;
      case "thud": this.puff(260, 0, 0.22, 0.7); this.tone(110, 45, 0, 0.2, 0.5); break;
      case "hit": this.puff(1300, 0, 0.09, 0.5, "bandpass"); this.tone(190, 60, 0, 0.12, 0.4); break;
      case "whistle": for (const t of [0, 0.3]) this.tone(2350, 2250, t, 0.24, 0.1); break;
      case "bark": for (const t of [0, 0.17]) { this.tone(520, 210, t, 0.1, 0.26, "sawtooth"); this.puff(900, t, 0.09, 0.3, "bandpass"); } break;
      case "engine": this.puff(500, 0, 0.3, 0.3, "bandpass"); for (let i = 0; i < 5; i++) this.tone(70, 60, i * 0.09, 0.08, 0.3, "sawtooth"); this.tone(60, 170, 0.45, 0.5, 0.22, "sawtooth"); break;
      case "beep": for (const f of [392, 494]) this.tone(f, f, 0, 0.32, 0.1, "square"); break;
      case "bell": this.sting("bell"); break;
      case "tick": this.tone(1050, 1045, 0, 0.12, 0.2, "triangle"); this.tone(92, 50, 0, 0.2, 0.4); break;
      case "boom": this.tone(700, 1500, 0, 0.35, 0.025); this.puff(170, 0.38, 0.9, 0.75); this.tone(90, 32, 0.38, 0.5, 0.4); this.puff(3600, 0.5, 0.8, 0.12, "highpass"); break;
      case "auld": { let at = 0.9; for (const [n, long] of AULD) { const f = 440 * 2 ** ((n - 69) / 12); this.tone(f, f, at, long * 0.62 + 0.5, 0.15, "triangle"); this.tone(f * 2, f * 2, at, 0.5, 0.05); at += long * 0.5; } break; }
      case "coin": this.tone(1560, 1550, 0, 0.16, 0.13); this.tone(2090, 2080, 0.07, 0.3, 0.12); break;
      case "paper": this.puff(3200, 0, 0.12, 0.2, "highpass"); break;
      case "splash": this.puff(1500, 0, 0.5, 0.6, "bandpass"); this.puff(3400, 0.05, 0.45, 0.3, "highpass"); this.tone(150, 60, 0, 0.18, 0.3); break;
      case "shutter": this.tone(2600, 900, 0, 0.035, 0.12); this.tone(1700, 500, 0.075, 0.045, 0.12); break;
      case "ting": this.tone(880, 878, 0, 0.13, 0.12); this.tone(1320, 1318, 0.1, 0.28, 0.12); break;
      case "dhol": this.drum(0, true); this.drum(0.25, false); this.drum(0.375, false); this.drum(0.5, true); this.drum(0.75, false); break;
      case "win": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, i * 0.12, 0.35, 0.13, "triangle")); break;
      case "lose": [392, 330, 262].forEach((f, i) => this.tone(f, f * 0.97, i * 0.2, 0.4, 0.13, "triangle")); break;
    }
  }
  private drum(at: number, deep: boolean) { this.tone(deep ? 120 : 260, deep ? 52 : 170, at, deep ? 0.28 : 0.11, deep ? 0.42 : 0.2); this.puff(deep ? 300 : 1900, at, 0.05, deep ? 0.2 : 0.14); }

  /** The background. Called again and again while playing. */
  hear(b: Bed) {
    this.bed = b; const c = this.ctx; if (!c || this.muted) return; const t = c.currentTime, set = (g: GainNode, v: number) => g.gain.setTargetAtTime(v, t, 0.25); this.low.gain.setTargetAtTime(this.speaking ? 0.4 : 1, t, 0.15);
    set(this.loops.street, b.street * 0.11); set(this.loops.rain, b.rain * 0.07); set(this.loops.train, b.train * 0.5); set(this.loops.engine, b.engine * (0.05 + b.revs * 0.05)); this.loops.motor.frequency.setTargetAtTime(42 + b.revs * 88, t, 0.12);
    if (t < this.next) return; const i = this.beat++; this.next = t + 0.25; // four times a second
    if (b.train > 0.4 && (i % 4 === 0 || i % 4 === 1)) this.puff(520, 0, 0.07, 0.2 * b.train, "bandpass"); if (b.drums) { const k = i % 8; if (k === 0 || k === 3 || k === 6) this.drum(0, true); if (k === 2 || k === 4 || k === 5 || k === 7) this.drum(0, false); if (k === 5) this.drum(0.125, false); }
    if (b.heart && i % 4 === 0) { this.tone(62, 44, 0, 0.16, 0.5 * b.heart); this.tone(56, 40, 0.22, 0.16, 0.35 * b.heart); } if (b.street > 0.5 && Math.random() < 0.014) { const f = 330 + Math.random() * 180; this.tone(f, f, 0, 0.3, 0.018, "square"); }
  }
  quiet() { this.hear(SILENT); this.hush(); this.radio(false); this.deck?.pause(); this.floor(false); }

  // ---- The radio of the car ----------------------------------------------------------------------------------------
  /** Songs of the player, from their own device. */ private own: Song[] = []; /** Which song is on, or nothing for off. */ private song = (() => { try { return localStorage.getItem("radio") ?? SONGS[0].name; } catch { return SONGS[0].name; } })(); private deck: HTMLAudioElement | null = null; private deckOut: GainNode | null = null; private bad = 0; private rest = 0;
  private speaker: GainNode | null = null; private at = 0; private note = 0;
  keep(files: { name: string; url: string }[]) { this.own = files.map((i) => ({ name: i.name, from: "Your file", url: i.url })); }
  get songs(): Song[] { return [...this.own, ...SONGS]; }
  private get playing() { return this.song ? this.songs.find((x) => x.name === this.song) ?? this.songs[0] : null; }
  get songName() { return this.playing?.name ?? "off"; }
  choose(name: string) { this.song = name; this.bad = 0; try { localStorage.setItem("radio", name); } catch { /* private window */ } }
  /** The next song. After the last one it is off. */
  tune() { const l = this.songs, i = l.findIndex((x) => x.name === this.playing?.name); this.choose(this.song ? l[i + 1]?.name ?? "" : l[0].name); }
  /** A song is over, or cannot be played. */
  private follow(broken: boolean) { const l = this.songs, i = l.findIndex((x) => x.name === this.playing?.name), bad = broken ? this.bad + 1 : 0; if (bad >= l.length) { this.bad = bad; return; } this.choose(l[(i + 1) % l.length].name); this.bad = bad; }
  /** Called again and again: whether somebody is driving. The song goes on where it stopped. */
  radio(on: boolean) {
    const c = this.ctx; if (!c) return; const t = on && !this.muted && this.bad < this.songs.length ? this.playing : null; if (!t && !this.deck) return;
    if (!this.deck) { const d = this.deck = new Audio(); d.preload = "auto"; d.onended = () => this.follow(false); d.onerror = () => { if (d.src) this.follow(true); }; this.deckOut = c.createGain(); this.deckOut.gain.value = 0; c.createMediaElementSource(d).connect(this.deckOut).connect(this.out); }
    const d = this.deck, now = c.currentTime; this.deckOut!.gain.setTargetAtTime(t ? (this.speaking ? 0.16 : 0.5) : 0, now, 0.15); if (!t) { if (!d.paused && (this.rest += 0.1) > 0.6) d.pause(); return; } this.rest = 0;
    const url = /^blob:/.test(t.url) ? t.url : new URL(import.meta.env.BASE_URL + t.url, location.href).href; if (d.src !== url) d.src = url; if (d.paused && !d.ended) void d.play().catch(() => { /* before the first click */ });
  }
  /** The music of the dance game, planned note by note. */
  floor(on: boolean) {
    const c = this.ctx; if (!c) return; if (!this.speaker) { if (!on) return; this.speaker = c.createGain(); this.speaker.gain.value = 0; this.speaker.connect(this.out); } const play = on && !this.muted; this.speaker.gain.setTargetAtTime(play ? (this.speaking ? 0.22 : 0.62) : 0, c.currentTime, 0.12); if (!play) { this.at = 0; return; }
    const s = BEAT, step = 60 / s.bpm / 4; if (this.at < c.currentTime) this.at = c.currentTime + 0.05;
    while (this.at < c.currentTime + 0.35) { const i = this.note++, bar = Math.floor(i / 16), k = i % 16, t = this.at + (k % 2 ? step * s.swing : 0), hz = (n: number) => 440 * 2 ** ((n - 69) / 12), root = s.roots[bar % s.roots.length], part = bar % 16;
      if (s.kick[k] !== ".") this.beatOf("kick", t); if (part > 1 && s.snare[k] !== ".") this.beatOf("slap", t); if (s.hat[k] !== ".") this.beatOf("hat", t);
      const b = s.bass[k]; if (part > 0 && b !== ".") this.pluck(hz(root - 12 + Number.parseInt(b, 16)), t, step * 1.8, 0.2, "triangle", 420);
      if (k === 0) for (const n of [0, 4, 7, 9]) this.pluck(hz(root + 12 + n), t, step * 15, 0.028, "sawtooth", s.bright, 0.12);
      if (part > 3) { const n = s.tune[(bar % s.tune.length)][k]; if (n !== ".") this.pluck(hz(root + 24 + s.scale[Number.parseInt(n, 16)]), t, step * s.long, 0.07, "sawtooth", s.bright * 2.4); } this.at += step; }
  }
  private pluck(f: number, t: number, long: number, loud: number, type: OscillatorType, cut: number, soft = 0.008) { const c = this.ctx!, o = c.createOscillator(), q = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = f; q.type = "lowpass"; q.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + soft); g.gain.exponentialRampToValueAtTime(0.0006, t + long); o.connect(q).connect(g).connect(this.speaker!); o.start(t); o.stop(t + long + 0.02); }
  private beatOf(kind: "kick" | "snare" | "slap" | "hat", t: number) {
    const c = this.ctx!; if (kind === "kick" || kind === "slap") { const o = c.createOscillator(), g = c.createGain(), hi = kind === "slap"; o.frequency.setValueAtTime(hi ? 300 : 130, t); o.frequency.exponentialRampToValueAtTime(hi ? 170 : 45, t + 0.11); g.gain.setValueAtTime(hi ? 0.24 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.0008, t + (hi ? 0.12 : 0.24)); o.connect(g).connect(this.speaker!); o.start(t); o.stop(t + 0.3); if (!hi) return; }
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), long = kind === "hat" ? 0.04 : 0.13; s.buffer = this.air; q.type = kind === "hat" ? "highpass" : "bandpass"; q.frequency.value = kind === "hat" ? 7000 : 1700; g.gain.setValueAtTime(kind === "hat" ? 0.07 : 0.24, t); g.gain.exponentialRampToValueAtTime(0.0008, t + long); s.connect(q).connect(g).connect(this.speaker!); s.start(t, Math.random()); s.stop(t + long + 0.02);
  }

  private file(id: string) { let p = this.files.get(id); if (!p) { p = fetch(`${import.meta.env.BASE_URL}voice/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no voice")))).then((b) => this.ctx!.decodeAudioData(b)).catch(() => null); this.files.set(id, p); } return p; }
  /** Fetches a voice before it is needed. */
  ready(l: Line) { const id = voiceOf(l); if (!this.muted && this.ctx && this.known?.has(id)) void this.file(id); }
  hush() { this.turn++; this.speaking = false; try { this.voice?.stop(); } catch { /* it had ended */ } this.voice = null; if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }
  /** Says a line. Resolves when it is over. */
  async say(l: Line): Promise<void> {
    this.hush(); if (this.muted) return; this.wake(); const turn = this.turn, id = voiceOf(l); if (!this.ctx) return; this.speaking = true; this.last = Date.now();
    const sound = this.known?.has(id) ? await this.file(id) : null; if (turn !== this.turn) return;
    if (sound && this.ctx.state === "running") { await new Promise<void>((done) => { const s = this.voice = this.ctx!.createBufferSource(); s.buffer = sound; s.connect(this.out); s.onended = () => done(); s.start(); }); if (turn === this.turn) this.speaking = false; return; }
    // Without a file the browser reads it, if it has a Hindi or Marathi voice.
    const any = typeof speechSynthesis === "undefined" ? undefined : speechSynthesis.getVoices().find((v) => /^hi/i.test(v.lang)) ?? speechSynthesis.getVoices().find((v) => /^mr/i.test(v.lang)); if (!any) { this.speaking = false; return; }
    await new Promise<void>((done) => { const u = new SpeechSynthesisUtterance(l.hi); u.voice = any; u.lang = any.lang; u.rate = 1.08; u.pitch = 0.7 + (l.who.charCodeAt(0) % 7) * 0.1; u.onend = u.onerror = () => done(); speechSynthesis.speak(u); }); if (turn === this.turn) this.speaking = false;
  }
  /** Never waits for a voice longer than this. */
  get busy() { return this.speaking && Date.now() - this.last < 9000; }
}
export const sound = new Sound();
