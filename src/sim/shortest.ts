/** Dijkstra from one destination backwards, on a binary heap that is reused between calls. */
export class ShortestPaths {
  private readonly dist: Float64Array;
  private readonly heap: Int32Array;
  private readonly slot: Int32Array;
  constructor(nodes: number) { this.dist = new Float64Array(nodes); this.heap = new Int32Array(nodes + 1); this.slot = new Int32Array(nodes); }

  /**
   * Fills next[n] with the edge to take from node n towards the goal, or -1 when there is no way.
   * Edges with an infinite cost are closed. Returns the cost from every node, valid until the next call.
   */
  run(goal: number, from: Int32Array, cost: Float32Array, inStart: Int32Array, incoming: Int32Array, next: Int32Array) {
    const { dist, heap, slot } = this;
    dist.fill(Infinity); slot.fill(0); next.fill(-1);
    dist[goal] = 0; heap[1] = goal; slot[goal] = 1;
    let size = 1;
    while (size > 0) {
      const node = heap[1], last = heap[size--], d = dist[node];
      if (size > 0) {
        let i = 1; const v = dist[last];
        for (;;) {
          let c = i * 2; if (c > size) break;
          if (c < size && dist[heap[c + 1]] < dist[heap[c]]) c++;
          if (dist[heap[c]] >= v) break;
          heap[i] = heap[c]; slot[heap[i]] = i; i = c;
        }
        heap[i] = last; slot[last] = i;
      }
      slot[node] = -1;
      for (let k = inStart[node], end = inStart[node + 1]; k < end; k++) {
        const e = incoming[k], n = from[e], v = d + cost[e];
        if (!(v < dist[n])) continue;
        dist[n] = v; next[n] = e;
        let i = slot[n] || ++size;
        for (;;) { const p = i >> 1; if (p < 1 || dist[heap[p]] <= v) break; heap[i] = heap[p]; slot[heap[i]] = i; i = p; }
        heap[i] = n; slot[n] = i;
      }
    }
    return dist;
  }
}
