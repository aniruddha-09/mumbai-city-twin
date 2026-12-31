/** Pictures, clips and songs that the player adds. They stay in this browser. Only the photos can be shown to a friend, see album.ts. */
export type Item = { key: number; kind: "meme" | "song" | "photo"; name: string; type: string; file: Blob; url: string; /** A clip as one picture of many squares. */ moves?: boolean };
const MOST = 60 * 1024 * 1024;
let items: Item[] = [], next = 1; const heard = new Set<() => void>(), tell = () => { for (const f of heard) f(); };
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("city-twin", 1); r.onupgradeneeded = () => r.result.createObjectStore("shelf", { keyPath: "key" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const db = await open(); try { return await new Promise<T>((ok, no) => { const r = f(db.transaction("shelf", mode).objectStore("shelf")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { db.close(); } };
let loading: Promise<void> | null = null;
export const shelf = {
  list: (kind: Item["kind"]) => items.filter((i) => i.kind === kind),
  subscribe(f: () => void) { heard.add(f); return () => { heard.delete(f); }; }, snapshot: () => items,
  load() { return (loading ??= store("readonly", (s) => s.getAll() as IDBRequest<Omit<Item, "url">[]>).then((l) => { items = l.map((i) => ({ ...i, url: URL.createObjectURL(i.file) })); next = Math.max(0, ...items.map((i) => i.key)) + 1; tell(); }).catch(() => { /* private window: it lasts until the page is closed */ })); },
  /** Returns what went wrong, or nothing. */
  async add(kind: Item["kind"], files: FileList | File[], moves = false) {
    let bad = ""; for (const f of files) { if (!(kind === "song" ? /^audio\// : /^(image|video)\//).test(f.type)) { bad = `${f.name} is not ${kind === "song" ? "a song" : "a picture or a clip"}.`; continue; } if (f.size > MOST) { bad = `${f.name} is over 60 MB.`; continue; } const i = { key: next++, kind, name: f.name.replace(/\.\w+$/, ""), type: f.type, file: f as Blob, ...(moves && { moves }) }; items = [...items, { ...i, url: URL.createObjectURL(f) }]; try { await store("readwrite", (s) => s.put(i)); } catch { bad = "This browser does not keep it. It is gone when you close the page."; } } tell(); return bad;
  },
  /** Other words under it. */
  async rename(key: number, name: string) { const i = items.find((x) => x.key === key); if (!i || i.name === name) return; items = items.map((x) => (x === i ? { ...x, name } : x)); tell(); const { url: _, ...kept } = i; void _; try { await store("readwrite", (s) => s.put({ ...kept, name })); } catch { /* it was never kept */ } },
  async remove(key: number) { const i = items.find((x) => x.key === key); if (!i) return; URL.revokeObjectURL(i.url); items = items.filter((x) => x !== i); tell(); try { await store("readwrite", (s) => s.delete(key)); } catch { /* it was never kept */ } },
};
