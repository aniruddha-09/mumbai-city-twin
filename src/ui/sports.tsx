import { useEffect, useRef, useState } from "react";
import { BASE, COIN, EDGE, POCKET, STRIKER } from "../game/carrom";
import { DANCE, type Board, type Dance } from "../game/sports";

/** The carrom board from above. Pull back from the striker and let go. */
export function CarromBoard({ sport, touch }: { sport: Board; touch: boolean }) {
  const at = useRef<HTMLCanvasElement>(null), aim = useRef<{ x: number; y: number } | null>(null), game = sport.game, [place, setPlace] = useState(0.5), [mine, setMine] = useState(true), turn = useRef(false);
  useEffect(() => {
    const c = at.current!, g = c.getContext("2d")!, S = c.width, m = 34, B = S - m * 2, X = (v: number) => m + v * B; let id = 0;
    const ring = (x: number, y: number, r: number, fill: string, line = "#17181a", w = 2) => { g.beginPath(); g.arc(X(x), X(y), r * B, 0, 7); g.fillStyle = fill; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = line; g.stroke(); } };
    const draw = () => {
      id = requestAnimationFrame(draw); const ready = game.mine && !game.moving && game.won === null; if (ready !== turn.current) { turn.current = ready; setMine(ready); if (ready) setPlace(game.striker.x); }
      g.fillStyle = "#5a3218"; g.fillRect(0, 0, S, S); g.fillStyle = "#ecd09a"; g.fillRect(m, m, B, B); g.strokeStyle = "#3a1d0e"; g.lineWidth = 2; for (const y of [BASE - 0.02, BASE + 0.02, 1 - BASE - 0.02, 1 - BASE + 0.02]) { g.beginPath(); g.moveTo(X(EDGE[0]), X(y)); g.lineTo(X(EDGE[1]), X(y)); g.stroke(); g.beginPath(); g.moveTo(X(y), X(EDGE[0])); g.lineTo(X(y), X(EDGE[1])); g.stroke(); } for (const a of [EDGE[0], EDGE[1]]) for (const b of [BASE, 1 - BASE]) { ring(a, b, 0.02, "#c4483c", "#3a1d0e"); ring(b, a, 0.02, "#c4483c", "#3a1d0e"); } g.beginPath(); g.arc(X(0.5), X(0.5), 0.12 * B, 0, 7); g.stroke(); ring(0.5, 0.5, 0.026, "#c4483c", "#3a1d0e");
      for (const [a, b] of [[0.035, 0.035], [0.965, 0.035], [0.035, 0.965], [0.965, 0.965]]) ring(a, b, POCKET - 0.008, "#17100e", "#3a1d0e", 3);
      for (const d of game.discs) if (!d.in) { ring(d.x, d.y, COIN, d.kind === "white" ? "#fff3d8" : d.kind === "black" ? "#2a2420" : "#d8324a", "#17100e"); g.beginPath(); g.arc(X(d.x), X(d.y), COIN * B * 0.55, 0, 7); g.lineWidth = 1.5; g.strokeStyle = d.kind === "white" ? "#b9955a" : "#ffffff55"; g.stroke(); }
      const s = game.striker, a = aim.current; if (a && ready) { const dx = s.x - a.x, dy = s.y - a.y, l = Math.hypot(dx, dy), p = Math.min(1, l / 0.32); if (l > 0.02) { g.setLineDash([9, 8]); g.lineWidth = 4; g.strokeStyle = `hsl(${120 - p * 120} 75% 38%)`; g.beginPath(); g.moveTo(X(s.x), X(s.y)); g.lineTo(X(s.x + (dx / l) * (0.12 + p * 0.5)), X(s.y + (dy / l) * (0.12 + p * 0.5))); g.stroke(); g.setLineDash([]); } } if (!s.in) ring(s.x, s.y, STRIKER, "#2b87c8", "#0f2d45", 3);
    }; draw(); return () => cancelAnimationFrame(id);
  }, [game]);
  const point = (e: React.PointerEvent) => { const r = at.current!.getBoundingClientRect(), k = 34 / 640; return { x: ((e.clientX - r.left) / r.width - k) / (1 - 2 * k), y: ((e.clientY - r.top) / r.height - k) / (1 - 2 * k) }; };
  const move = (x: number) => { game.place(x); setPlace(game.striker.x); }, shoot = () => { const a = aim.current; aim.current = null; if (!a || !mine) return; const dx = game.striker.x - a.x, dy = game.striker.y - a.y, l = Math.hypot(dx, dy); if (l > 0.03) game.shoot(Math.atan2(dy, dx), l / 0.32); };
  return <div className="carrom"><canvas ref={at} width={640} height={640} role="img" aria-label="Carrom board" onPointerDown={(e) => { if (!mine) return; e.currentTarget.setPointerCapture(e.pointerId); aim.current = point(e); }} onPointerMove={(e) => { if (aim.current) aim.current = point(e); }} onPointerUp={shoot} onPointerCancel={() => { aim.current = null; }} />
    <p>{`White ${game.left("white")} left, black ${game.left("black")} left.`} {mine ? `${touch ? "Drag" : "Pull"} back from the striker and let go.` : ""}</p><label>Striker<input type="range" min={EDGE[0]} max={EDGE[1]} step={0.005} value={place} disabled={!mine} onChange={(e) => move(Number(e.target.value))} /></label></div>;
}

