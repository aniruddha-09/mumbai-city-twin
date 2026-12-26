import { useEffect, useRef, useState, type ReactNode } from "react";

const buzz = () => { try { navigator.vibrate?.(8); } catch { /* not on this phone */ } };
/** Two buttons under one thumb, which may slide from one to the other. */
function Pad({ name, className, split, onSet, children }: { name: string; className: string; /** Where the second button starts, from 0 to 1. */ split: number; onSet: (v: number) => void; children: (v: number) => ReactNode }) {
  const [now, setNow] = useState(0), finger = useRef(-1);
  const set = (v: number) => { if (v === now) return; setNow(v); if (v) buzz(); onSet(v); }, at = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return (e.clientX - r.left) / r.width < split ? -1 : 1; }, end = (e: React.PointerEvent) => { if (e.pointerId === finger.current) { finger.current = -1; set(0); } };
  return <div className={className} role="group" aria-label={name} onPointerDown={(e) => { e.preventDefault(); if (finger.current >= 0) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); set(at(e)); }} onPointerMove={(e) => { if (e.pointerId === finger.current) set(at(e)); }} onPointerUp={end} onPointerCancel={end} onContextMenu={(e) => e.preventDefault()}>{children(now)}</div>;
}
/** Arrows on the left and pedals on the right, for driving with two thumbs. */
export function Pedals({ onMove }: { onMove: (x: number, y: number) => void }) {
  const way = useRef([0, 0]), tell = useRef(onMove); useEffect(() => { tell.current = onMove; }, [onMove]); useEffect(() => () => tell.current(0, 0), []);
  const set = (i: 0 | 1, v: number) => { way.current[i] = v; tell.current(way.current[0], way.current[1]); };
  return <>
    <Pad name="Steer" className="steer" split={0.5} onSet={(v) => set(0, v)}>{(v) => <><i className={v < 0 ? "on" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.500 4 6 12l10.500 8Z" /></svg></i><i className={v > 0 ? "on" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 4 18 12 7.500 20Z" /></svg></i></>}</Pad>
    <Pad name="Pedals" className="pedals" split={0.45} onSet={(v) => set(1, v)}>{(v) => <><i className={v < 0 ? "brake on" : "brake"}>Brake</i><i className={v > 0 ? "gas on" : "gas"}>Gas</i></>}</Pad>
  </>;
}
