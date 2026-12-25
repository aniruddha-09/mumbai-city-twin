import { voiceOf, type Line } from "../game/lines";
import type { Noise } from "../game/journey";

/** Which background can be heard, and how loud, from 0 to 1. */
export type Bed = { street: number; rain: number; engine: number; /** 0 is standing, 1 is full speed. */ revs: number; train: number; drums: number; heart: number };
const KEY = "sound", SILENT: Bed = { street: 0, rain: 0, engine: 0, revs: 0, train: 0, drums: 0, heart: 0 };

/** Every sound of the game is made here in the browser, except the voices, which are small files. */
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
  play(kind: Noise | "ting" | "win" | "lose" | "dhol") {
    if (this.muted || !this.ctx) return;
    switch (kind) {
      case "horn": for (const t of [0, 0.24]) for (const f of [415, 523]) this.tone(f, f * 0.98, t, 0.19, 0.09, "square"); break;
      case "thud": this.puff(260, 0, 0.22, 0.7); this.tone(110, 45, 0, 0.2, 0.5); break;
      case "hit": this.puff(1300, 0, 0.09, 0.5, "bandpass"); this.tone(190, 60, 0, 0.12, 0.4); break;
      case "whistle": for (const t of [0, 0.3]) this.tone(2350, 2250, t, 0.24, 0.1); break;
      case "coin": this.tone(1560, 1550, 0, 0.16, 0.13); this.tone(2090, 2080, 0.07, 0.3, 0.12); break;
      case "paper": this.puff(3200, 0, 0.12, 0.2, "highpass"); break;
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
  quiet() { this.hear(SILENT); this.hush(); }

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
