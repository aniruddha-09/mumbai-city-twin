import { readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import looks from "../scripts/people/looks.json";

const bin = readFileSync("public/people.bin"), size = bin.readUInt32LE(0), info = JSON.parse(bin.subarray(4, 4 + size).toString()) as { models: Record<string, { n: number; i: number; at: number[] }[]> };
test("everybody is there in three versions that a phone can draw", () => {
  expect(Object.keys(info.models)).toEqual(Object.keys(looks)); expect(statSync("public/people.bin").size + statSync("public/people.webp").size).toBeLessThan(2e6);
  for (const [name, all] of Object.entries(info.models)) { expect(all).toHaveLength(3); [5000, 1700, 520].forEach((most, k) => { expect(all[k].i / 3, `${name} ${k}`).toBeLessThan(most); expect(all[k].i / 3).toBeGreaterThan(most / 3); }); }
});
test("nobody has a loose arm: every corner hangs on bones that add up", () => {
  for (const all of Object.values(info.models)) for (const { n, i, at } of all) { const from = 4 + size, index = new Uint16Array(bin.buffer.slice(bin.byteOffset + from + at[6], bin.byteOffset + from + at[6] + i * 2)); expect(Math.max(...index)).toBeLessThan(n); for (let k = 0; k < n * 4; k += 4) { let sum = 0; for (let a = 0; a < 4; a++) { sum += bin[from + at[4] + k + a]; expect(bin[from + at[3] + k + a]).toBeLessThan(9); } expect(sum).toBe(255); } }
});
