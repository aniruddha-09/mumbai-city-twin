import { expect, test } from "vitest";
import { randomFrom } from "../src/sim/city";
import { ShortestPaths } from "../src/sim/shortest";

function indexed(nodes: number, to: number[]) {
  const incoming: number[] = [], inStart = [0];
  for (let n = 0; n < nodes; n++) { to.forEach((t, e) => { if (t === n) incoming.push(e); }); inStart.push(incoming.length); }
  return { inStart: Int32Array.from(inStart), incoming: Int32Array.from(incoming) };
}

test("matches Bellman-Ford on random graphs, with closed edges", () => {
  const random = randomFrom(3);
  for (let round = 0; round < 40; round++) {
    const nodes = 30, edges = 110, from: number[] = [], to: number[] = [], cost: number[] = [];
    for (let e = 0; e < edges; e++) { from.push(Math.floor(random() * nodes)); to.push(Math.floor(random() * nodes)); cost.push(random() < 0.1 ? Infinity : 1 + Math.floor(random() * 50)); }
    const expected = Array(nodes).fill(Infinity); expected[4] = 0;
    for (let i = 0; i < nodes; i++) for (let e = 0; e < edges; e++) expected[from[e]] = Math.min(expected[from[e]], expected[to[e]] + cost[e]);
    const { inStart, incoming } = indexed(nodes, to), next = new Int32Array(nodes);
    const dist = new ShortestPaths(nodes).run(4, Int32Array.from(from), Float32Array.from(cost), inStart, incoming, next);
    expect([...dist]).toEqual(expected);
    for (let n = 0; n < nodes; n++) {
      if (n === 4 || expected[n] === Infinity) { expect(next[n]).toBe(-1); continue; }
      let at = n, sum = 0; while (at !== 4) { sum += cost[next[at]]; at = to[next[at]]; }
      expect(sum).toBe(expected[n]);
    }
  }
});
