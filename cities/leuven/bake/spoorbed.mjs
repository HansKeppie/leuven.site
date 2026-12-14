// Baked ground triangles span gullies that the lower resolution height
// samples alone miss. Save the high point under both tracks every six metres.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { alignment, journeyLength } from '../../../shared/spoorlijn.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';

const [city = 'web/public/city'] = process.argv.slice(2);
const tiles = new Map();
function surface(x, z) {
  const i = Math.floor(x / 1000),
    j = Math.floor(-z / 1000),
    name = i + '_' + j;
  if (!tiles.has(name)) {
    const file = join(city, 'g', name + '.bin.gz');
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file))).buffer);
    const points = [];
    for (const a of ['b', 'o', 's']) {
      const p = s[a + 'p'],
        idx = s[a + 'i'],
        attr = s[a + 'a'];
      if (!idx) continue;
      for (let k = 0; k < idx.length; k += 3) {
        // Only railway decks support the carriages. Paths pass overhead.
        if (a === 's' && attr[idx[k] * 4] !== 35) continue;
        for (let n = k; n < k + 3; n++) {
          const u = idx[n] * 4;
          points.push(i * 1000 + 500 + p[u] / 16, -j * 1000 - 500 + p[u + 2] / 16, p[u + 1] / 16);
        }
      }
    }
    tiles.set(name, new SurfaceTriangles(Float32Array.from(points)));
  }
  return tiles.get(name).elevation(x, z);
}
const beds = [];
for (let m = 0; m < journeyLength; m += 6) {
  let high = -Infinity;
  for (let j = -3; j <= 3; j++) {
    const a = alignment(m + j - 1),
      b = alignment(m + j + 1);
    const yaw = Math.atan2(a.z - b.z, b.x - a.x);
    for (const d of [-1.14, 0, 1.14, ...(m > 930 ? [2.69, 3.825, 4.96] : [])]) {
      const y = surface((a.x + b.x) * 0.5 + d * Math.sin(yaw), (a.z + b.z) * 0.5 + d * Math.cos(yaw));
      if (y !== undefined) high = Math.max(high, y);
    }
  }
  if (!Number.isFinite(high)) throw Error('Missing ground at ' + m);
  beds.push(Math.ceil(high * 16));
}
writeFileSync('shared/spoorbed.json', JSON.stringify(beds) + '\n');
console.log(beds.length + ' surveyed heights');
