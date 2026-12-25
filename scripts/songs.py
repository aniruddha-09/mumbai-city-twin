"""Makes the songs of the car radio: words, tunes and all instruments are written for this game. The singers are the Hindi voices of Piper, brought to the notes with WORLD.
python3 scripts/songs.py <folder with pratham.onnx and priyamvada.onnx> public/songs [number of one song]
"""
import json, os, subprocess, sys, wave
import numpy as np, pyworld as pw
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
from piper import PiperVoice, SynthesisConfig

SR = 32000
MAJOR, KHAMAJ, MINOR, BHAIRAVI = [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 7, 8, 10]
# A line is words with their syllables, and one digit for each syllable: 2 is Sa, 0 and 1 are below it. Every line lasts two bars.
def line(who, words, tune): return who, [(w.split("/")[0], int(w.split("/")[1])) for w in words.split()], tune.replace(" ", "")
M, W, B = "pratham", "priyamvada", "both"
SONGS = [
    dict(file="tere-sang", name="Tere Sang Chala", bpm=92, sa=57, scale=MAJOR, chords=[0, 5, 3, 4], beat="romance", hook="4.6.7.6.5.4.6...4.5.6.4.3.2.....",
         verse=[line(M, "तेरे/2 संग/1 चला/2 मैं/1 शहर/2 से/1 दूर/1", "44 5 67 6 56 4 4"), line(M, "हवा/2 में/1 घुला/2 है/1 तेरा/2 सुरूर/2", "44 5 67 8 76 56"), line(W, "रुक/1 जा/1 ज़रा/2 यह/1 शाम/1 ढले/2", "9 8 78 7 6 56"), line(B, "हाथों/2 में/1 हाथ/1 लिए/2 चलें/2", "45 6 5 43 32")],
         middle=[line(W, "लहरों/2 ने/1 पूछा/2 तेरा/2 नाम/1", "77 8 99 87 8"), line(W, "मैंने/2 लिखा/2 दिल/1 पे/1 सलाम/2", "99 87 8 7 66"), line(M, "भीगी/2 सी/1 राहें/2 बुलाती/3 हैं/1", "77 8 99 876 7"), line(B, "यादें/2 तेरी/2 गुनगुनाती/4 हैं/1", "67 65 4543 4")]),
    dict(file="gaadi-meri", name="Gaadi Meri Udti Jaaye", bpm=118, sa=55, scale=KHAMAJ, chords=[0, 0, 3, 4], beat="bhangra", hook="6.66.7.6.5.4.5.66.66.7.8.7.6.4.",
         verse=[line(M, "गाड़ी/2 मेरी/2 उड़ती/2 जाए/2", "66 67 65 66"), line(M, "सारी/2 दुनिया/2 देखती/3 जाए/2", "66 67 876 55"), line(B, "ढोल/1 बजा/2 दे/1 यार/1 मेरे/2", "9 98 7 8 76"), line(B, "आज/1 की/1 रात/1 ना/1 जाए/2", "6 7 6 5 44")],
         middle=[line(W, "झुमका/2 मेरा/2 झन/1 झन/1 बोले/2", "88 89 8 7 88"), line(W, "दिल/1 का/1 राज़/1 यह/1 सबको/2 खोले/2", "8 9 8 7 67 66"), line(M, "एक्सीलेटर/5 दबा/2 दे/1 ज़रा/2", "66778 87 6 77"), line(B, "नाचे/2 सारा/2 शहर/2 मेरा/2", "98 76 56 44")]),
    dict(file="baarish", name="Baarish Wali Raat", bpm=78, sa=54, scale=MINOR, chords=[0, 5, 2, 6], beat="rain", hook="6...5.4.5...4.3.4...3.2.3.4.....",
         verse=[line(W, "बारिश/2 वाली/2 रात/1 है/1 यह/1", "66 65 4 5 4"), line(W, "तेरी/2 मेरी/2 बात/1 है/1 यह/1", "44 45 6 5 4"), line(M, "भीग/1 गए/2 दो/1 दिल/1 यहाँ/2", "7 87 6 5 66"), line(B, "कैसी/2 यह/1 सौगात/2 है/1 यह/1", "54 3 45 3 2")],
         middle=[line(M, "खिड़की/2 पे/1 बूँदें/2 गिरती/2 रहीं/2", "88 9 87 78 77"), line(M, "बातें/2 पुरानी/3 मिलती/2 रहीं/2", "66 789 87 66"), line(W, "चाय/1 की/1 प्याली/2 आधी/2 तेरी/2", "8 9 87 78 77"), line(B, "आधी/2 सी/1 दुनिया/2 मेरी/2", "66 5 43 22")]),
    dict(file="goregaon", name="Goregaon Ki Galiyon Mein", bpm=106, sa=57, scale=MAJOR, chords=[0, 3, 4, 0], beat="dholak", hook="4.4.5.6.4...6.6.7.8.6...5.4.3.2.",
         verse=[line(M, "गोरेगाँव/4 की/1 गलियों/2 में/1", "4456 7 65 6"), line(M, "यारों/2 की/1 यारी/2 मिली/2", "66 7 87 66"), line(B, "कट्टे/2 पे/1 चाय/1 दो/1 कटिंग/2", "88 7 8 7 67"), line(B, "और/1 दुनिया/2 सारी/2 मिली/2", "6 56 54 44")],
         middle=[line(W, "लोकल/2 में/1 धक्के/2 खाते/2 हैं/1", "77 8 99 87 8"), line(W, "फिर/1 भी/1 हम/1 मुस्कुराते/4 हैं/1", "8 7 8 9876 7"), line(M, "सपने/2 बड़े/2 हैं/1 जेब/1 में/1", "66 78 7 8 7"), line(B, "फिर/1 भी/1 गाने/2 गाते/2 हैं/1", "6 7 65 43 4")]),
    dict(file="dil-ne-kaha", name="Dil Ne Kaha Haan", bpm=100, sa=56, scale=KHAMAJ, chords=[0, 5, 1, 4], beat="disco", hook="8.7.6.7.8...6.5.6.7.6.5.4.......",
         verse=[line(W, "दिल/1 ने/1 कहा/2 हाँ/1 हाँ/1 हाँ/1", "6 7 88 7 6 7"), line(W, "तूने/2 कहा/2 ना/1 ना/1 ना/1", "66 77 6 5 6"), line(M, "आँखों/2 ने/1 सब/1 कह/1 दिया/2", "88 9 8 7 88"), line(B, "अब/1 छुपना/2 क्या/1 जान/1 ए/1 जाँ/1", "7 65 4 5 4 4")],
         middle=[line(M, "समंदर/3 किनारे/3 बैठे/2 हम/1", "667 889 87 8"), line(M, "गुलाबों/3 से/1 महके/2 हम/1", "789 8 76 7"), line(W, "एक/1 वादा/2 तेरा/2 एक/1 मेरा/2", "8 98 78 7 66"), line(B, "साथ/1 रहेंगे/3 हर/1 दम/1", "6 765 4 4")]),
]
rng = np.random.default_rng(7)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
filt = lambda x, f, kind="low", order=2: sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)
def add(to, x, at, gain=1.0):
    i = int(at * SR); n = min(len(x), len(to) - i)
    if n > 0 and i >= 0: to[i:i + n] += x[:n] * gain
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, n / SR - t) / r)

