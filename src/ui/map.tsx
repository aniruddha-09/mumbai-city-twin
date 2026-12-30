import { useEffect, useRef, useState } from "react";
import type { Journey } from "../game/journey";
import { Roam, type Dest } from "../game/roam";
import { Story } from "../game/story";
import type { World } from "../scene/world";
import { Cross } from "./cross";

/** The little pictures on the map, in a square of 24. */
const ART = {
  heart: ["#e0245e", "M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 6.700 4.700 4.700 0 0 1 21 8.700C21 12 19 15.500 12 20.500Z"],
  home: ["#1f7a3d", "M12 3 2.500 11.500H5V20.500H10V15H14V20.500H19V11.500H21.500Z"],
  cafe: ["#8a4b2a", "M4 9H17V10.500H18.500A3 3 0 0 1 18.500 16.500H16.500A6 6 0 0 1 12 19.500H9A5 5 0 0 1 4 14.500ZM17 12.200V14.800H18.500A1.300 1.300 0 0 0 18.500 12.200ZM7 3H8.700V7H7ZM11.500 3H13.200V7H11.500Z"],
  eat: ["#d9480f", "M5 3H6.500V8H7.500V3H9V8H10V3H11.500V9.500A3 3 0 0 1 9.500 12.200V21H7V12.200A3 3 0 0 1 5 9.500ZM15 3C18 4 19 7.500 19 13H17.500V21H15Z"],
  gym: ["#17181a", "M2 10H4V7H7V10.700H17V7H20V10H22V14H20V17H17V13.300H7V17H4V14H2Z"],
  club: ["#7a3fa0", "M3 4H21L13.200 12.700V18.500H17V20.500H7V18.500H10.800V12.700Z"],
  beach: ["#0f7f9c", "M11 3.200V2H13V3.200C18 3.800 21.500 7.500 22 12L17 10.500 13 12V19.500H11V12L7 10.500 2 12C2.500 7.500 6 3.800 11 3.200ZM3 20H21V22H3Z"],
  park: ["#0aa3c2", "M12 2C16 7.500 18.500 11 18.500 14.500A6.500 6.500 0 0 1 5.500 14.500C5.500 11 8 7.500 12 2Z"],
  flower: ["#c2457a", "M12 2.500A3.500 3.500 0 0 1 15.500 6.500 3.500 3.500 0 0 1 17 12.500 3.500 3.500 0 0 1 12.900 15.300V21.500H11.100V15.300A3.500 3.500 0 0 1 7 12.500 3.500 3.500 0 0 1 8.500 6.500 3.500 3.500 0 0 1 12 2.500Z"],
  gift: ["#a3265a", "M3 8H8.200C6 5 9.500 2 12 6 14.500 2 18 5 15.800 8H21V12H13V9H11V12H3ZM4 13.500H11V21H4ZM13 13.500H20V21H13Z"],
  gang: ["#c4181f", "M8 4A3 3 0 1 1 8 10 3 3 0 0 1 8 4ZM16 4A3 3 0 1 1 16 10 3 3 0 0 1 16 4ZM2.500 19C2.500 14 5 11.500 8 11.500S12 13 12 15C12 13 13 11.500 16 11.500S21.500 14 21.500 19Z"],
  hall: ["#1b4f9c", "M4 3H20V6H22C22 10 20.500 12 17.500 12.300A6 6 0 0 1 13.200 15.500V18.500H17V21H7V18.500H10.800V15.500A6 6 0 0 1 6.500 12.300C3.500 12 2 10 2 6H4Z"],
  temple: ["#e07b00", "M11.200 2H12.800V4.500C16 7 17.500 9.500 17.500 12H20V21H14.500V16H9.500V21H4V12H6.500C6.500 9.500 8 7 11.200 4.500Z"],
  studio: ["#45474c", "M3 6H15V10L21 6.500V17.500L15 14V18H3Z"],
  house: ["#ff2e88", "M12 5C17 5 21 8.500 23 12 21 15.500 17 19 12 19S3 15.500 1 12C3 8.500 7 5 12 5ZM12 8A4 4 0 1 0 12 16 4 4 0 0 0 12 8ZM12 10.300A1.700 1.700 0 1 1 12 13.700 1.700 1.700 0 0 1 12 10.300Z"],
  college: ["#1f4fd0", "M12 4 1.500 9.500 12 15 19.500 11V17H21.500V9.500ZM5.500 13.200V17C8.500 20 15.500 20 18.500 17V13.200L12 16.600Z"],
  sight: ["#b58900", "M12 2.500 14.900 8.900 21.800 9.600 16.600 14.200 18.100 21 12 17.500 5.900 21 7.400 14.200 2.200 9.600 9.100 8.900Z"],
} as const;
type Icon = keyof typeof ART;
const NAMES: [Icon, string][] = [["heart", "Bot"], ["home", "Your villa"], ["gang", "Your gang"], ["cafe", "Cafe"], ["eat", "Food"], ["gym", "Gym"], ["club", "Club"], ["beach", "Beach"], ["park", "Waterpark"], ["flower", "Flowers"], ["gift", "Gifts"], ["hall", "Sports"], ["temple", "Temple"], ["studio", "Film studio"], ["house", "Bada Boss"], ["college", "College"], ["sight", "Famous place"]];
const SHAPES = new Map<Icon, Path2D>(), shape = (i: Icon) => { let p = SHAPES.get(i); if (!p) { p = new Path2D(ART[i][1]); SHAPES.set(i, p); } return p; };
type Mark = { id: string; name: string; x: number; z: number; icon: Icon };
const OWN: Record<string, Icon> = { villa: "home", college: "college", flowers: "flower", gifts: "gift", bot: "heart" };

