/** Songs of the last years, from the official uploads on YouTube. The game holds no copy: the player of YouTube plays them. */
export type Song = { id: string; name: string; from: string };
export const REAL_SONGS: Song[] = [
  { id: "ge4M2dVBgTw", name: "Saiyaara", from: "Saiyaara, 2025" }, { id: "N6_EvGT0ZfM", name: "Tauba Tauba", from: "Bad Newz, 2024" }, { id: "hxMNYkLN7tI", name: "Aaj Ki Raat", from: "Stree 2, 2024" }, { id: "k3g_WjLCsXM", name: "Sajni", from: "Laapataa Ladies, 2024" }, { id: "VAdGW7QDJiU", name: "Chaleya", from: "Jawan, 2023" }, { id: "RLzC55ai0eo", name: "Heeriye", from: "Jasleen Royal and Arijit Singh, 2023" }, { id: "sUf2PtEZris", name: "Shaky", from: "Sanju Rathod, 2025" },
];
/** The id in a link to YouTube, or nothing. */
export const songId = (link: string) => /(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})/.exec(link)?.[1] ?? (/^[\w-]{11}$/.test(link.trim()) ? link.trim() : null);
