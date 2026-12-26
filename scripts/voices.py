"""Makes the voice files in public/voice. Every person has their own pitch and speed.

npx rolldown scripts/voice-lines.ts --platform node --file /tmp/lines.mjs && node /tmp/lines.mjs > /tmp/lines.json
pip install piper-tts, get hi_IN-pratham-medium and hi_IN-priyamvada-medium from huggingface.co/rhasspy/piper-voices, then:
python3 scripts/voices.py /tmp/lines.json <folder with pratham.onnx and priyamvada.onnx> public/voice
"""
import json, os, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from piper import PiperVoice, SynthesisConfig

# Voice, pitch (1 is as recorded), and how slowly they speak.
MAN, WOMAN = "pratham", "priyamvada"
CAST = {
    "You": (MAN, 1.0, 0.95), "Krish": (MAN, 1.1, 0.86), "Anand": (MAN, 1.04, 0.98), "Vedant": (MAN, 1.16, 0.93), "Raka": (MAN, 0.84, 1.0), "Inspector Jadhav": (MAN, 0.88, 0.96), "Pizza wala": (MAN, 0.88, 0.96),
    "Hawaldar Patil": (MAN, 0.94, 1.1), "Bunty": (MAN, 1.22, 0.9), "Pakya": (MAN, 1.13, 0.84), "Seth": (MAN, 0.92, 1.02), "Ramu kaka": (MAN, 0.86, 1.16), "Kadam kaka": (MAN, 0.82, 1.2), "Jugaad": (MAN, 1.02, 0.84), "Kalia": (MAN, 0.8, 0.92),
    "Chhotu": (MAN, 1.26, 0.9), "Unknown": (MAN, 0.74, 1.1), "Driver": (MAN, 0.96, 0.84), "Rickshaw": (MAN, 1.06, 0.86), "Didi": (WOMAN, 1.04, 0.95), "Doctor": (WOMAN, 0.97, 0.95), "Mummy": (WOMAN, 0.92, 1.02), "Naik aunty": (WOMAN, 0.88, 0.96),
    "Meme": (MAN, 1.1, 0.88), "Guard Sawant": (MAN, 0.9, 0.98), "Guard More": (MAN, 0.98, 1.0),
    "Bot": (WOMAN, 1.12, 0.94), "Neel": (MAN, 1.06, 0.92), "Shahbuddin": (MAN, 0.95, 0.94), "Prathamesh": (MAN, 1.02, 0.9), "Prashil": (MAN, 1.18, 0.92), "Rishiraj": (MAN, 1.08, 0.94), "Keshav": (MAN, 0.97, 0.98), "Ashish": (MAN, 1.13, 0.96), "Santosh": (MAN, 0.91, 0.95), "Sahil": (MAN, 1.2, 0.9),
    "Pandit ji": (MAN, 0.8, 1.08),
    "DJ Bunty": (MAN, 0.93, 0.84), "Trainer Rocky": (MAN, 0.83, 0.92), "Coach Rane": (MAN, 0.89, 0.94),
    "Joel": (MAN, 1.0, 0.95), "Imran": (MAN, 0.96, 0.95), "Farhan": (MAN, 1.06, 0.92), "Omkar": (MAN, 0.93, 0.96), "Dhruv": (MAN, 1.12, 0.9), "Tara": (WOMAN, 1.06, 0.92), "Sneha": (WOMAN, 1.16, 0.9), "Riya": (WOMAN, 1.0, 0.92), "Pooja": (WOMAN, 1.09, 0.96), "Kavya": (WOMAN, 1.19, 0.92),
}
lines, models, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
voices = {v: PiperVoice.load(f"{models}/{v}.onnx") for v in (MAN, WOMAN)}
def make(l):
    voice, pitch, slow = CAST[l["who"]]; tmp, end = f"{out}/{l['id']}.wav", f"{out}/{l['id']}.mp3"
    with wave.open(tmp, "wb") as w: voices[voice].synthesize_wav(l["hi"], w, syn_config=SynthesisConfig(length_scale=slow * pitch, noise_scale=0.75, noise_w_scale=0.9))
    # Reading it faster raises the voice, and it was spoken that much slower before.
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", f"asetrate={int(22050 * pitch)},aresample=24000,silenceremove=1:0:-50dB,loudnorm=I=-17:TP=-1.5", "-ac", "1", "-ar", "24000", "-b:a", "32k", "-map_metadata", "-1", end], check=True); os.remove(tmp)
with ThreadPoolExecutor(3) as pool: list(pool.map(make, lines))
keep = {l["id"] for l in lines}
for f in os.listdir(out):
    if f.endswith(".mp3") and f[:-4] not in keep: os.remove(f"{out}/{f}")
json.dump(sorted(keep), open(f"{out}/list.json", "w"), separators=(",", ":"))
print(len(lines), "voices")
