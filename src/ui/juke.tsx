import { useEffect, useRef, useState } from "react";
import { Cross } from "./person-card";

/** A song on YouTube, or a file of the player. */
export type Track = { name: string; from: string; id?: string; url?: string };
type Player = { destroy(): void };
type Api = { Player: new (at: HTMLElement, o: { host: string; width: string; height: string; videoId: string; playerVars: Record<string, number>; events: Record<string, (e: { data: number; target: { playVideo(): void } }) => void> }) => Player };
let api: Promise<Api> | null = null;
/** The player of YouTube is fetched only when somebody asks for a song. */
function youtube(): Promise<Api> {
  return (api ??= new Promise<Api>((ok, no) => {
    const w = window as unknown as { YT?: Api; onYouTubeIframeAPIReady?: () => void }; if (w.YT?.Player) { ok(w.YT); return; } const late = setTimeout(() => { api = null; no(new Error("late")); }, 12000);
    w.onYouTubeIframeAPIReady = () => { clearTimeout(late); ok(w.YT!); }; const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { clearTimeout(late); api = null; no(new Error("blocked")); }; document.head.append(s);
  }));
}

/** The real songs. It stays on the screen, because YouTube wants to be seen. */
export function Jukebox({ track, onNext, onStop }: { track: Track; /** The song is over, or it does not play here. */ onNext: (broken: boolean) => void; onStop: () => void }) {
  const at = useRef<HTMLDivElement>(null), next = useRef(onNext), [note, setNote] = useState(""); useEffect(() => { next.current = onNext; }, [onNext]);
  useEffect(() => {
    if (!track.id || !at.current) return; let gone = false, player: Player | null = null; const box = at.current, slot = document.createElement("div"); box.append(slot);
    youtube().then((yt) => { if (gone) return; player = new yt.Player(slot, { host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: track.id!, playerVars: { autoplay: 1, playsinline: 1, rel: 0 }, events: { onReady: (e) => e.target.playVideo(), onStateChange: (e) => { if (e.data === 0) next.current(false); }, onError: () => next.current(true) } }); }).catch(() => { if (!gone) setNote("YouTube cannot be reached. Add a song from your own files instead."); });
    return () => { gone = true; try { player?.destroy(); } catch { /* it never started */ } box.replaceChildren(); };
  }, [track]);
  return <section className={`juke ${track.id ? "tube" : ""}`} aria-label="Song"><header><b>{track.name}</b><button type="button" onClick={() => onNext(false)}>Next</button><button type="button" className="x" aria-label="Stop the song" onClick={onStop}><Cross /></button></header>{track.id ? <div className="screen" ref={at} /> : <audio key={track.url} src={track.url} autoPlay controls onEnded={() => onNext(false)} onError={() => onNext(true)} />}{note && <p>{note}</p>}</section>;
}
