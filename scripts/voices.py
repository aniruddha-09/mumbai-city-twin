"""Makes the voice files in public/voice. Every person has their own voice, and every line has a mood from moods.json:
h happy, t teasing, a angry, f afraid or out of breath, s sad, l soft, c calm.

npx rolldown scripts/voice-lines.ts --platform node --file /tmp/lines.mjs && node /tmp/lines.mjs print > /tmp/lines.json
pip install chatterbox-tts kokoro-onnx soundfile librosa faster-whisper "setuptools<80"
Get ResembleAI/chatterbox (as work/model), onnx-community/Kokoro-82M-v1.0-ONNX (model.onnx and voices, as work/kokoro) and Systran/faster-whisper-small (as work/ears) from huggingface.co, then:
python3 scripts/voices.py cast work                          the voices, each once excited, once angry, once soft
python3 scripts/voices.py say work /tmp/lines.json 0 1       every line. With 0 2 and 1 2 two of them share the work
python3 scripts/voices.py pack work /tmp/lines.json public/voice
"""
import difflib, json, logging, os, re, subprocess, sys, warnings
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
warnings.filterwarnings("ignore"); logging.disable(50)

# Voices that belong to nobody: two made-up voices, how much of the second, and the pitch.
VOICES = {
    "hero": ("hm_omega", "am_puck", .35, 1.0), "krish": ("hm_psi", "am_fenrir", .4, 1.06), "anand": ("hm_omega", "hm_psi", .5, .97), "vedant": ("hm_psi", "am_puck", .45, 1.12), "raka": ("hm_omega", "am_onyx", .45, .86), "jadhav": ("hm_psi", "bm_george", .4, .92),
    "old": ("hm_omega", "bm_george", .3, .88), "jugaad": ("hm_psi", "am_echo", .45, .98), "bot": ("hf_alpha", "af_heart", .4, 1.06), "mummy": ("hf_beta", "bf_emma", .35, .93), "didi": ("hf_beta", "af_bella", .35, 1.0),
    # The house of Bada Boss.
    "chamko": ("hf_alpha", "af_nova", .4, 1.12), "jumbo": ("hm_omega", "am_michael", .4, .88), "zulfi": ("hm_psi", "bm_lewis", .45, .95), "vibhu": ("hm_psi", "am_liam", .5, 1.1), "kanta": ("hf_beta", "bf_isabella", .3, .9), "vakil": ("hf_alpha", "bf_alice", .45, .95), "golu": ("hm_omega", "am_adam", .4, 1.12), "shanti": ("hf_beta", "af_nicole", .4, 1.05), "boss": ("hm_omega", "bm_george", .4, .78),
}
# Who speaks with which voice, and how much higher or lower.
CAST = {
    "Chamko": ("chamko", 1), "Jumbo": ("jumbo", 1), "Zulfi": ("zulfi", 1), "Vibhu": ("vibhu", 1), "Kanta Tai": ("kanta", 1), "Vakil Madam": ("vakil", 1), "Golu": ("golu", 1), "Shanti": ("shanti", 1), "Bada Boss": ("boss", .94), "Guard": ("jadhav", 1),
    "You": ("hero", 1), "Krish": ("krish", 1), "Anand": ("anand", 1), "Vedant": ("vedant", 1), "Raka": ("raka", 1), "Inspector Jadhav": ("jadhav", 1), "Pizza wala": ("jadhav", 1), "Hawaldar Patil": ("old", 1.08), "Bunty": ("vedant", 1.1), "Pakya": ("krish", 1.06), "Seth": ("anand", .92), "Ramu kaka": ("old", 1), "Kadam kaka": ("old", .95), "Jugaad": ("jugaad", 1), "Kalia": ("raka", .96), "Chhotu": ("vedant", 1.15), "Unknown": ("raka", .88), "Driver": ("jugaad", .95), "Rickshaw": ("anand", 1.06), "Didi": ("didi", 1), "Doctor": ("didi", .96), "Mummy": ("mummy", 1), "Naik aunty": ("mummy", .95), "Meme": ("jugaad", 1.08), "Guard Sawant": ("jadhav", 1.05), "Guard More": ("jugaad", 1.03), "Bot": ("bot", 1), "Neel": ("anand", 1.03), "Shahbuddin": ("jadhav", 1.08), "Prathamesh": ("krish", .96), "Prashil": ("vedant", 1.05), "Rishiraj": ("hero", 1.06), "Keshav": ("anand", .97), "Ashish": ("vedant", .96), "Santosh": ("jugaad", .92), "Sahil": ("krish", 1.1), "Pandit ji": ("old", .9), "DJ Bunty": ("krish", .92), "Trainer Rocky": ("raka", 1.04), "Coach Rane": ("jadhav", .95), "Joel": ("hero", .95), "Imran": ("jugaad", 1), "Farhan": ("krish", 1.03), "Omkar": ("hero", .92), "Dhruv": ("vedant", 1.02), "Tara": ("bot", .96), "Sneha": ("bot", 1.07), "Riya": ("didi", 1.04), "Pooja": ("didi", 1.08), "Kavya": ("bot", 1.1)
}
# How strong the feeling is, how closely the words are kept, and which of the three samples leads.
FEEL = {"h": (.9, .4, "up"), "t": (.75, .4, "up"), "a": (1.05, .35, "hot"), "f": (1.05, .35, "up"), "s": (.85, .35, "low"), "l": (.7, .35, "low"), "c": (.55, .45, "low")}
SAMPLES = {
    "up": ("अरे वाह! क्या बात है यार, मज़ा आ गया! आज तो पार्टी बनती है! सुन ना, जल्दी आ, जल्दी!", 1.15, .35),
    "hot": ("क्या बोला तू? हिम्मत कैसे हुई तेरी! अभी के अभी निकल यहाँ से! समझा क्या? निकल!", 1.3, .3),
    "low": ("सुन ना... मुझे कुछ कहना है। पता नहीं कैसे बोलूँ... तेरे बिना कुछ अच्छा नहीं लगता।", .9, .3),
}
HELLO = "नमस्ते दोस्तों! कैसे हो सब लोग? आज मौसम कितना अच्छा है ना? चलो, कहीं घूमने चलते हैं! बहुत मज़ा आएगा, सच में!"
RATE = 24000