# ---- Instruments
def pluck(f, long, bright=0.5, buzz=0.0):
    n, p = int(long * SR), max(2, int(round(SR / f))); y = np.zeros(n); e = filt(rng.uniform(-1, 1, p), 1500 + bright * 9000); y[:min(p, n)] = e[:min(p, n)]
    for i in range(p, n, p):  # one period after the other
        prev = y[i - p:i]; y[i:i + p] = (0.996 * (0.5 * prev + 0.5 * np.roll(prev, 1)))[:min(p, n - i)]
    if buzz: y = y + buzz * filt(np.tanh(y * 6), 1800, "high")
    return y * env(n, 0.001, 0.05)
def flute(f0, long):
    n = int(long * SR); t = np.arange(n) / SR; v = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.35); ph = 2 * np.pi * np.cumsum(f0 * v * (1 - 0.03 * np.exp(-t / 0.03))) / SR
    return (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph) + 0.05 * filt(rng.normal(size=n), [f0 * 0.9, min(f0 * 3, 15000)], "band")) * env(n, 0.05, 0.09)
def strings(notes, long, bright=2200):
    n = int(long * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for m in notes:
        for d in (-0.07, 0.0, 0.08): f = hz(m + d); y += 2 * ((t * f + rng.random()) % 1) - 1
    return filt(y, bright) * env(n, 0.35, 0.45) / (3 * len(notes))
def bass(f, long): n = int(long * SR); t = np.arange(n) / SR; return np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 2.2) * env(n, 0.006, 0.04)
def drum(kind):
    t = np.arange(int(0.45 * SR)) / SR; noise = rng.normal(size=len(t))
    if kind == "ge": return np.sin(2 * np.pi * np.cumsum(72 + 46 * (1 - np.exp(-t * 14))) / SR) * np.exp(-t * 8) + 0.1 * filt(noise, 500) * np.exp(-t * 60)
    if kind == "na": return sum(a * np.sin(2 * np.pi * 330 * k * t) * np.exp(-t * d) for k, a, d in ((1, 0.35, 26), (2, 0.6, 13), (3, 0.35, 17), (4, 0.16, 24))) + 0.25 * filt(noise, 2500, "high") * np.exp(-t * 150)
    if kind == "tin": return sum(a * np.sin(2 * np.pi * 330 * k * t) * np.exp(-t * d) for k, a, d in ((1, 0.6, 9), (2, 0.25, 14))) + 0.1 * filt(noise, 2500, "high") * np.exp(-t * 180)
    if kind == "kick": return np.sin(2 * np.pi * np.cumsum(46 + 95 * np.exp(-t * 34)) / SR) * np.exp(-t * 9)
    if kind == "clap": return sum(filt(noise, [900, 4200], "band") * np.exp(-np.maximum(0, t - d) * 38) * (t >= d) for d in (0, 0.011, 0.023)) * 0.6
    if kind == "dhol": return np.sin(2 * np.pi * np.cumsum(62 + 60 * np.exp(-t * 20)) / SR) * np.exp(-t * 7) * 1.1 + 0.25 * filt(noise, 900) * np.exp(-t * 40)
    if kind == "tilli": return filt(noise, [1800, 6500], "band") * np.exp(-t * 55) * 0.9 + 0.3 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 45)
    return filt(noise, 7500, "high") * np.exp(-t * (70 if kind == "hat" else 26)) * 0.6
