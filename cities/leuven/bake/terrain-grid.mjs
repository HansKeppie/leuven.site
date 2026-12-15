import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
import { funbox, parkPoint } from '../../../shared/sportpleinpark.ts';
import { brusselsestraat } from '../../../shared/streetDetails.ts';
import { oudebaanParking } from '../../../shared/oudebaanParking.ts';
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
const streets = JSON.parse(gunzipSync(readFileSync(new URL('../static/game/streets.json.gz', import.meta.url))));
const sites = new Set();
const routes = streets.filter(([, , street]) =>
  ['Oudebaan', 'Philipslaan', 'Vengerstraat', 'Bierbeekstraat'].includes(street),
);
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
function include(a, b, radius) {
  const east = (a - gx0) / cell,
    north = (-b - gn0) / cell;
  for (let j = Math.floor(north) - 2; j <= Math.floor(north) + 2; j++)
    for (let i = Math.floor(east) - 2; i <= Math.floor(east) + 2; i++)
      if (Math.hypot(i + 0.5 - east, j + 0.5 - north) * cell < radius) sites.add(j * stride + i);
}
// Follow the in-game bus lanes after removing the platform spurs.
// Cover the lane offset, vehicle ends and boarding path with an 8 m
// margin, plus half a sample. Test the actual cell bounds here to avoid
// reaching unrelated bridge landings such as Vaartstraat.
const buses = JSON.parse(readFileSync(new URL('../static/game/buses.json', import.meta.url), 'utf8'));
for (const { points } of buses.map(streetRoute)) {
  for (let k = 1; k < points.length; k++) {
    const [x, z] = points[k - 1], [u, v] = points[k];
    const steps = Math.ceil(Math.hypot(u - x, v - z) / 4);
    for (let n = 0; n <= steps; n++) {
      const east = x + ((u - x) * n) / steps - gx0;
      const north = -z - ((v - z) * n) / steps - gn0;
      for (let j = Math.floor((north - 10) / cell); j <= Math.floor((north + 10) / cell); j++)
        for (let i = Math.floor((east - 10) / cell); i <= Math.floor((east + 10) / cell); i++)
          sites.add(j * stride + i);
    }
  }
}
// The two grades under the skate ramp and its wheel approaches.
const ramp = parkPoint(funbox.u, funbox.v);
include(ramp.x, ramp.z, 13);
// The two paving triangles under the Brusselsestraat gallery and its corner door.
include(brusselsestraat.x, brusselsestraat.z, 15);
// The entrance paths at De Bruul and the walk from the bus platforms.
include(-361, -347, 39);
// The former college walls, visible as timber seats on Hogeschoolplein.
include(90, 261, 44);
// Herbert Hooverplein descends from the Stadspark to the library.
for (const [x, z] of [[376, 312], [398, 270], [427, 230]]) include(x, z, 48);
// The stone bands around Totem and the foot of the zipline.
include(411.64, 133.68, 62);
// Match all three joins of the Provincieplein landing to the old square.
include(1145, 264, 52);
// Match the tyres and doorstep to the paved slope south of the station.
include(1044, -66, 32);
// Keep the compact's wheels and both drivers on the paved grade at Brusselsesteenweg.
include(-1878, -602, 32);
// Both lips of the station ramps and the bicycle racks on Benedenplein.
for (const [x, z] of [[1032, -227], [1196, -278], [1226, -298]]) include(x, z, 32);
// The walking and cycling paths underneath the Engels Plein viaduct.
for (let x = 189; x <= 358; x += 24) include(x, -1109 + x * 0.549, 41);
// All three zebra crossings and the approach to Heverlee platform 2.
include(-327, 1927, 57);
// Two spans over the sluice and the path fork by the fish pass.
include(-95, -730, 41);
// Victor Broosplein, the timber overlook and boarding steps at Vaartkom.
for (const [x, z] of [[-14, -872], [28, -869], [64, -863], [95, -873]]) include(x, z, 35);
for (const [, x, z] of oudebaanParking) include(x, z, 28);
for (const [, , street, points] of routes) {
  for (let k = 1; k < points.length; k++) {
    const [x, z] = points[k - 1],
      [u, v] = points[k];
    const steps = Math.ceil(Math.hypot(u - x, v - z));
    for (let n = 0; n <= steps; n++) {
      const a = x + ((u - x) * n) / steps,
        b = z + ((v - z) * n) / steps;
      if (street === 'Oudebaan' && a < 3830) continue;
      if (street === 'Bierbeekstraat' && (a < 3800 || b > 2415)) continue;
      include(a, b, street === 'Philipslaan' ? 65 : street === 'Tiensesteenweg' ? 58 : 38);
    }
  }
}
// Each pair of complementary faces identifies its diagonal by the
// corners it omits. Keep the actual land triangles where water cuts
// the grid, including the strip of land over the Loosbeek culvert.
const land = new Map();
const faces = new Uint8Array(count);
for (const [tx, ty] of meta.tiles.g) {
  const {
    s: { bp: p, bi: i, ba: a },
  } = decodeTile(read('g/' + tx + '_' + ty));
  const ox = ((tx + 0.5) * tile - gx0) / cell,
    on = ((ty + 0.5) * tile - gn0) / cell;
  for (let j = 0; j < i?.length; j += 3) {
    if (a[i[j] * 4] !== 0) continue;
    const u = i[j] * 4,
      v = i[j + 1] * 4,
      w = i[j + 2] * 4;
    const ex = Math.floor(ox + (p[u] + p[v] + p[w]) / (48 * cell));
    const ny = Math.floor(on - (p[u + 2] + p[v + 2] + p[w + 2]) / (48 * cell));
    const key = ex + ny * stride;
    if (!sites.has(key)) continue;
    const area = (p[v] - p[u]) * (p[w + 2] - p[u + 2]) - (p[w] - p[u]) * (p[v + 2] - p[u + 2]);
    if (!area) continue;
    if (!land.has(key)) land.set(key, []);
    const tri = [];
    for (const n of [u, v, w])
      tri.push((tx + 0.5) * tile + p[n] / 16, -(ty + 0.5) * tile + p[n + 2] / 16, p[n + 1] / 16);
    land.get(key).push(tri);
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
// Runs of cells with the same diagonal. Endpoints are inclusive.
const codes = [];
let start = -1,
  previous = 0;
const totals = [0, 0, 0, 0];
const banks = [];
for (let i = 0; i <= count; i++) {
  const list = land.get(i);
  const code = !list ? 0 : list.length === 2 && faces[i] === 9 ? 1 : list.length === 2 && faces[i] === 6 ? 2 : 3;
  if (code === 3) banks.push(...list);
  if (sites.has(i)) totals[code]++;
  if (code === previous) continue;
  if (previous) codes.push([start, i - 1, previous]);
  start = i;
  previous = code;
}
console.log({ totals, bankTriangles: banks.length });
const fields = [`  "gx0": ${gx0}`, `  "gn0": ${gn0}`, `  "gw": ${gw}`, `  "gh": ${gh}`, `  "cell": ${cell}`];
const rows = codes.map((row) => '    [' + row.join(', ') + ']');
const text = [
  '{',
  ...fields.map((line) => line + ','),
  '  "codes": [',
  rows.join(',\n'),
  '  ],',
  '  "banks": [',
  banks.map((t) => '    [' + t.join(', ') + ']').join(',\n'),
  '  ]',
  '}',
  '',
].join('\n');
const out = new URL('../../../shared/leuvenTerrain.json', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== text) throw Error('Rebuild the terrain diagonals for this set of tiles');
} else writeFileSync(out, text);
