import { useEffect, useRef } from "react";
import { FRAMES, RATE, SIDES } from "./clip";

/** A photo, or a clip that plays again and again. */
export function Shot({ url, text, moves }: { url: string; text: string; moves?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!moves) return; let id = 0; const img = new Image(), c = ref.current!; img.onload = () => { const w = c.width = Math.floor(img.naturalWidth / SIDES), h = c.height = Math.floor(img.naturalHeight / SIDES), g = c.getContext("2d")!; let i = 0; const draw = () => { g.drawImage(img, (i % SIDES) * w, Math.floor(i / SIDES) * h, w, h, 0, 0, w, h); i = (i + 1) % FRAMES; }; draw(); id = window.setInterval(draw, 1000 / RATE); }; img.src = url;
    return () => { img.onload = null; clearInterval(id); };
  }, [url, moves]);
  return moves ? <canvas ref={ref} role="img" aria-label={text} /> : <img src={url} alt={text} draggable={false} />;
}
