import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../shared/tileCodec.ts';

// Match hardware to the rendered masonry, including intermediate DHMV vertices.
export function* walls(tiles: string) {
  for (let i = -2; i < 2; i++)
    for (let j = -2; j < 2; j++) {
      const bytes = gunzipSync(readFileSync(join(tiles, 'b', i + '_' + j + '.bin.gz')));
      const { s } = decodeTile(Uint8Array.from(bytes).buffer);
      const point = (v: number) => [i * 1000 + 500 + s.p[4 * v] / 16, -j * 1000 - 500 + s.p[4 * v + 2] / 16];
      const heights = new Map<number, number>();
      const next = new Map<number, number>();
      for (let k = 0; k < s.i.length; k += 3) {
        const ids = [s.i[k], s.i[k + 1], s.i[k + 2]];
        const base = ids.filter((v) => s.p[4 * v + 3] < -4);
        if (base.length === 2 && ids.some((v) => s.p[4 * v + 3] > 32)) {
          next.set(base[0], base[1]);
          heights.set(base[0], Math.max(...ids.map((v) => s.p[4 * v + 1])) / 16);
        }
      }
      while (next.size) {
        let v = next.keys().next().value!;
        const outline: number[][] = [];
        while (next.has(v)) {
          outline.push([...point(v), heights.get(v)!]);
          const end = next.get(v)!;
          next.delete(v);
          v = end;
        }
        const n = outline.length;
        const corners = outline.filter(([x, z], k) => {
          const [ax, az] = outline[(k + n - 1) % n],
            [bx, bz] = outline[(k + 1) % n];
          return (
            (x - ax) * (bx - x) + (z - az) * (bz - z) <= 0 ||
            Math.abs((x - ax) * (bz - z) - (z - az) * (bx - x)) > 0.105 * Math.hypot(bx - ax, bz - az)
          );
        });
        for (const [k, [x, z, roof]] of corners.entries()) {
          const [bx, bz] = corners[(k + 1) % corners.length];
          const w = Math.hypot(bx - x, bz - z);
          if (w >= 3 && w < 40) yield { roof, x: (x + bx) / 2, z: (z + bz) / 2, w, yaw: Math.atan2(z - bz, bx - x) };
        }
      }
    }
}