# Sixteen steps to a bar.
BEATS = {
    "romance": dict(ge="x.....x...x.....", na="..x.x...x...x.x.", tin="......x.......x.", ring="x.x.x.x.x.x.x.x.", kick="x.......x......."),
    "bhangra": dict(dhol="x..x..x.x..x..x.", tilli="..xx.xx...xx.xx.", clap="....x.......x...", hat="x.x.x.x.x.x.x.x.", kick="x...x...x...x..."),
    "rain": dict(ge="x.........x.....", na="....x.......x..x", ring="....x.......x...", hat="..x...x...x...x."),
    "dholak": dict(ge="x..x..x...x...x.", na="..x.x..xx.x.x..x", clap="....x.......x...", ring="x.x.x.x.x.x.x.x.", kick="x.......x......."),
    "disco": dict(kick="x...x...x...x...", clap="....x.......x...", hat="..x...x...x...x.", na="x.xx..x.x.xx..xx", ge="x......x..x....."),
}
LOUD = dict(ge=0.8, na=0.34, tin=0.3, ring=0.09, kick=0.75, dhol=0.85, tilli=0.32, clap=0.36, hat=0.13)

# ---- Singers
voices, said = {}, {}
def speak(who, word):
    if (who, word) in said: return said[who, word]
    tmp = f"/tmp/song-{os.getpid()}.wav"
    with wave.open(tmp, "wb") as w: voices[who].synthesize_wav(word, w, syn_config=SynthesisConfig(length_scale=1.25, noise_scale=0.4, noise_w_scale=0.4))
    with wave.open(tmp) as w: x, r = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768, w.getframerate()
    os.remove(tmp); x = resample_poly(x, SR, r).astype(np.float64); loud = np.abs(x) > 0.02 * np.abs(x).max(); a, b = np.argmax(loud), len(x) - np.argmax(loud[::-1]); x = np.ascontiguousarray(x[max(0, a - 200):b + 400])
    f0, t = pw.harvest(x, SR); said[who, word] = f0, pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR); return said[who, word]
