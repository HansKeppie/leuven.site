/** Extract walk heights from the same surface triangles the city renders. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../web/src/engine/codec.ts';
import { PEDESTRIAN_GRADES_FILE } from '../../../shared/streetGround.ts';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the baked city directory');
const ground = join(directory, 'g');
const bridges: number[] = [];
const grades: number[] = [];
function append(triangles: number[], p: Int16Array, a: Uint8Array, indices: Uint16Array | Uint32Array, cx: number, cz: number, walkable: (m: number) => boolean) {
  for (let i = 0; i < indices.length; i += 3) {
    if (!walkable(a[indices[i] * 4])) continue;
    for (let j = i; j < i + 3; j++) {
      const offset = indices[j] * 4;
      triangles.push(cx + p[offset] / 16, cz + p[offset + 2] / 16, p[offset + 1] / 16);
    }
  }
}
for (const filename of readdirSync(ground)) {
  const match = /^(-?\d+)_(-?\d+)\.bin\.gz$/.exec(filename);
  if (!match) continue;
  const bytes = gunzipSync(readFileSync(join(ground, filename)));
  const { s } = decodeTile(Uint8Array.from(bytes).buffer);
  const cx = Number(match[1]) * 1000 + 500,
    cz = -(Number(match[2]) * 1000 + 500);
  // Only surface materials support feet. Retaining walls, planters and rail-only decks are excluded.
  if (s.si) append(bridges, s.sp, s.sa, s.si, cx, cz, m => m === 17 || (m >= 27 && m <= 32) || m === 39);
  if (s.pi) append(grades, s.pp, s.pa, s.pi, cx, cz, m => m === 27 || m === 28);
}
for (const [filename, points] of [['bridge-decks.bin', bridges], [PEDESTRIAN_GRADES_FILE, grades]] as const) {
  if (filename === PEDESTRIAN_GRADES_FILE && points.length === 0) continue;
  writeFileSync(join(directory, filename + '.gz'), gzipSync(new Float32Array(points), { level: 9 }));
  console.log(`${points.length / 9} walkable triangles in ${filename}`);
}
