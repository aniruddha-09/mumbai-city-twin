/** A clip becomes one picture with its first seconds in small squares, six by six, so that it can be kept and sent like any photo. It has no sound. */
export const SIDES = 6, FRAMES = SIDES * SIDES, RATE = 8; const CELL = 280, /** What fits into the parts that are sent. */ MOST = 400_000, WAIT = 6000;
export const isClip = (f: File) => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name);
const heard = (v: HTMLVideoElement, name: string, go?: () => void) => new Promise<void>((ok, no) => { const t = setTimeout(() => end(new Error("too slow")), WAIT), end = (e?: unknown) => { clearTimeout(t); v.removeEventListener(name, yes); v.removeEventListener("error", bad); if (e) no(e); else ok(); }, yes = () => end(), bad = () => end(new Error("cannot be played")); v.addEventListener(name, yes); v.addEventListener("error", bad); go?.(); });

export async function frames(f: File): Promise<File> {
  const v = document.createElement("video"), url = URL.createObjectURL(f); v.muted = v.playsInline = true; v.preload = "auto";
  try {
    await heard(v, "loadeddata", () => { v.src = url; v.load(); }); try { await v.play(); v.pause(); } catch { /* some phones only show pictures after this, others do not allow it */ }
    const long = Math.min(FRAMES / RATE, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : FRAMES / RATE), k = CELL / Math.max(v.videoWidth, v.videoHeight), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k); if (!w || !h) throw new Error("no picture");
    const c = document.createElement("canvas"); c.width = w * SIDES; c.height = h * SIDES; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high";
    for (let i = 0; i < FRAMES; i++) { const t = Math.max(0.001, (i / FRAMES) * long); if (Math.abs(v.currentTime - t) > 0.0005) await heard(v, "seeked", () => { v.currentTime = t; }); g.drawImage(v, (i % SIDES) * w, Math.floor(i / SIDES) * h, w, h); }
    for (const q of [0.78, 0.65, 0.5, 0.35]) { const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", q)); if (b && b.size <= MOST) return new File([b], "", { type: "image/jpeg" }); } throw new Error("too big");
  } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); }
}
