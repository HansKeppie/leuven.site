// From the repository root with the pinned city installed:
// .geo/venv-world/bin/python cities/leuven/bake/water_crossings.py | node --import tsx cities/leuven/bake/bridge-survey.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const { banks, cells } = JSON.parse(readFileSync(0, 'utf8'));
const water = new Set(cells);
const spans = [];
const { tiles } = JSON.parse(readFileSync(join(tilesDir(), 'meta.json'), 'utf8'));
for (const [tx, ty] of tiles.g) {
  const packed = gunzipSync(readFileSync(join(tilesDir(), 'g', tx + '_' + ty + '.bin.gz')));
  const {
    s: { sp: p, sa: a },
  } = decodeTile(Uint8Array.from(packed).buffer);
  if (!p) continue;
  function centre(i) {
    return [1000 * tx + 500 + (p[4 * i] + p[4 * i + 4]) / 32, -1000 * ty - 500 + (p[4 * i + 2] + p[4 * i + 6]) / 32];
  }
  for (let i = 0; i < p.length / 4; i++) {
    const m = a[i * 4];
    if (![17, 28, 29, 30, 31, 32, 39].includes(m) || a[4 * i + 1] !== 0 || p[i * 4 + 3] !== 0) continue;
    let j = i;
    while (a[4 * (j + 2)] === m && a[4 * (j + 2) + 1] === 0 && p[(j + 2) * 4 + 3] > p[j * 4 + 3]) j += 2;
    if (j === i) continue;
    const count = (j - i) / 2 + 1;
    const start = centre(i),
      end = centre(j);
    const match = banks.find(([, x, z, u, v]) => Math.hypot(start[0] - x, start[1] - z, end[0] - u, end[1] - v) < 0.08);
    // Each road is preceded by a pavement, two sides and an underside.
    const left = [1000 * tx + 500 + p[4 * i] / 16, -1000 * ty - 500 + p[4 * i + 2] / 16, p[4 * i + 1] / 16];
    spans.push({
      start,
      end,
      next: centre(i + 2),
      previous: centre(j - 2),
      left,
      count,
      m,
      foot: a[4 * (i - 8 * count)] === 27,
      soil: Boolean(match?.[5] && m <= 29 && count <= 5),
      name: match?.[0],
    });
  }
}
function adjoining(p, q) {
  return Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.17;
}
const wet = spans.filter((s) => s.name !== undefined);
// Vaartstraat and the three Sportkot crossings already have individually
// fitted landings. Two use separate parallel decks.
const bespoke = [
  [128.72, -795.47],
  [136.6, -795.3],
  [128.8, -804.0],
  [-510.75, 1115],
  [-456.31, 1137.69],
  [-475.25, 1120.19],
  [-429.63, 1178.63],
];
const { grid, bits } = cityGrid(
  Uint8Array.from(gunzipSync(readFileSync('cities/leuven/static/game/leuven.bin.gz'))).buffer,
);
const nav = new WalkGrid(grid, bits);
const paths = [];
function crossingPath([x, z], [a, b], length, name) {
  if (!length) return;
  // Water cells can straddle the join. Keep a narrow, continuous route
  // on the first metres of the new ramp without widening the bank mask.
  const norm = Math.hypot(x - a, z - b);
  const c = (x - a) / norm,
    s = (z - b) / norm;
  // The pond cuts the walking grid half a metre before the final
  // cross-section and continues under the whole southern approach.
  if (adjoining([x, z], [2771.53125, 2309.09375])) {
    const centre = [x - 0.5 * c, z - 0.5 * s, c, s].map((v) => +v.toFixed(5));
    paths.push('  [' + [...centre, 6.5].join(', ') + '], // ' + name);
    return;
  }
  const reach = Math.min(3, length - 0.25);
  let gap = false;
  for (let d = -0.5; d <= reach; d += 0.05) {
    const sample = { x: x + d * c, z: z + d * s };
    const index = nav.index(sample);
    if (!nav.groundOpen(index)) {
      if (!water.has(index)) return;
      gap = true;
      continue;
    }
    if (!gap) continue;
    paths.push('  [' + [x, z, +c.toFixed(5), +s.toFixed(5), +(d + 0.32).toFixed(2)].join(', ') + '], // ' + name);
    break;
  }
}
let entries = [],
  other = [];
for (const span of wet) {
  const { start, end, count, m, foot, name } = span;
  const mid = [(start[0] + end[0]) * 0.5, (start[1] + end[1]) * 0.5];
  if (bespoke.some((p) => adjoining(p, start) || adjoining(p, mid))) {
    other.push(start);
    continue;
  }
  function length(p) {
    // Extend the short path approaches until they meet the adjoining
    // raised pavement at Amerikalaan, Halfmaartstraat and Kesselstraat.
    if (adjoining(p, [-156.44, -106.69])) return 9.5;
    if (adjoining(p, [-39.19, -509.09])) return 10;
    if (adjoining(p, [679.53, -1298.25])) return 12;
    // Two footbridges meet a narrow strip between ponds. Keep the
    // eastern toe short of the next pond and carry the other onto land.
    if (adjoining(p, [2769.1875, 2327.4375])) return 5;
    if (adjoining(p, [2771.53125, 2309.09375])) return 7.5;
    // At Langestaart the path crosses a second span 2.4 m later.
    if (adjoining(p, [-2039.03, 2366.5])) return 2.5;
    if (spans.some((s) => s !== span && (adjoining(s.start, p) || adjoining(s.end, p)))) return 0;
    return m === 32 ? 10 : m === 31 ? 8 : m === 30 ? 7.5 : 6;
  }
  crossingPath(start, span.next, length(start), name);
  crossingPath(end, span.previous, length(end), name);
  entries.push(
    '  [' +
      [...span.left, count, Number(foot), length(start), length(end), ...(span.soil ? [1] : [])].join(', ') +
      '], // ' +
      name,
  );
}
console.log(spans.length, 'ribbons,', wet.length, 'water crossings,', other.length, 'custom', other);
if (other.length !== bespoke.length) throw Error('Survey changed around the custom bridges');
writeFileSync(
  'shared/bridgeSurvey.ts',
  [
    '// Generated by cities/leuven/bake/bridge-survey.mjs from the Leuven road and water layers.',
    '// First road corner x, z, y (metres), station count, separate pavement and approach lengths at both banks.',
    '// A zero length meets another span. A final 1 identifies a short deck over solid ground.',
    'export const bridgeSurvey: number[][] = [',
    ...entries,
    '];',
    '',
    '// Centre, outward unit vector and extent of the route over a blocked bank cell.',
    'export const bankPaths: number[][] = [',
    ...paths,
    '];',
    '',
  ].join('\n'),
);
