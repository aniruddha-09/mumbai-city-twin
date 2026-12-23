import { useEffect, useRef, useState } from "react";
import { clock, normalStuck, OPEN, SLOT, slotOf } from "./normal";

const SHOWN = 118; // slots from 5 am to about half past midnight
const HOURS = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24];

/** The day as a chart of stuck people. Dragging along it moves the city to that time. */
export function Timeline({ time, today, onJump, busy }: { time: number; today: (number | null)[]; onJump: (time: number) => void; busy: boolean }) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(600), [drag, setDrag] = useState<number | null>(null);
  useEffect(() => { const el = box.current!, o = new ResizeObserver(() => setWidth(el.clientWidth)); o.observe(el); return () => o.disconnect(); }, []);
  const H = 54, top = Math.max(900, ...today.map((v) => v ?? 0)) * 1.08, x = (slot: number) => (slot / SHOWN) * width, y = (v: number) => H - (v / top) * (H - 4);
  const area = `M0 ${H}${normalStuck.slice(0, SHOWN + 1).map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("")}L${width} ${H}Z`;
  let line = ""; today.forEach((v, i) => { if (v !== null && i <= SHOWN) line += `${line && today[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; });
  const slot = drag ?? Math.min(SHOWN, slotOf(time) + ((time - OPEN) % SLOT) / SLOT), at = OPEN + slot * SLOT;
  const read = (clientX: number) => { const r = box.current!.getBoundingClientRect(); return Math.max(0, Math.min(SHOWN, ((clientX - r.left) / r.width) * SHOWN)); };
  const move = (by: number) => onJump(Math.max(OPEN + SLOT, Math.min(OPEN + SHOWN * SLOT, time + by)));
  return (
    <div ref={box} className="line" role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={SHOWN} aria-valuenow={Math.round(slot)} aria-valuetext={clock(at)} aria-disabled={busy}
      onPointerDown={(e) => { if (busy) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(read(e.clientX)); }}
      onPointerMove={(e) => { if (drag !== null) setDrag(read(e.clientX)); }}
      onPointerUp={() => { if (drag !== null) { onJump(OPEN + Math.max(1, Math.round(drag)) * SLOT); setDrag(null); } }}
      onPointerCancel={() => setDrag(null)}
      onKeyDown={(e) => { if (busy) return; if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); move(1800); } if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); move(-1800); } }}>
      <svg width={width} height={H} aria-hidden="true">
        <path d={area} className="usual" />
        {line && <path d={line} className="today" />}
        <line x1={x(slot)} x2={x(slot)} y1={0} y2={H} className="now" /><circle cx={x(slot)} cy={7} r={7} className="knob" />
      </svg>
      <div className="hours" aria-hidden="true">{HOURS.map((h) => <span key={h} style={{ left: `${(((h - 5) * 6) / SHOWN) * 100}%` }}>{h === 12 ? "Noon" : h === 24 ? "Midnight" : `${h % 12} ${h < 12 ? "am" : "pm"}`}</span>)}</div>
      {drag !== null && <output style={{ left: x(slot) }}>{clock(at)}</output>}
    </div>
  );
}
