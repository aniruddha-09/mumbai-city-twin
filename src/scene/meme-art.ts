import type { Face } from "../data/memes";

type G = CanvasRenderingContext2D;
const INK = "#17100e";
const shape = (g: G, fill: string, draw: () => void, line = 7) => { g.beginPath(); draw(); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
const round = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
const poly = (g: G, ...p: number[]) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const eye = (g: G, x: number, y: number, r: number, look = 0) => { shape(g, "#fff", () => round(g, x, y, r), 5); shape(g, INK, () => round(g, x + r * 0.35 * look, y + r * 0.1, r * 0.45), 0); };
const stroke = (g: G, w: number, colour: string, draw: () => void) => { g.beginPath(); draw(); g.lineWidth = w; g.strokeStyle = colour; g.stroke(); };
/** Dark glasses, for whoever needs them. */
const shades = (g: G, y: number, w: number) => { shape(g, "#15181c", () => { poly(g, -w, y - 14, w, y - 14, w - 8, y + 20, w * 0.18, y + 22, 0, y - 2, -w * 0.18, y + 22, -w + 8, y + 20); }, 6); stroke(g, 5, "#7fd4ff", () => { g.moveTo(-w + 18, y - 4); g.lineTo(-w + 34, y + 12); g.moveTo(w * 0.3, y - 4); g.lineTo(w * 0.3 + 16, y + 12); }); };

/** Everyone is drawn around 0, 0 and is about 220 high. */
const FACES: Record<Face, (g: G) => void> = {
  cat: (g) => {
    shape(g, "#f29b38", () => { g.moveTo(-80, 130); g.quadraticCurveTo(-70, 60, 0, 60); g.quadraticCurveTo(70, 60, 80, 130); g.closePath(); }); for (const s of [-1, 1]) { shape(g, "#f29b38", () => poly(g, s * 84, -30, s * 78, -116, s * 22, -76)); shape(g, "#ffd1c2", () => poly(g, s * 72, -50, s * 70, -92, s * 42, -72), 0); }
    shape(g, "#f29b38", () => round(g, 0, -4, 88, 76)); shape(g, "#fff3dc", () => round(g, 0, 34, 44, 30), 0); for (const x of [-22, 0, 22]) stroke(g, 8, "#c96f1a", () => { g.moveTo(x, -76); g.lineTo(x * 0.8, -50); }); shades(g, -16, 70);
    shape(g, "#e8677a", () => poly(g, -9, 18, 9, 18, 0, 29), 4); stroke(g, 5, INK, () => { g.moveTo(-26, 38); g.quadraticCurveTo(-12, 52, 0, 34); g.quadraticCurveTo(18, 56, 34, 28); for (const s of [-1, 1]) { g.moveTo(s * 50, 26); g.lineTo(s * 104, 16); g.moveTo(s * 50, 36); g.lineTo(s * 102, 42); } }); stroke(g, 8, "#f2c14e", () => { g.moveTo(-50, 74); g.quadraticCurveTo(0, 118, 50, 74); }); shape(g, "#f2c14e", () => round(g, 0, 104, 14), 4);
  },
  pigeon: (g) => {
    shape(g, "#7d8a99", () => { g.moveTo(-104, 130); g.quadraticCurveTo(-110, 34, -36, 10); g.lineTo(40, 10); g.quadraticCurveTo(104, 40, 96, 130); g.closePath(); }); shape(g, "#5a6675", () => { g.moveTo(-100, 124); g.quadraticCurveTo(-96, 56, -52, 44); g.quadraticCurveTo(-22, 84, -46, 130); g.closePath(); }, 5);
    shape(g, "#3a9d8a", () => { g.moveTo(-46, 40); g.lineTo(-36, -30); g.lineTo(36, -30); g.lineTo(48, 40); g.quadraticCurveTo(0, 66, -46, 40); }); stroke(g, 7, "#8e5bb0", () => { g.moveTo(-38, 26); g.quadraticCurveTo(0, 48, 40, 26); }); shape(g, "#8896a6", () => round(g, 0, -50, 56, 52)); eye(g, -20, -58, 22, 0.8); eye(g, 26, -58, 22, -0.8); for (const x of [-20, 26]) stroke(g, 5, "#e8541e", () => round(g, x, -58, 22));
    shape(g, "#3b3f46", () => poly(g, -8, -36, 20, -36, 6, -6), 5); shape(g, "#fff", () => round(g, 5, -36, 13, 7), 4);
  },
  buffalo: (g) => {
    shape(g, "#33363d", () => { g.moveTo(-110, 130); g.quadraticCurveTo(-96, 34, 0, 34); g.quadraticCurveTo(96, 34, 110, 130); g.closePath(); }); for (const s of [-1, 1]) { shape(g, "#8d8478", () => { g.moveTo(s * 44, -58); g.quadraticCurveTo(s * 128, -62, s * 122, -122); g.quadraticCurveTo(s * 98, -84, s * 30, -90); g.closePath(); }); shape(g, "#3f434b", () => round(g, s * 84, -34, 32, 15, s * 0.4)); }
    shape(g, "#3f434b", () => { g.moveTo(-58, -66); g.quadraticCurveTo(0, -100, 58, -66); g.lineTo(48, 40); g.quadraticCurveTo(0, 74, -48, 40); g.closePath(); }); eye(g, -28, -34, 17, 0); eye(g, 28, -34, 17, 0); stroke(g, 9, "#33363d", () => { g.moveTo(-48, -48); g.lineTo(-8, -44); g.moveTo(48, -48); g.lineTo(8, -44); });
    shape(g, "#77706c", () => round(g, 0, 34, 56, 34)); for (const s of [-1, 1]) shape(g, INK, () => round(g, s * 20, 28, 8, 10), 0); stroke(g, 6, INK, () => { g.moveTo(-26, 50); g.lineTo(26, 50); }); stroke(g, 7, "#5fae4a", () => { g.moveTo(20, 50); g.quadraticCurveTo(58, 44, 72, 66); });
  },
  dog: (g) => {
    shape(g, "#d9a05a", () => { g.moveTo(-76, 130); g.quadraticCurveTo(-60, 56, 0, 56); g.quadraticCurveTo(60, 56, 76, 130); g.closePath(); }); shape(g, "#e0a558", () => round(g, 0, -20, 78, 74)); shape(g, "#fff1d8", () => { g.moveTo(0, -90); g.quadraticCurveTo(22, -30, 48, 10); g.quadraticCurveTo(0, 74, -48, 10); g.quadraticCurveTo(-22, -30, 0, -90); }, 0);
    for (const s of [-1, 1]) shape(g, "#8a5a2c", () => { g.moveTo(s * 44, -84); g.quadraticCurveTo(s * 116, -92, s * 100, 6); g.quadraticCurveTo(s * 70, 0, s * 60, -44); g.closePath(); }); eye(g, -30, -32, 18, 0.4); eye(g, 30, -32, 18, -0.4); shape(g, INK, () => round(g, 0, -2, 17, 12), 0); shape(g, "#f0647a", () => { g.moveTo(-16, 22); g.lineTo(16, 22); g.quadraticCurveTo(20, 66, 0, 66); g.quadraticCurveTo(-20, 66, -16, 22); }, 5); stroke(g, 6, INK, () => { g.moveTo(-36, 12); g.quadraticCurveTo(-18, 32, 0, 14); g.quadraticCurveTo(18, 32, 36, 12); }); stroke(g, 12, "#c4181f", () => { g.moveTo(-54, 70); g.quadraticCurveTo(0, 98, 54, 70); }); shape(g, "#ffc917", () => round(g, 0, 92, 13), 4);
  },
  crow: (g) => {
    shape(g, "#22242b", () => { g.moveTo(-90, 130); g.quadraticCurveTo(-96, 30, -20, 20); g.quadraticCurveTo(80, 20, 92, 130); g.closePath(); }); shape(g, "#6b6f79", () => round(g, -8, 22, 52, 34)); shape(g, "#22242b", () => round(g, -10, -42, 58, 54)); for (const x of [-30, -12, 6]) stroke(g, 8, "#22242b", () => { g.moveTo(x, -88); g.lineTo(x - 10, -116); });
    shape(g, "#4a4d55", () => { g.moveTo(30, -62); g.quadraticCurveTo(116, -56, 118, -28); g.lineTo(34, -34); g.closePath(); }); shape(g, "#3a3d44", () => poly(g, 34, -32, 100, -22, 30, -12)); eye(g, -2, -54, 20, 0.9); stroke(g, 8, INK, () => { g.moveTo(-28, -80); g.lineTo(22, -68); });
  },
  vada: (g) => {
    for (const s of [-1, 1]) stroke(g, 10, INK, () => { g.moveTo(s * 86, 20); g.quadraticCurveTo(s * 126, 10, s * 118, -34); }); shape(g, "#e9b25c", () => { g.moveTo(-96, 40); g.lineTo(96, 40); g.quadraticCurveTo(100, 104, 56, 104); g.lineTo(-56, 104); g.quadraticCurveTo(-100, 104, -96, 40); }); shape(g, "#5fae4a", () => { g.moveTo(-104, 40); for (let i = 0; i <= 8; i++) g.quadraticCurveTo(-91 + i * 26, i % 2 ? 26 : 62, -78 + i * 22, 40); g.lineTo(100, 18); g.lineTo(-104, 18); g.closePath(); }, 5); shape(g, "#d98a2b", () => round(g, 0, 2, 92, 40)); shape(g, "#c4181f", () => { g.moveTo(-96, -8); g.lineTo(96, -8); g.lineTo(80, 14); g.lineTo(52, 2); g.lineTo(20, 18); g.lineTo(-14, 2); g.lineTo(-50, 16); g.closePath(); }, 4);
    shape(g, "#f2c06a", () => { g.moveTo(-102, -10); g.quadraticCurveTo(-96, -112, 0, -112); g.quadraticCurveTo(96, -112, 102, -10); g.closePath(); }); eye(g, -32, -54, 21, 0.3); eye(g, 32, -54, 21, -0.3); stroke(g, 7, INK, () => { g.moveTo(-24, -26); g.quadraticCurveTo(0, -8, 24, -26); }); shape(g, "#3f8a3f", () => { g.moveTo(92, -40); g.quadraticCurveTo(132, -64, 116, -98); g.quadraticCurveTo(96, -80, 92, -40); }, 5);
  },
  chai: (g) => {
    for (const x of [-34, 0, 34]) stroke(g, 9, "#ffffffcc", () => { g.moveTo(x, -80); g.bezierCurveTo(x + 22, -96, x - 22, -112, x, -128); }); shape(g, "#dff1f5", () => poly(g, -72, -66, 72, -66, 52, 112, -52, 112)); shape(g, "#c47a35", () => poly(g, -66, -44, 66, -44, 49, 104, -49, 104), 0); shape(g, "#e0a766", () => round(g, 0, -44, 66, 11), 0); for (const x of [-44, -20, 20, 44]) stroke(g, 4, "#ffffff66", () => { g.moveTo(x, -60); g.lineTo(x * 0.74, 104); }); eye(g, -26, -4, 18, 0.2); eye(g, 26, -4, 18, -0.2); shape(g, "#7a1f1f", () => { g.moveTo(-26, 34); g.lineTo(26, 34); g.quadraticCurveTo(0, 74, -26, 34); }, 5); for (const s of [-1, 1]) stroke(g, 10, INK, () => { g.moveTo(s * 62, 24); g.quadraticCurveTo(s * 108, 30, s * 104, -14); });
  },
  auto: (g) => {
    shape(g, "#ffc20e", () => { g.moveTo(-92, -22); g.quadraticCurveTo(-88, -112, -40, -112); g.lineTo(40, -112); g.quadraticCurveTo(88, -112, 92, -22); g.closePath(); }); shape(g, "#bfe3ee", () => poly(g, -66, -82, 66, -82, 74, -26, -74, -26)); eye(g, -30, -54, 22, 0.2); eye(g, 30, -54, 22, -0.2); shape(g, "#1f2422", () => { g.moveTo(-92, -22); g.lineTo(92, -22); g.lineTo(74, 88); g.lineTo(-74, 88); g.closePath(); }); shape(g, "#fff8df", () => round(g, 0, 8, 24)); for (const s of [-1, 1]) { shape(g, "#ff9d2e", () => round(g, s * 58, 6, 11), 4); stroke(g, 9, "#3b3f44", () => { g.moveTo(s * 92, -44); g.lineTo(s * 116, -58); }); } stroke(g, 8, "#ffc20e", () => { g.moveTo(-42, 44); g.quadraticCurveTo(0, 72, 42, 44); }); shape(g, "#26282d", () => { g.rect(-17, 70, 34, 54); }); shape(g, "#fff", () => { g.rect(-40, 74, 80, 20); }, 4); g.fillStyle = INK; g.font = "800 17px Mukta, sans-serif"; g.textAlign = "center"; g.fillText("MH 47", 0, 91);
  },
  guard: (g) => {
    shape(g, "#27416b", () => { g.moveTo(-100, 130); g.quadraticCurveTo(-94, 50, -30, 44); g.lineTo(30, 44); g.quadraticCurveTo(94, 50, 100, 130); g.closePath(); }); shape(g, "#1b2433", () => poly(g, -9, 50, 9, 50, 6, 122, 0, 130, -6, 122), 4); shape(g, "#ffc917", () => poly(g, 34, 74, 66, 74, 64, 98, 50, 108, 36, 98), 5); shape(g, "#b9794f", () => poly(g, -20, 20, 20, 20, 22, 52, 0, 66, -22, 52)); shape(g, "#b9794f", () => round(g, 0, -20, 54, 60));
    shape(g, "#1b2433", () => { g.moveTo(-62, -46); g.quadraticCurveTo(-70, -112, 0, -112); g.quadraticCurveTo(70, -112, 62, -46); g.closePath(); }); shape(g, "#0f141d", () => { g.moveTo(-62, -48); g.quadraticCurveTo(0, -66, 62, -48); g.quadraticCurveTo(0, -22, -62, -48); }, 5); shape(g, "#ffc917", () => round(g, 0, -82, 14), 4); eye(g, -22, -16, 14, 0); eye(g, 22, -16, 14, 0); shape(g, "#17100e", () => { g.moveTo(-40, 14); g.quadraticCurveTo(-18, 0, 0, 10); g.quadraticCurveTo(18, 0, 40, 14); g.quadraticCurveTo(16, 26, 0, 18); g.quadraticCurveTo(-16, 26, -40, 14); }, 0); stroke(g, 6, INK, () => { g.moveTo(-14, 32); g.lineTo(14, 32); });
  },
  croissant: (g) => {
    shape(g, "#e09a45", () => { g.moveTo(-124, 60); g.quadraticCurveTo(-112, -72, 0, -84); g.quadraticCurveTo(112, -72, 124, 60); g.quadraticCurveTo(104, 84, 78, 56); g.quadraticCurveTo(56, 14, 0, 14); g.quadraticCurveTo(-56, 14, -78, 56); g.quadraticCurveTo(-104, 84, -124, 60); }); for (const s of [-1, 1]) stroke(g, 8, "#a8642a", () => { g.moveTo(s * 34, -78); g.quadraticCurveTo(s * 22, -34, s * 40, 16); g.moveTo(s * 78, -56); g.quadraticCurveTo(s * 58, -16, s * 72, 44); }); eye(g, -20, -36, 19, 0.3); eye(g, 20, -36, 19, -0.3); stroke(g, 7, INK, () => { g.moveTo(-14, -6); g.quadraticCurveTo(0, 6, 14, -6); }); shape(g, "#c4181f", () => { g.moveTo(-40, -80); g.quadraticCurveTo(-30, -124, 26, -118); g.quadraticCurveTo(66, -112, 44, -78); g.quadraticCurveTo(0, -96, -40, -80); });
  },
  tomato: (g) => {
    shape(g, "#d8322a", () => { g.moveTo(0, -62); g.bezierCurveTo(130, -100, 130, 110, 0, 110); g.bezierCurveTo(-130, 110, -130, -100, 0, -62); }); stroke(g, 10, "#ff8a73", () => { g.moveTo(-70, -10); g.quadraticCurveTo(-72, -36, -50, -48); }); shape(g, "#3f8a3f", () => { g.moveTo(0, -84); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 16 : 52; g.lineTo(Math.cos(a) * r, -62 + Math.sin(a) * r * 0.55); } g.closePath(); }); stroke(g, 11, "#2f6b30", () => { g.moveTo(0, -66); g.quadraticCurveTo(4, -96, 22, -110); }); eye(g, -30, 6, 21, 0.3); eye(g, 30, 6, 21, -0.3); shape(g, "#7a1414", () => { g.moveTo(-32, 44); g.lineTo(32, 44); g.quadraticCurveTo(0, 92, -32, 44); }, 5); shape(g, "#f0647a", () => round(g, 0, 66, 14, 8), 0);
  },
};
const BACK: Record<Face, [string, string]> = { cat: ["#1f8a8a", "#2aa3a3"], pigeon: ["#c9462f", "#dd5b41"], buffalo: ["#3f9d5a", "#51b36c"], dog: ["#2f6fd0", "#4585e4"], crow: ["#e0a21f", "#efb537"], vada: ["#7a3fa0", "#9152b9"], chai: ["#a3312f", "#bd4340"], auto: ["#3a4a8a", "#4c5ea6"], guard: ["#c4181f", "#d9383c"], croissant: ["#2b87c8", "#439ddc"], tomato: ["#f2b134", "#f7c45c"] };

