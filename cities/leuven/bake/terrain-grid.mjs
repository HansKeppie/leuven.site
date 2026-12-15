import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { decodeHeight, decodeTile } from '../../../shared/tileCodec.ts';

const dir = tilesDir();
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
if (meta.city !== 'leuven') throw Error('Expected the Leuven tiles');
const read = (name) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
const { gx0, gn0, gw, gh, cell, tile } = meta;
const heights = decodeHeight(read('height'), gw, gh);
const stride = gw - 1;
const count = stride * (gh - 1);
const faces = new Uint8Array(count);
for (const [tx, ty] of meta.tiles.g) {
  const {
    s: { bp: p, bi: i, ba: a },
  } = decodeTile(read('g/' + tx + '_' + ty));
  const ox = ((tx + 0.5) * tile - gx0) / cell,
    on = ((ty + 0.5) * tile - gn0) / cell;
  for (let j = 0; j < i?.length; j += 3) {
    if (a[i[j] * 4] !== 0) continue;
    const corners = [];
    for (let k = j; k < j + 3; k++) {
      const off = i[k] * 4;
      const x = ox + p[off] / (16 * cell),
        n = on - p[off + 2] / (16 * cell);
      if (!Number.isInteger(x) || !Number.isInteger(n) || heights[n * gw + x] !== p[off + 1]) break;
      corners.push([x, n]);
    }
    if (corners.length !== 3) continue;
    const x0 = Math.min(...corners.map((v) => v[0])),
      n0 = Math.min(...corners.map((v) => v[1]));
    if (corners.some(([x, n]) => x - x0 > 1 || n - n0 > 1)) continue;
    let missing = 15;
    for (const [x, n] of corners) missing &= ~(1 << (x - x0 + 2 * (n - n0)));
    faces[x0 + stride * n0] |= missing;
  }
}
// Each pair of complementary faces identifies its diagonal by the
// corners it omits. Keep water, piers and irregular banks unclassified.
// Cut at whole grid cells so that the corrected planes still join
// the four original edge heights. The bend at Vengerstraat has its
// own graded route. Keep its western section for a separate review.
const streets = JSON.parse(gunzipSync(readFileSync(new URL('../static/game/streets.json.gz', import.meta.url))));
const sites = new Set();
const routes = streets.filter(([, , street]) => street === 'Oudebaan' || street === 'Philipslaan');
// Include only the portion of Tiensesteenweg rebuilt at Philipslaan,
// from the western end of the crossing to the eastern tile vertices.
routes.push([
  'road',
  0,
  'Tiensesteenweg',
  [
    [2243.47, 1146.34],
    [2348.63, 1185],
  ],
]);
for (const [, , street, points] of routes) {
  for (let k = 1; k < points.length; k++) {
    const [x, z] = points[k - 1],
      [u, v] = points[k];
    const steps = Math.ceil(Math.hypot(u - x, v - z));
    for (let n = 0; n <= steps; n++) {
      const a = x + ((u - x) * n) / steps,
        b = z + ((v - z) * n) / steps;
      if (street === 'Oudebaan' && a < 4060) continue;
      const east = (a - gx0) / cell,
        north = (-b - gn0) / cell;
      const radius = street === 'Philipslaan' ? 65 : street === 'Tiensesteenweg' ? 58 : 38;
      for (let j = Math.floor(north) - 2; j <= Math.floor(north) + 2; j++)
        for (let i = Math.floor(east) - 2; i <= Math.floor(east) + 2; i++)
          if (Math.hypot(i + 0.5 - east, j + 0.5 - north) * cell < radius) sites.add(j * stride + i);
    }
  }
}
// Runs of cells with the same diagonal. Endpoints are inclusive.
const codes = [];
let start = -1,
  previous = 0;
const totals = [0, 0, 0];
for (let i = 0; i <= count; i++) {
  const code = !sites.has(i) ? 0 : faces[i] === 9 ? 1 : faces[i] === 6 ? 2 : 0;
  if (sites.has(i)) totals[code]++;
  if (code === previous) continue;
  if (previous) codes.push([start, i - 1, previous]);
  start = i;
  previous = code;
}
console.log({ totals });
const fields = [`  "gx0": ${gx0}`, `  "gn0": ${gn0}`, `  "gw": ${gw}`, `  "gh": ${gh}`, `  "cell": ${cell}`];
const rows = codes.map((row) => '    [' + row.join(', ') + ']');
const text = ['{', ...fields.map((line) => line + ','), '  "codes": [', rows.join(',\n'), '  ]', '}', ''].join('\n');
const out = new URL('../../../shared/leuvenTerrain.json', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== text) throw Error('Rebuild the terrain diagonals for this set of tiles');
} else writeFileSync(out, text);