const LANES: [name: string, turn: number, colour: string][] = [["Left", -90, "#ff2e88"], ["Down", 180, "#3ad0ff"], ["Up", 0, "#ffc917"], ["Right", 90, "#5bff9a"]];
/** Arrows that come down. Hit them on the line. */
export function DancePad({ sport }: { sport: Dance }) {
  const at = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = at.current!, g = c.getContext("2d")!, W = c.width, H = c.height, line = H - 70, k = W / 4; let id = 0; const flash = [0, 0, 0, 0], seen = new Set<unknown>();
    const arrow = (x: number, y: number, turn: number, fill: string, size: number, edge = "#17181a") => { g.save(); g.translate(x, y); g.rotate((turn * Math.PI) / 180); g.beginPath(); g.moveTo(0, -size); g.lineTo(size, 0); g.lineTo(size * 0.42, 0); g.lineTo(size * 0.42, size * 0.9); g.lineTo(-size * 0.42, size * 0.9); g.lineTo(-size * 0.42, 0); g.lineTo(-size, 0); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 4; g.strokeStyle = edge; g.stroke(); g.restore(); };
    const draw = () => { id = requestAnimationFrame(draw); g.clearRect(0, 0, W, H); g.fillStyle = "rgb(15 10 24 / .62)"; g.fillRect(0, 0, W, H); LANES.forEach(([, turn, colour], i) => { flash[i] *= 0.88; arrow(k * (i + 0.5), line, turn, flash[i] > 0.05 ? colour : "#ffffff22", 26 + flash[i] * 10, colour); }); for (const n of sport.notes) { const left = n.at - sport.time; if (n.done && !seen.has(n)) { seen.add(n); if (n.done !== "miss") flash[n.lane] = 1; } if (n.done === "perfect" || n.done === "good" || left > DANCE.travel || left < -0.4) continue; const [, turn, colour] = LANES[n.lane]; g.globalAlpha = n.done ? 0.3 : 1; arrow(k * (n.lane + 0.5), line - (left / DANCE.travel) * (line + 30), turn, colour, 26); g.globalAlpha = 1; } }; draw(); return () => cancelAnimationFrame(id);
  }, [sport]);
  return <div className="dance"><canvas ref={at} width={340} height={440} role="img" aria-label="Arrows on the beat" /><div>{LANES.map(([name, turn, colour], i) => <button key={name} type="button" aria-label={name} style={{ background: colour }} onPointerDown={(e) => { e.preventDefault(); sport.press(`step:${i}`); }} onClick={(e) => { if (e.detail === 0) sport.press(`step:${i}`); }}><i style={{ transform: `rotate(${turn}deg)` }} /></button>)}</div></div>;
}