def speaker(work):
    import torch
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    m = ChatterboxMultilingualTTS.from_local(Path(work, "model"), "cpu"); flow, sound = m.s3gen.flow.inference, m.s3gen.inference
    def half(*a, **k):  # half precision for the slow part, which newer processors do quickly
        with torch.autocast("cpu", torch.bfloat16): r = flow(*a, **k)
        return (r[0].float(), *r[1:]) if isinstance(r, tuple) else r.float()
    m.s3gen.flow.inference = half; m.s3gen.inference = lambda *a, **k: sound(*a, **{**k, "n_cfm_timesteps": 8}); return m


def cast(work):
    import librosa, numpy as np, soundfile as sf, torch
    from kokoro_onnx import Kokoro
    load = lambda v: np.fromfile(f"{work}/kokoro/{v}.bin", dtype=np.float32).reshape(-1, 1, 256)
    with open(f"{work}/mix.bin", "wb") as f: np.savez(f, **{n: load(a) * (1 - w) + load(b) * w for n, (a, b, w, _) in VOICES.items()})
    first, m = Kokoro(f"{work}/kokoro/model.onnx", f"{work}/mix.bin"), speaker(work); os.makedirs(f"{work}/cast", exist_ok=True)
    for n, (_, _, _, pitch) in VOICES.items():
        base = f"{work}/cast/{n}.wav"
        if os.path.exists(f"{work}/cast/{n}_low.wav"): continue
        a, sr = first.create(HELLO, voice=n, speed=1.05, lang="hi"); sf.write(base, librosa.resample(a, orig_sr=int(sr * pitch), target_sr=RATE), RATE)
        for name, (text, strong, close) in SAMPLES.items(): torch.manual_seed(1); sf.write(f"{work}/cast/{n}_{name}.wav", m.generate(text, "hi", audio_prompt_path=base, exaggeration=strong, cfg_weight=close).squeeze().numpy(), RATE)


def say(work, lines, part, parts):
    import librosa, soundfile as sf, torch
    from faster_whisper import WhisperModel
    lines, moods = json.load(open(lines)), json.load(open(Path(__file__).with_name("moods.json"))); m, ears = speaker(work), WhisperModel(f"{work}/ears", device="cpu", compute_type="int8"); os.makedirs(f"{work}/out", exist_ok=True)
    plain = lambda s: re.sub(r"[^\u0900-\u0963\u0966-\u097fa-z0-9]", "", s.lower().replace("ँ", "ं").replace("़", "")); led = None
    order = sorted(range(len(lines)), key=lambda i: (CAST[lines[i]["who"]][0], FEEL[moods.get(lines[i]["id"], "h")][2], i))
    for i in [i for k, i in enumerate(order) if k * int(parts) // len(order) == int(part)]:
        l = lines[i]; end = f"{work}/out/{l['id']}.wav"
        if os.path.exists(end): continue
        strong, close, name = FEEL[moods.get(l["id"], "h")]; lead = (f"{work}/cast/{CAST[l['who']][0]}_{name}.wav", strong)
        if lead != led: m.prepare_conditionals(lead[0], exaggeration=strong); led = lead
        best = (-1, None)
        for k in range(3):  # until the words can be understood
            torch.manual_seed(i * 10 + k); w = m.generate(l["hi"], "hi", exaggeration=strong, cfg_weight=close, temperature=.8 if k < 2 else .65).squeeze().numpy()
            heard = "".join(s.text for s in ears.transcribe(librosa.resample(w, orig_sr=RATE, target_sr=16000), language="hi", beam_size=2, condition_on_previous_text=False)[0])
            score = difflib.SequenceMatcher(None, plain(l["hi"]), plain(heard)).ratio() - (.25 if len(w) / RATE > max(2.2, len(l["hi"]) * .13 + 1.6) else 0)
            if score > best[0]: best = (score, w)
            if score > .72: break
        sf.write(end + ".tmp", best[1], RATE, format="WAV"); os.replace(end + ".tmp", end); print(l["who"], round(best[0], 2), l["hi"], flush=True)


def pack(work, lines, out):
    lines = json.load(open(lines)); os.makedirs(out, exist_ok=True)
    def one(l):
        if os.path.exists(f"{out}/{l['id']}.mp3"): return
        p = CAST[l["who"]][1]; trim = "silenceremove=1:0:-45dB"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{work}/out/{l['id']}.wav", "-af", f"{trim},areverse,{trim},areverse,asetrate={int(RATE * p)},aresample={RATE},atempo={1 / p:.4f},loudnorm=I=-16:TP=-1.5:LRA=14", "-ac", "1", "-ar", str(RATE), "-b:a", "40k", "-map_metadata", "-1", f"{out}/{l['id']}.mp3"], check=True)
    with ThreadPoolExecutor(3) as pool: list(pool.map(one, lines))
    keep = {l["id"] for l in lines}
    for f in os.listdir(out):
        if f.endswith(".mp3") and f[:-4] not in keep: os.remove(f"{out}/{f}")
    json.dump(sorted(keep), open(f"{out}/list.json", "w"), separators=(",", ":")); print(len(lines), "voices")


if __name__ == "__main__": {"cast": cast, "say": say, "pack": pack}[sys.argv[1]](*sys.argv[2:])
