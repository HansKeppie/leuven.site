import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import type { Sections } from './codec.ts';

/** Centreline segments from the same paired ribbon vertices used to draw the street.
 * Retain only the top of each strip, excluding its round end caps and bridge skirts. */
function trafficRoads(s: Sections) {
  const segments: number[] = [];
  for (const prefix of ['o', 's']) {
    const p = s[prefix + 'p'], a = s[prefix + 'a'], indices = s[prefix + 'i'];
    if (!indices) continue;
    for (let k = 0; k + 5 < indices.length; k += 3) {
      const i = indices[k + 2], m = a[i * 4];
      if (!(m === 17 || m === 28 || (m >= 30 && m <= 32))) continue;
      if (indices[k] !== i + 1 || indices[k + 1] !== i + 3 ||
          indices[k + 3] !== i || indices[k + 4] !== i + 3 || indices[k + 5] !== i + 2) continue;
      if (a[i * 4 + 1] !== 0 || a[i * 4 + 5] !== 255) continue;
      for (const j of [i * 4, (i + 2) * 4]) {
        segments.push((p[j] + p[j + 4]) / 32, p[j + 1] / 16, (p[j + 2] + p[j + 6]) / 32);
      }
      segments.push(m, a[i * 4 + 2] / 4, a[i * 4 + 3], prefix === 's' ? 1 : 0);
      k += 3;
    }
  }
  return new Float32Array(segments);
}

/** Index the same triangles that support the map models. Keep bridge decks
 * separate so a lane passing underneath can still follow its own surface. */
function trafficSurface(s: Sections, cx: number, cz: number, deck: boolean) {
  const points: number[] = [];
  for (const prefix of deck ? ['s'] : ['b', 'o', 'p']) {
    const p = s[prefix + 'p'], a = s[prefix + 'a'], indices = s[prefix + 'i'];
    if (!indices) continue;
    for (let k = 0; k < indices.length; k += 3) {
      const m = a[indices[k] * 4];
      const top = m === 17 || (m >= 27 && m <= 32) || m === 39;
      if (prefix === 'b' ? m !== 0 && m !== 20 : !top) continue;
      for (let j = k; j < k + 3; j++) {
        const i = indices[j] * 4;
        points.push(cx + p[i] / 16, cz + p[i + 2] / 16, p[i + 1] / 16);
      }
    }
  }
  return new SurfaceTriangles(Float32Array.from(points));
}

/** Keep only packed source buffers while distant. Build a spatial index the
 * first time a visible actor needs wheel or foot contact in this tile. */
export class TrafficTile {
  readonly segments: Float32Array;
  private source: Sections = {};
  private ground?: SurfaceTriangles;
  private decks?: SurfaceTriangles;
  constructor(readonly cx: number, readonly cz: number, s: Sections) {
    this.segments = trafficRoads(s);
    // The draped overlay shares the base faces exactly, including their height.
    for (const prefix of (s.qp ? ['b', 'p', 's'] : ['b', 'o', 'p', 's'])) {
      for (const suffix of ['p', 'a', 'i']) this.source[prefix + suffix] = s[prefix + suffix];
    }
  }
  elevation(x: number, z: number, deck: boolean) {
    this.ground ??= trafficSurface(this.source, this.cx, this.cz, false);
    const y = this.ground.elevation(x, z);
    if (!deck) return y;
    this.decks ??= trafficSurface(this.source, this.cx, this.cz, true);
    const raised = this.decks.elevation(x, z);
    return raised === undefined ? y : Math.max(raised, y ?? raised);
  }
  releaseIndex() { this.ground = this.decks = undefined; }
}