/** Everything that has a picture on the map. */
export function marksOf(world: World, j: Journey): Mark[] {
  const { town } = world.mapData(), kind = new Map(town.lots.map((l) => [l.id, l.info.kind])), icon = (id: string): Icon => { const k = kind.get(id); return OWN[id] ?? (k === "colony" ? "gang" : k === "shop" ? "gift" : k && k in ART ? (k as Icon) : "sight"); };
  if (j instanceof Roam) { const wed = j.memory.vow.includes("married"); return j.places.map((p) => ({ id: p.id, name: p.name, x: p.x, z: p.z, icon: wed && p.id === "villa" ? "heart" : wed && p.id === "bot" ? "home" : icon(p.id) })); }
  const v = town.villa; return [...(v ? [{ id: "villa", name: "Ani's Villa", x: v.at(0, 0).x, z: v.at(0, 0).z, icon: "home" as Icon }] : []), ...town.lots.map((l) => ({ id: l.id, name: l.info.name, ...l.at(0, 0), icon: icon(l.id) }))];
}
/** A coloured tile with a white picture. A heart stands alone, bigger. */
function draw(g: CanvasRenderingContext2D, icon: Icon, x: number, y: number, size: number) {
  g.save(); g.translate(x, y); g.lineJoin = "round"; const p = shape(icon), s = size / 24;
  if (icon === "heart") { g.scale(s * 1.35, s * 1.35); g.translate(-12, -12); g.strokeStyle = "#fff"; g.lineWidth = 5.5; g.stroke(p); g.strokeStyle = "#17181a"; g.lineWidth = 1.8; g.stroke(p); g.fillStyle = ART.heart[0]; g.fill(p); }
  else { const h = size / 2; g.fillStyle = "#17181a"; g.fillRect(-h - 2.5, -h - 2.5, size + 5, size + 5); g.fillStyle = ART[icon][0]; g.fillRect(-h, -h, size, size); g.scale(s * 0.8, s * 0.8); g.translate(-12, -12); g.fillStyle = "#fff"; g.fill(p, "evenodd"); }
  g.restore();
}
const arrow = (g: CanvasRenderingContext2D, x: number, y: number, angle: number, big = 1) => { g.save(); g.translate(x, y); g.rotate(angle); g.scale(big, big); g.fillStyle = "#cf1f2b"; g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 10); g.lineTo(-6, 0); g.lineTo(-11, -10); g.closePath(); g.stroke(); g.fill(); g.restore(); };