def sing(who, word, notes, lengths):
    """One word on its notes. The first sound keeps its speed, and the vowel is held."""
    f0, sp, ap = speak(who, word); n, total = len(f0), sum(lengths); m = max(8, int(total / 0.005)); on, off = min(int(n * 0.22), 28), min(int(n * 0.12), 14)
    at = np.interp(np.arange(m), [0, min(on, m * 0.3), m - min(off, m * 0.15), m - 1], [0, on, n - 1 - off, n - 1]); i, k = np.floor(at).astype(int), (at % 1)[:, None]; j = np.minimum(i + 1, n - 1)
    pitch, t = np.zeros(m), np.arange(m) * 0.005; edge = 0
    for note, l in zip(notes, lengths): pitch[int(edge / 0.005):] = note; edge += l
    glide = np.ones(9) / 9; pitch = np.convolve(np.pad(pitch, 4, "edge"), glide, "valid"); held = np.minimum(1, np.maximum(0, t - total + lengths[-1] - 0.18) / 0.25); pitch += 0.28 * np.sin(2 * np.pi * 5.4 * t) * held - 0.7 * np.exp(-t / 0.03)
    talks = f0[np.minimum(np.round(at).astype(int), n - 1)] > 0; y = pw.synthesize(np.where(talks, hz(pitch), 0.0), np.ascontiguousarray(sp[i] * (1 - k) + sp[j] * k), np.ascontiguousarray(ap[i] * (1 - k) + ap[j] * k), SR)
    e = np.minimum(1, np.minimum(np.arange(len(y)) / 160, (len(y) - np.arange(len(y))) / 900)); return y * e / (np.sqrt(np.mean(y ** 2)) + 1e-9) * 0.11
def rhythm(words, beats=8.0):
    """A length for every syllable, so that each line fills its bars and rests a little at the end."""
    n = sum(k for _, k in words); out = [0.5] * n; ends = np.cumsum([k for _, k in words]) - 1; room = beats - 1 - n * 0.5; out[-1] += min(1.5, room); room -= min(1.5, room)
    for e in [*ends[1::2], *ends[0::2], *range(n)]:
        if room >= 0.5 and e < n - 1: out[e] += 0.5; room -= 0.5
    return out

