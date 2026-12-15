import { paus, salons } from './fittedFronts.ts';
import { replaceBuildings } from './replaceBuildings.ts';
import type { Sections } from './tileCodec.ts';

// The generated flat roofs meet the front of the building at the ridge
// height. Split the street-facing triangles at the back of each slope.
// Retain the original heights and triangulation beyond that line.
const fronts = [
  { site: salons, top: [45.5, 45.75], eave: 42, run: 3.6 },
  { site: paus, top: [51.25, 52.25], eave: 44.5, run: 5.2 },
].map(row => ({ ...row, s: Math.sin(row.site.yaw), c: Math.cos(row.site.yaw) }));

export function hogeschoolRoofs(tile: Sections) {
  const { p, a, i } = tile;
  if (!p || !a || !i) return;
  const marked = new Uint8Array(p.length / 4);
  const corners = [0, 0];
  const depth = (f: typeof fronts[number], j: number) =>
    -(500 + p[4 * j] / 16 - f.site.x) * f.s - (500 + p[4 * j + 2] / 16 - f.site.z) * f.c;
  for (let k = 0; k < p.length; k += 4) {
    const n = a[k + 1] === 71 ? 0 : a[k + 1] === 136 ? 1 : -1;
    if (n < 0) continue;
    const f = fronts[n];
    if (!f.top.includes(p[k + 1] / 16)) continue;
    const u = (500 + p[k] / 16 - f.site.x) * f.c - (500 + p[k + 2] / 16 - f.site.z) * f.s;
    const d = depth(f, k / 4);
    if (d < -0.035 || d > 0.83 || u < f.site.left - 0.85 || u > f.site.right + 0.85) continue;
    if (Math.abs(u - f.site.left) < 0.02) corners[n] |= 1;
    if (Math.abs(u - f.site.right) < 0.02) corners[n] |= 2;
    marked[k / 4] = n + 1;
  }
  if (corners.some(mask => mask !== 3)) return;

  const positions: number[] = [], attrs: number[] = [], triangles: number[] = [];
  function seam(u: number, v: number, t: number) {
    const start = (p.length + positions.length) / 4;
    for (let k = 0; k < 4; k++) {
      const first = p[4 * u + k], last = p[4 * v + k];
      positions.push(Math.round(first + (last - first) * t));
      attrs.push(a[4 * u + k]);
    }
    return start;
  }

  for (let k = 0; k < i.length; k += 3) {
    const n = marked[i[k]] || marked[i[k + 1]] || marked[i[k + 2]];
    if (!n) continue;
    const f = fronts[n - 1];
    const tri = [i[k], i[k + 1], i[k + 2]];
    // replaceBuildings selects a face by its first vertex. Rotate these
    // few triangles in place, preserving their winding.
    if (!marked[i[k]]) {
      const start = marked[tri[1]] ? 1 : 2;
      i.set([tri[start], tri[(start + 1) % 3], tri[(start + 2) % 3]], k);
    }
    const edge = tri.map(j => depth(f, j) - f.run);
    if (edge.every(d => d <= 0)) {
      triangles.push(...tri);
      continue;
    }
    // Rotate so the first vertex lies alone on one side of the ridge.
    const u = edge.findIndex((d, j) => (d > 0) !== (edge[(j + 1) % 3] > 0) &&
      (d > 0) !== (edge[(j + 2) % 3] > 0));
    const v = (u + 1) % 3, w = (u + 2) % 3;
    const b = seam(tri[u], tri[v], edge[u] / (edge[u] - edge[v]));
    const c = seam(tri[u], tri[w], edge[u] / (edge[u] - edge[w]));
    triangles.push(tri[u], b, c, b, tri[v], tri[w], b, tri[w], c);
  }
  replaceBuildings(tile, marked, positions, attrs, triangles);
  for (let j = 0; j < marked.length; j++) {
    if (!marked[j]) continue;
    const f = fronts[marked[j] - 1];
    const drop = Math.round((p[4 * j + 1] - 16 * f.eave) * (1 - Math.max(0, depth(f, j)) / f.run));
    tile.p[4 * j + 1] -= drop;
    tile.p[4 * j + 3] -= Math.round(drop / 2);
  }
}
