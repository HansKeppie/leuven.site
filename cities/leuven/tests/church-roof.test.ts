import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const dir = tilesDir();

describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Sint-Pieterskerk roof', () => {
  it.each(['b', 'm', 'l'])('keeps the pitched roofs and the crossing spire in the %s tile', (lod) => {
    const data = gunzipSync(readFileSync(join(dir, lod, '0_-1.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(data).buffer);
    const origin = lod === 'l' ? 2000 : 500;
    // The positions below are the nave, choir, north and south transept ridges,
    // a point halfway down the nave pitch, and the two unfinished west towers.
    // Elevations in metres TAW come from sections through the local DHMV II DSM.
    const probes = [
      [34.98, 19.85, 63.3], [72.06, 45.34, 63.3],
      [64.08, 21.11, 63.3], [45.96, 47.48, 63.3],
      [36.82, 17.17, 57.85], [33.14, 22.53, 57.85],
      [20.00, 10.22, 69.8], [28.58, -.86, 55.5],
      [91.43, 58.65, 44.1], // A lower radiating chapel east of the apse.
    ];
    const heights = probes.map(() => -Infinity);
    let peak = -Infinity, peakX = 0, peakZ = 0, projectedArea = 0;
    for (let k = 0; k < s.i.length; k += 3) {
      const first = s.i[k];
      if (s.a[first * 4 + 3] !== (12 | 32)) continue;
      const [a, b, c] = [first, s.i[k + 1], s.i[k + 2]].map((i) => {
        const x = origin + s.p[i * 4] / 16;
        const y = s.p[i * 4 + 1] / 16;
        const z = origin + s.p[i * 4 + 2] / 16;
        if (y > peak) { peak = y; peakX = x; peakZ = z; }
        return { x, y, z };
      });
      const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z;
      const det = bx * cz - bz * cx;
      projectedArea -= det / 2;
      if (!det) continue;
      probes.forEach(([x, z], i) => {
        const dx = x - a.x, dz = z - a.z;
        const u = (dx * cz - dz * cx) / det;
        const v = (bx * dz - bz * dx) / det;
        if (u >= 0 && v >= 0 && u + v <= 1)
          heights[i] = Math.max(heights[i], a.y + u * (b.y - a.y) + v * (c.y - a.y));
      });
    }
    for (let i = 0; i < probes.length; i++)
      expect(Math.abs(heights[i] - probes[i][2]), `roof elevation at ${probes[i].slice(0, 2)}`).toBeLessThan(1.2);
    expect(peak).toBeCloseTo(93.94, 1);
    expect(Math.hypot(peakX - 55.33, peakZ - 33.84)).toBeLessThan(.15);
    // Signed projection counts each layer once across the 3,446 m² footprint.
    // The codec rounds vertices to 1/16 m.
    expect(Math.abs(projectedArea - 3445.64)).toBeLessThan(4);
  });
});