type View = { x: number; z: number; /** Dots for 100 m. */ k: number };
/** Roads, tracks, stations and places. North is up. small is the one in the corner: what matters stays at its edge. */
export function drawCity(c: HTMLCanvasElement, world: World, j: Journey, v: View, marks: Mark[], small: boolean, picked = "") {
  const g = c.getContext("2d")!, { city, town } = world.mapData(), W = c.width, H = c.height, k = v.k, X = (x: number) => (x - v.x) * k + W / 2, Z = (z: number) => (z - v.z) * k + H / 2, n = city.roadNodes, u = small ? 1 : W / c.clientWidth || 1, thin = Math.min(1, k / 20);
  const seen = (x: number, z: number, m = 30) => x > -m && x < W + m && z > -m && z < H + m;
  g.fillStyle = "#8fbfd0"; g.fillRect(0, 0, W, H); // the sea
  const area = (rings: number[][], colour: string) => { g.fillStyle = colour; g.beginPath(); for (const r of rings) { for (let i = 0; i < r.length; i += 2) if (i) g.lineTo(X(r[i]), Z(r[i + 1])); else g.moveTo(X(r[i]), Z(r[i + 1])); g.closePath(); } g.fill("evenodd"); };
  for (const l of city.land) area(l, "#e9e2d0"); for (const p of city.green) area([p.ring], "#b9cf9a"); for (const p of city.lakes) area([p.ring], "#8fbfd0"); g.lineCap = "round"; g.lineJoin = "round";
  const roads = small ? town.roadsNear(v.x, v.z, W / k / 2 + 2) : city.roads.map((_, i) => i);
  for (const pass of [0, 1]) { g.strokeStyle = pass ? "#ffffff" : "#8f8b80"; for (const r of roads) { const [a, b, , lanes] = city.roads[r], x0 = X(n[a * 2]), z0 = Z(n[a * 2 + 1]), x1 = X(n[b * 2]), z1 = Z(n[b * 2 + 1]); if (Math.max(x0, x1) < 0 || Math.min(x0, x1) > W || Math.max(z0, z1) < 0 || Math.min(z0, z1) > H) continue; g.lineWidth = Math.max(0.6, (3 + lanes * 2.4) * thin * (small ? 1 : u * 0.8)) + (pass ? 0 : 3 * thin); g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.stroke(); } }
  const line = (p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(X(p[i]), Z(p[i + 1])); else g.moveTo(X(p[i]), Z(p[i + 1])); g.stroke(); };
  for (const l of city.lines) if (l.kind === "local") { g.strokeStyle = l.colour; g.lineWidth = small ? 5 : 3.5 * u; line(l.path); }
  if (j.mode !== "train") { g.strokeStyle = "#17181a"; g.lineWidth = small ? 9 : 7 * u; line(j.path); g.strokeStyle = "#ffc917"; g.lineWidth = small ? 5 : 4 * u; line(j.path); }
  const taken: [number, number, number, number][] = [], free = (x: number, y: number, w: number, h: number) => { if (taken.some((t) => Math.abs(t[0] - x) < t[2] + w && Math.abs(t[1] - y) < t[3] + h)) return false; taken.push([x, y, w, h]); return true; };
  const size = small ? 27 : Math.round((k / u > 7 ? 25 : 18) * u), font = small ? 20 : 13.5 * u, goal = j instanceof Roam ? j.aim : null, write = (text: string, x: number, y: number) => { const w = g.measureText(text).width / 2; if (!free(x, y - font * 0.35, w + 4, font * 0.55)) return false; g.lineWidth = 5 * (small ? 1 : u * 0.8); g.strokeStyle = "#fffdf6"; g.strokeText(text, x, y); g.fillStyle = "#17181a"; g.fillText(text, x, y); return true; };
  g.font = `700 ${font}px Mukta, sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  // Bot and the place to go to come first, then the rest, so that nothing covers them.
  const order = (m: Mark) => (m.id === picked || m.id === goal?.id ? 0 : m.icon === "heart" ? 1 : m.icon === "home" ? 2 : 3), show: [Mark, number, number][] = [], names: [string, number, number, number?][] = [];
  for (const m of [...marks].sort((a, b) => order(a) - order(b))) { let x = X(m.x), y = Z(m.z); const out = !seen(x, y, 0), pin = small && (m.icon === "heart" || m.id === goal?.id); if (out && !pin && !seen(x, y)) continue; if (pin) { const e = size * 0.75; x = Math.max(e, Math.min(W - e, x)); y = Math.max(e, Math.min(H - e, y)); } if (!free(x, y, size * 0.42, size * 0.42) && order(m) > 1 && (small || k / u < 14)) continue; show.push([m, x, y]); if (!small && k / u > 7) names.push([m.name, x, y + size * 0.62 + font, y - size * 0.72]); }
  const hubs = new Set<string>(); for (const s of town.stops) { if (hubs.has(s.hub) || !seen(X(s.x), Z(s.z))) continue; hubs.add(s.hub); g.fillStyle = "#fff"; g.strokeStyle = "#17181a"; g.lineWidth = small ? 4 : 2.5 * u; g.beginPath(); g.arc(X(s.x), Z(s.z), small ? 7 : 4.5 * u, 0, 7); g.stroke(); g.fill(); if (small || k / u > 3) names.push([s.hub, X(s.x), Z(s.z) - (small ? 13 : 9 * u)]); }
  for (const [t, x, y, up] of names) if (!write(t, x, y) && up && !write(t, x, up)) { const side = size * 0.7 + g.measureText(t).width / 2 + 3; if (!write(t, x + side, y - size * 0.55)) write(t, x - side, y - size * 0.55); }
  for (const [m, x, y] of show.reverse()) { if (m.id === goal?.id || m.id === picked) { g.fillStyle = "#ffc917"; g.strokeStyle = "#17181a"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, size * 0.92, 0, 7); g.fill(); g.stroke(); } draw(g, m.icon, x, y, size); }
  const dot = (x: number, z: number, colour: string) => { const r = small ? 10 : 7 * u, px = small ? Math.max(12, Math.min(W - 12, X(x))) : X(x), pz = small ? Math.max(12, Math.min(H - 12, Z(z))) : Z(z); g.fillStyle = colour; g.strokeStyle = "#fff"; g.lineWidth = r * 0.4; g.beginPath(); g.arc(px, pz, r, 0, 7); g.stroke(); g.fill(); };
  if (j instanceof Roam && j.together) for (const f of j.together.friends.values()) if (f.here) dot(f.x, f.z, f.colour);
  const jeep = j instanceof Story && j.matter?.phase !== "home" ? j.matter?.jeep : null; if (jeep) dot(jeep.x, jeep.z, "#1f4fd0");
  arrow(g, X(j.x), Z(j.z), j.heading, small ? 1 : 0.85 * u);
}

/** The whole map: drag it, come closer, and pick where to go. */
export function BigMap({ world, roam, onClose }: { world: World; roam: Roam; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<View>({ x: roam.x, z: roam.z, k: 22 }), fingers = useRef(new Map<number, [number, number]>()), moved = useRef(0), [picked, setPicked] = useState<Dest | null>(null), marks = useRef<Mark[]>([]), chosen = useRef("");
  const zoom = (by: number) => { const v = view.current; v.k = Math.max(1.2, Math.min(90, v.k * by)); };
  useEffect(() => {
    marks.current = marksOf(world, roam); let id = 0; const c = canvas.current!; const go = () => { const r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } drawCity(c, world, roam, { ...view.current, k: view.current.k * r }, marks.current, false, chosen.current); id = requestAnimationFrame(go); }; go();
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0015)); }; c.addEventListener("wheel", wheel, { passive: false });
    const key = (e: KeyboardEvent) => { if (e.code === "Escape" || e.code === "KeyM") { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } }; window.addEventListener("keydown", key, true); return () => { cancelAnimationFrame(id); c.removeEventListener("wheel", wheel); window.removeEventListener("keydown", key, true); };
  }, [world, roam, onClose]);
  const pick = (id: string) => { const p = roam.places.find((q) => q.id === id) ?? null; chosen.current = p?.id ?? ""; setPicked(p); return p; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); if (!fingers.current.size) moved.current = 0; fingers.current.set(e.pointerId, [e.clientX, e.clientY]); };
  const move = (e: React.PointerEvent) => {
    const f = fingers.current, old = f.get(e.pointerId); if (!old) return; const v = view.current, dx = e.clientX - old[0], dy = e.clientY - old[1], other = [...f].find(([id]) => id !== e.pointerId)?.[1]; moved.current += Math.hypot(dx, dy);
    if (other) { zoom(Math.hypot(e.clientX - other[0], e.clientY - other[1]) / Math.max(20, Math.hypot(old[0] - other[0], old[1] - other[1]))); moved.current += 20; } const part = other ? 0.5 : 1; v.x -= (dx * part) / v.k; v.z -= (dy * part) / v.k; f.set(e.pointerId, [e.clientX, e.clientY]);
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!fingers.current.delete(e.pointerId) || fingers.current.size || moved.current > 10) return; const r = e.currentTarget.getBoundingClientRect(), v = view.current, x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; let best = "", least = 30;
    for (const m of marks.current) { const d = Math.hypot((m.x - v.x) * v.k - x, (m.z - v.z) * v.k - y); if (d < least) { least = d; best = m.id; } } pick(best);
  };
  return (
    <div className="bigmap" role="dialog" aria-label="Map">
      <canvas ref={canvas} aria-label="Map of the city" role="img" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => fingers.current.delete(e.pointerId)} />
      <ul className="icons">{NAMES.map(([i, name]) => <li key={i}><button type="button" onClick={() => { const near = marks.current.filter((m) => m.icon === i).sort((a, b) => Math.hypot(a.x - roam.x, a.z - roam.z) - Math.hypot(b.x - roam.x, b.z - roam.z))[0]; if (near) { pick(near.id); Object.assign(view.current, { x: near.x, z: near.z, k: Math.max(view.current.k, 22) }); } }}><svg viewBox="0 0 24 24" aria-hidden="true" style={{ background: i === "heart" ? "none" : ART[i][0] }}><path d={ART[i][1]} fill={i === "heart" ? ART[i][0] : "#fff"} fillRule="evenodd" /></svg>{name}</button></li>)}</ul>
      <div className="closer"><button type="button" aria-label="Closer" onClick={() => zoom(1.6)}>+</button><button type="button" aria-label="Further away" onClick={() => zoom(0.625)}>−</button><button type="button" aria-label="Back to me" onClick={() => Object.assign(view.current, { x: roam.x, z: roam.z, k: 22 })}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 4 4 11l7 2 2 7Z" fill="#cf1f2b" /></svg></button></div>
      <button type="button" className="x" aria-label="Close the map" onClick={onClose}><Cross /></button>
      {picked && <div className="picked"><p><b>{picked.name}</b><small>{picked.note}</small></p><button type="button" className="follow" onClick={() => { roam.goTo(picked.id); onClose(); }}>Take me there</button></div>}
    </div>
  );
}
