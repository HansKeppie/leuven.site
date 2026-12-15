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
if (stride % 12) throw Error('Expected whole base64 groups in each terrain row');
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
// Store each cut cell independently. Share vertices between its triangles
// and preserve every sixteenth of a metre from the original terrain tile.
function bankCell(index, triangles) {
  const east = gx0 + (index % stride) * cell;
  const north = gn0 + Math.floor(index / stride) * cell;
  const vertices = new Map(), indices = [];
  for (const triangle of triangles) {
    for (let k = 0; k < 9; k += 3) {
      const u = (triangle[k] - east) * 16;
      const v = (-triangle[k + 1] - north) * 16;
      const y = triangle[k + 2] * 16;
      if (u < 0 || u > 511 || v < 0 || v > 511 || y < -8192 || y > 8191)
        throw Error('Terrain outside packed range in cell ' + index);
      const key = u | (v << 9) | (y << 18);
      if (!vertices.has(key)) vertices.set(key, vertices.size);
      indices.push(vertices.get(key));
    }
  }
  const width = vertices.size > 256 ? 2 : 1;
  const out = Buffer.alloc(2 + vertices.size * 4 + indices.length * width);
  let cursor = out.writeUInt16LE(vertices.size);
  for (const key of vertices.keys()) cursor = out.writeInt32LE(key, cursor);
  for (const i of indices) cursor = out.writeUIntLE(i, cursor, width);
  return out.toString('base64');
}

// Four two-bit diagonals per byte. Zero keeps the original fallback.
const totals = [0, 0, 0, 0], banks = [], rows = [];
let bankTriangles = 0;
for (let j = 0; j < gh - 1; j++) {
  const row = Buffer.alloc(stride / 4);
  for (let k = 0; k < stride; k++) {
    const i = j * stride + k;
    const list = land.get(i);
    const code = !list ? 0 : list.length === 2 && faces[i] === 9 ? 1 : list.length === 2 && faces[i] === 6 ? 2 : 3;
    if (code === 3) {
      banks.push('    "' + i + '": "' + bankCell(i, list) + '"');
      bankTriangles += list.length;
    }
    totals[code]++;
    row[k >> 2] |= code << (2 * (k & 3));
  }
  rows.push('    "' + row.toString('base64') + '"');
}
console.log({ totals, bankTriangles });
const fields = [`  "gx0": ${gx0}`, `  "gn0": ${gn0}`, `  "gw": ${gw}`, `  "gh": ${gh}`, `  "cell": ${cell}`];
const text = [
  '{',
  ...fields.map((line) => line + ','),
  '  "rows": [',
  rows.join(',\n'),
  '  ],',
  '  "banks": {',
  banks.join(',\n'),
  '  }',
  '}',
  '',
].join('\n');
const out = new URL('../../../shared/leuvenTerrain.json', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== text) throw Error('Rebuild the terrain diagonals for this set of tiles');
} else writeFileSync(out, text);
