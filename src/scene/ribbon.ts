import * as THREE from "three";

/** Shared by everything that must stay visible from far away: roads and tracks grow wider as the camera pulls back. */
export const widen = { value: 1 };

/** Collects flat strips and turns them into one mesh. */
export class Ribbons {
  private readonly position: number[] = []; private readonly side: number[] = []; private readonly colour: number[] = []; private readonly index: number[] = [];
  /** Returns the first vertex. Every point adds two vertices. */
  add(points: ArrayLike<number>, half: number, colour: THREE.Color, y = 0, extend = 0) {
    const n = points.length / 2, base = this.position.length / 3;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      const dx = points[b * 2] - points[a * 2], dz = points[b * 2 + 1] - points[a * 2 + 1], l = Math.hypot(dx, dz) || 1, push = i === 0 ? -extend : i === n - 1 ? extend : 0;
      for (const s of [-1, 1]) {
        this.position.push(points[i * 2] + (dx / l) * push, y, points[i * 2 + 1] + (dz / l) * push);
        this.side.push((-dz / l) * s * half, (dx / l) * s * half);
        this.colour.push(colour.r, colour.g, colour.b);
      }
      if (i < n - 1) { const k = base + i * 2; this.index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    return base;
  }
  mesh(options: THREE.MeshBasicMaterialParameters & { lit?: boolean; limit?: number } = {}) {
    const { lit = true, limit = 99, ...rest } = options;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3)); g.setAttribute("aSide", new THREE.Float32BufferAttribute(this.side, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(this.index);
    const params = { vertexColors: true, side: THREE.DoubleSide, ...rest };
    const m = lit ? new THREE.MeshLambertMaterial(params) : new THREE.MeshBasicMaterial(params);
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWiden = widen;
      shader.vertexShader = `attribute vec2 aSide; uniform float uWiden;\n${shader.vertexShader}`.replace("#include <begin_vertex>", `vec3 transformed = position + vec3(aSide.x, 0.0, aSide.y) * min(uWiden, ${limit.toFixed(1)});`);
      if (lit) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);");
    };
    m.customProgramCacheKey = () => `ribbon${lit}${limit}`;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
  }
}
