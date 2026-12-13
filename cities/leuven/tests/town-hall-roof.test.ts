import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const dir = tilesDir();

// u runs down the market ridge, v out toward the square. Convert packed
// positions back to that frame before comparing the three levels of detail.
const angle = -10.1 * Math.PI / 180;
const cos = Math.cos(angle), sin = Math.sin(angle);
type Point = { u: number; v: number; h: number };

describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Leuven Town Hall', () => {
  it.each(['b', 'm', 'l'])('preserves both pitches, level coping and six distinct pinnacles in the %s tile', (lod) => {
    const bytes = gunzipSync(readFileSync(join(dir, lod, '0_-1.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer);
    const origin = lod === 'l' ? 2000 : 500;
    const points = new Map<number, Point>();
    for (let i = 0; i < s.a.length / 4; i++) {
      if ((s.a[i * 4 + 3] & 31) !== 11) continue;
      const x = origin + s.p[i * 4] / 16 - 48.2;
      const north = -origin - s.p[i * 4 + 2] / 16 + 97.5;
      points.set(i, { u: x * cos + north * sin, v: -x * sin + north * cos, h: s.p[i * 4 + 1] / 16 });
    }
    const probes = [
      [-12, .20, 63.1], [4, .20, 63.1], [12, .20, 63.1],
      [-5, -3.2, 56.6], [7, -3.2, 56.6], [-5, -5.8, 51.6], [7, -5.8, 51.6],
      [-8, 3.4, 57.0], [8, 3.4, 57.0],
      ...[-14, -8, -3, 3, 8, 14].map(u => [u, 6.28, 52.3]),
      [-9.1, .1, 65.62], // limestone chimney
      [-13.5, 5.61, 53.75], // front of a lower dormer
      [0, -20, -Infinity], // open Vrijthof
      [0, -10.3, 36.3], [11.6, -20.1, 49.2], [0, -46.1, 49.8], // courtyard wings
    ];
    const heights = probes.map(() => -Infinity);
    let panels = 0, worstNormalError = 0;
    for (let k = 0; k < s.i.length; k += 3) {
      const a = points.get(s.i[k]);
      if (!a) continue;
      const b = points.get(s.i[k + 1])!, c = points.get(s.i[k + 2])!;
      const bu = b.u - a.u, bv = b.v - a.v, cu = c.u - a.u, cv = c.v - a.v;
      const det = bu * cv - bv * cu;
      // Packed points on the main market pitch must still have its normal.
      // Long, thin triangles could rotate by >50° after position quantization.
      const pitchV = (a.v + b.v + c.v) / 3;
      if (s.a[s.i[k] * 4 + 3] === (11 | 32) && pitchV > .22 && pitchV < 6.13
        && [a, b, c].every(p => Math.abs(p.h - (63.1 - 1.92 * (p.v - .2))) < .18)) {
        const bh = b.h - a.h, ch = c.h - a.h;
        const nu = bv * ch - bh * cv, nv = bh * cu - bu * ch;
        const dot = (nv * 1.92 + det) / (Math.hypot(nu, nv, det) * Math.hypot(1.92, 1));
        worstNormalError = Math.max(worstNormalError, Math.acos(Math.min(1, dot)) * 180 / Math.PI);
        panels++;
      }
      if (det < .00001) continue;
      probes.forEach(([u, v], j) => {
        const du = u - a.u, dv = v - a.v;
        const wb = (du * cv - dv * cu) / det, wc = (bu * dv - bv * du) / det;
        if (wb >= 0 && wc >= 0 && wb + wc <= 1)
          heights[j] = Math.max(heights[j], a.h + wb * (b.h - a.h) + wc * (c.h - a.h));
      });
    }
    expect(panels).toBeGreaterThan(0);
    expect(worstNormalError).toBeLessThan(5);
    for (const [j, [u, v, h]] of probes.entries()) {
      if (h === -Infinity) expect(heights[j], 'courtyard').toBe(h);
      else expect(Math.abs(heights[j] - h), `roof elevation at ${u}, ${v}`).toBeLessThan(.25);
    }
    // Local maximum returns from the DHMV II DSM, with separate windows for
    // the two gable turrets and all four corner stairs.
    for (const [u, v, peak] of [
      [-16.75, 5.86, 71.8], [-16.80, -.02, 75.5], [-16.74, -6.03, 69.1],
      [16.61, 5.85, 68.0], [16.61, .10, 71.7], [16.71, -5.53, 68.7],
    ]) {
      let top = -Infinity;
      for (const p of points.values()) if (Math.hypot(p.u-u, p.v-v) < 1.6) top = Math.max(top, p.h);
      expect(Math.abs(top - peak), `turret at ${u}, ${v}`).toBeLessThan(.12);
    }
  });
});