/** A meme with somebody in front of rays, and big words above and below. */
export function drawMeme(c: HTMLCanvasElement, m: { face: Face; top: string; bottom: string }) {
  const g = c.getContext("2d")!, w = c.width, h = c.height, [a, b] = BACK[m.face]; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.lineJoin = g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const x = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(x) * w, h / 2 + Math.sin(x) * w); g.lineTo(w / 2 + Math.cos(x + 0.26) * w, h / 2 + Math.sin(x + 0.26) * w); g.fill(); }
  const k = (h * 0.6) / 250; g.save(); g.translate(w / 2, h * 0.5); g.scale(k, k); FACES[m.face](g); g.restore();
  g.textAlign = "center"; g.textBaseline = "middle"; for (const [text, y] of [[m.top, h * 0.115], [m.bottom, h * 0.89]] as const) { let s = Math.round(h * 0.19); do { g.font = `800 ${s}px Mukta, "Noto Sans Devanagari", sans-serif`; s -= 2; } while (g.measureText(text).width > w * 0.94 && s > 16); g.lineWidth = s * 0.24; g.strokeStyle = INK; g.strokeText(text, w / 2, y); g.fillStyle = "#fff"; g.fillText(text, w / 2, y); }
  return c;
}
/** Pictures the player added. They hang over the roads between the others. */
export const ownPictures: { list: HTMLImageElement[] } = { list: [] };
export function drawPicture(c: HTMLCanvasElement, i: HTMLImageElement) { const g = c.getContext("2d")!, k = Math.min(c.width / i.naturalWidth, c.height / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; g.fillStyle = INK; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, (c.width - w) / 2, (c.height - h) / 2, w, h); return c; }
