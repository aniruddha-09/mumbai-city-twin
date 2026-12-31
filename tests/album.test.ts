import { expect, test } from "vitest";
import { photos } from "../src/data/newyear";
import { FULL, readPic } from "../src/ui/album";

test("nothing about photos is believed before it was checked", () => {
  const part = { pic: "part", s: "abcd1234", i: 0, k: 0, of: 2, text: "Us\u202e", d: "QUJD" }; expect(readPic(part)).toEqual({ ...part, text: "Us " });
  expect(readPic({ ...part, m: true })).toMatchObject({ m: true }); expect(readPic({ ...part, m: "x" })).not.toHaveProperty("m");
  for (const bad of [{ pic: "x" }, { pic: "new", s: "abcd1234", n: FULL + 1 }, { pic: "new", s: "<b>", n: 1 }, { pic: "new", n: 1 }, { pic: "want", s: "abcd1234", have: [99] }, { ...part, k: 2 }, { ...part, i: -1 }, { ...part, of: 1e6 }, { ...part, d: "javascript:" }, { ...part, d: "A".repeat(20000) }]) expect(readPic(bad)).toBeNull();
});
test("without photos of one's own there are the drawings", () => { const drawn = photos.list; expect(drawn).toHaveLength(10); photos.use([{ url: "blob:x", text: "" }]); expect(photos.list).toHaveLength(1); photos.use([]); expect(photos.list).toBe(drawn); });
