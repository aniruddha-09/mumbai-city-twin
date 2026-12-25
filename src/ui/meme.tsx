import { useEffect, useRef } from "react";
import type { Meme } from "../data/memes";
import { drawMeme } from "../scene/meme-art";
import type { Item } from "./shelf";

/** A meme that pops up while playing, or stands above the result. */
export function MemeCard({ meme, still, own }: { meme: Pick<Meme, "face" | "top" | "bottom" | "line">; still?: boolean; /** Something the player added, instead of the drawing. */ own?: Item | null }) {
  const at = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (at.current) drawMeme(at.current, meme); }, [meme]);
  if (own) return <figure className="meme own">{own.type.startsWith("video") ? <video src={own.url} autoPlay playsInline loop /> : <img src={own.url} alt={own.name} />}</figure>;
  return <figure className={`meme ${still ? "still" : ""}`}><canvas ref={at} width={600} height={340} role="img" aria-label={`${meme.top} ${meme.bottom}`} /><figcaption>{meme.line.en}</figcaption></figure>;
}
