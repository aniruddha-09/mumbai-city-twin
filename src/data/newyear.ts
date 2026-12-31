export type Photo = { url: string; text: string; /** A clip, see ui/clip.ts. */ moves?: boolean };
/** Drawings for everybody who has no photos of their own. Real photos never belong here, because this folder is public. */
export const PHOTOS: { file: string; text: string }[] = [
  { file: "1.svg", text: "Cutting chai" }, { file: "2.svg", text: "By the sea" }, { file: "3.svg", text: "In the rain" }, { file: "4.svg", text: "Last local" }, { file: "5.svg", text: "Selfie time" },
  { file: "6.svg", text: "Cake first" }, { file: "7.svg", text: "Long ride" }, { file: "8.svg", text: "Movie night" }, { file: "9.svg", text: "Under the stars" }, { file: "10.svg", text: "Us" },
];
const DRAWN: Photo[] = PHOTOS.map((p) => ({ url: `${import.meta.env.BASE_URL}newyear/${p.file}`, text: p.text }));
let now = DRAWN;
/** What appears at midnight: the player's own photos and those a friend shows them, or else the drawings. */
export const photos = { get list() { return now; }, use(l: Photo[]) { now = l.length ? l : DRAWN; } };
/** The names in the sky and in the heart of photos. */
export const COUPLE = ["Ani", "Pari"];
