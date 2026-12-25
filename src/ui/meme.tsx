import { useEffect, useRef } from "react";
import type { Meme } from "../data/memes";
import { drawMeme } from "../scene/meme-art";

/** A meme that pops up while playing, or stands above the result. */
export function MemeCard({ meme, still }: { meme: Pick<Meme, "face" | "top" | "bottom" | "line">; still?: boolean }) {
  const at = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (at.current) drawMeme(at.current, meme); }, [meme]);
  return <figure className={`meme ${still ? "still" : ""}`}><canvas ref={at} width={600} height={340} role="img" aria-label={`${meme.top} ${meme.bottom}`} /><figcaption>{meme.line.en}</figcaption></figure>;
}
