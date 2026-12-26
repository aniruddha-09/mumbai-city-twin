import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { lines } from "../scripts/voice-lines";

const read = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));

test("every spoken line has its own voice file, a mood, and a place in the list", () => {
  const want = lines.map((l) => l.id).sort(), files = readdirSync(new URL("../public/voice", import.meta.url)).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).sort();
  expect(files).toEqual(want); expect([...read("../public/voice/list.json")].sort()).toEqual(want); expect(Object.keys(read("../scripts/moods.json")).sort()).toEqual(want);
});