def make(s, out):
    beat = 60 / s["bpm"]; bar = beat * 4; scale, sa = s["scale"], s["sa"]; note = lambda d: sa + 12 * ((d) // 7) + scale[d % 7]
    plan = ["hook", "hook", "verse", "verse2", "hook", "middle", "verse", "hook"]; bars = {"hook": 4, "verse": 8, "verse2": 8, "middle": 8}; total = sum(bars[p] for p in plan) * bar + 2.5; n = int(total * SR)
    song, back, dry, hall = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n); kit = {k: drum(k) for k in LOUD}; t = 0.0
    for q, part in enumerate(plan):
        size = bars[part]; busy = part != "hook" or q > 0
        for b in range(size):
            at, c = t + b * bar, s["chords"][(b // (2 if size == 8 and s["bpm"] < 90 else 1)) % 4]; tri = [note(c), note(c + 2), note(c + 4)]; add(back, strings([x + 12 for x in tri] + [tri[0]], bar * 1.12), at, 0.3 if part == "hook" else 0.2)
            for k, l in ((0, 1.4), (1.5, 0.5), (2, 1.4), (3.5, 0.5)): add(dry, bass(hz(note(c) - 12 if k != 1.5 else note(c + 4) - 24), l * beat), at + k * beat, 0.34)
            if busy or b > 1:
                for name, steps in BEATS[s["beat"]].items():
                    row = steps if not (b % 4 == 3 and name in ("na", "tilli")) else steps[:8] + "x.xxx.xx"
                    for k, x in enumerate(row):
                        if x == "x": add(dry, kit[name], at + (k + (0.16 if k % 2 else 0)) * beat / 4 + rng.normal() * 0.002, LOUD[name] * (1 if k % 4 == 0 else 0.78) * rng.uniform(0.88, 1.06) * 0.62)
            if part != "hook" or s["beat"] == "rain":  # santoor behind the singer
                for k in range(8): add(hall, pluck(hz(tri[(k * 2) % 3] + 12 + (12 if k % 4 == 3 else 0)), 0.5, 0.7), at + k * beat / 2, 0.09)
        if part == "hook":
            for r in range(2):
                h = s["hook"]
                for k, x in enumerate(h):
                    if x != ".": rest = len(h[k + 1:]) - len(h[k + 1:].lstrip(".")) + 1; f, where, l = hz(note(int(x) - 2) + 12), t + r * 2 * bar + k * beat / 4, rest * beat / 4; add(hall, pluck(f / 2 if s["beat"] in ("bhangra", "dholak") else f, min(1.4, l + 0.5), 0.8, 0.18), where, 0.34); (add(hall, flute(f, l * 0.95), where, 0.085) if q % 2 or s["beat"] in ("rain", "romance") else None)
        else:
            for i, (who, words, tune) in enumerate(s["middle"] if part == "middle" else s["verse"]):
                lengths, degrees, at, k = rhythm(words), [int(c) for c in tune], t + i * 2 * bar, 0; assert len(degrees) == len(lengths), (s["name"], words, len(degrees), len(lengths))
                for word, count in words:
                    ln = [x * beat for x in lengths[k:k + count]]; ns = [note(d - 2) for d in degrees[k:k + count]]
                    if who in (M, B): add(song, sing(M, word, [x for x in ns], ln), at, 1.0 if who == M else 0.75)
                    if who in (W, B): add(song, sing(W, word, [x + (12 if max(ns) + 12 < 77 else 0) for x in ns], ln), at, 1.0 if who == W else 0.7)
                    at += sum(ln); k += count
                if at < t + (i + 1) * 2 * bar - beat * 0.4 and part != "verse": add(hall, flute(hz(note(degrees[-1]) + 12), beat * 0.8), at, 0.05)
        t += size * bar
    song = filt(song, 130, "high"); song = song + 0.25 * filt(song, 3000, "high")
    room = lambda k: rng.normal(size=int(1.7 * SR)) * np.exp(-np.arange(int(1.7 * SR)) / SR * 3.6) * k; echo = np.zeros(n); d = int(beat * 0.75 * SR); echo[d:] = song[:-d] * 0.16; wet_in = filt(song * 0.5 + hall * 0.6 + back * 0.25 + dry * 0.05, 5200)
    side = [fftconvolve(wet_in, room(0.022))[:n] for _ in range(2)]; mid = song * 0.95 + echo + hall + dry * 0.85 + back * 0.75; wide = np.zeros(n); wide[400:] = (hall * 0.25 + back * 0.4)[:-400]
    y = np.stack([mid + side[0] + wide, mid + side[1] - wide]); y = np.tanh(y / np.quantile(np.abs(y), 0.998) * 0.95); y *= np.minimum(1, (n - np.arange(n)) / (2 * SR))
    tmp = f"{out}/{s['file']}.wav"
    with wave.open(tmp, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T * 30000).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "32000", "-b:a", "80k", "-map_metadata", "-1", f"{out}/{s['file']}.mp3"], check=True); os.remove(tmp); print(s["name"], round(total), "s", flush=True)

if __name__ == "__main__":
    models, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
    for v in (M, W): voices[v] = PiperVoice.load(f"{models}/{v}.onnx")
    for s in ([SONGS[int(sys.argv[3])]] if len(sys.argv) > 3 else SONGS): make(s, out)
