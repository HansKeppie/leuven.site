/** Match mapped hospitality venues to market-facing walls of the rendered buildings. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { correctSurveyedRoofs } from '../../../shared/surveyedRoofs.ts';
import { surveyedRoofRanges } from '../../../shared/surveyedEaves.ts';

type Point = [number, number];
type Venue = [number, number, string, number];
const [city, nodes, output] = process.argv.slice(2);
const markets: [string, Point[]][] = JSON.parse(
  readFileSync(join(city, 'street-names.json'), 'utf8'),
).squares.filter(([name]: [string]) => ['Oude Markt', 'Grote Markt'].includes(name));
const venues: Venue[] = JSON.parse(readFileSync(nodes, 'utf8'));
type Wall = {
  a: Point;
  b: Point;
  width: number;
  nx: number;
  nz: number;
  style: number;
  base: number;
  eaves: Point[];
  tint: number;
};
const walls: Wall[] = [];
function inside([x, z]: Point, ring: Point[]) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i],
      [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) yes = !yes;
  }
  return yes;
}
const tileNames = new Set<string>();
for (const [, ring] of markets)
  for (const [x, z] of ring) {
    for (const dx of [-20, 20])
      for (const dz of [-20, 20])
        tileNames.add(Math.floor((x + dx) / 1000) + '_' + Math.floor(-(z + dz) / 1000));
  }
for (const key of tileNames) {
  const [tx, ty] = key.split('_').map(Number);
  const bytes = gunzipSync(readFileSync(join(city, 'b', key + '.bin.gz')));
  const { s } = decodeTile(Uint8Array.from(bytes).buffer);
  // Match venues on the original frontage outlines. The corrected mesh keeps
  // each building's vertex range but may combine or subdivide its wall edges.
  const corrected = {...s, p: s.p.slice(), i: s.i};
  const edgesByVertex = new Map<number, [number, number][]>();
  for (const {end, border} of surveyedRoofRanges(s.p, s.a)) {
    const edges: [number, number][] = [];
    for (let j = end; j < end + 2 * border; j++) edgesByVertex.set(j, edges);
  }
  correctSurveyedRoofs(corrected);
  for (let i = 0; i < corrected.i.length; i += 3) {
    const a = corrected.i[i], b = corrected.i[i + 1], c = corrected.i[i + 2];
    // Both the surveyed and fitted wall quads put the top edge in slots 1 and 2.
    if (corrected.p[a*4+3] < 0 && corrected.p[b*4+3] > 0 && corrected.p[c*4+3] > 0)
      edgesByVertex.get(a)?.push([b, c]);
  }
  const pt = (i: number): Point => [
    tx * 1000 + 500 + s.p[i * 4] / 16,
    -ty * 1000 - 500 + s.p[i * 4 + 2] / 16,
  ];
  // Every surveyed façade triangle has one or two vertices in its buried
  // skirt. Following the two-vertex edges by index keeps party walls separate.
  const next = new Map<number, number>();
  const eaveByBase = new Map<number, number>();
  for (let i = 0; i < s.i.length; i += 3) {
    const indices = [s.i[i], s.i[i + 1], s.i[i + 2]];
    const base = indices.filter((j) => s.p[j * 4 + 3] < -4);
    if (base.length !== 2) continue;
    const top = indices.find((j) => s.p[j * 4 + 3] > 32);
    if (top === undefined) continue;
    next.set(base[0], base[1]);
    for (const i of base) {
      if (s.p[i * 4] === s.p[top * 4] && s.p[i * 4 + 2] === s.p[top * 4 + 2]) {
        eaveByBase.set(i, s.p[top * 4 + 1] / 16);
      }
    }
  }
  while (next.size) {
    let v = next.keys().next().value!;
    const vertices: number[] = [];
    while (next.has(v)) {
      vertices.push(v);
      const following = next.get(v)!;
      next.delete(v);
      v = following;
    }
    if (vertices.length < 3) continue;
    const v0 = vertices[0];
    const base = s.p[v0 * 4 + 1] / 16 - s.p[v0 * 4 + 3] / 8;
    const outline = vertices.map(pt);
    // DHMV subdivides straight footprint edges to sample roof heights.
    // Quantization rounds these intermediate coordinates by up to 3 cm.
    const corners = vertices
      .map((_, i) => i)
      .filter((i) => {
        const [x, z] = outline[i];
        const [ax, az] = outline[(i + outline.length - 1) % outline.length],
          [bx, bz] = outline[(i + 1) % outline.length];
        const dot = (x - ax) * (bx - x) + (z - az) * (bz - z);
        return (
          dot <= 0 ||
          Math.abs((x - ax) * (bz - z) - (z - az) * (bx - x)) > 0.105 * Math.hypot(bx - ax, bz - az)
        );
      });
    for (let i = 0; i < corners.length; i++) {
      const first = corners[i],
        last = corners[(i + 1) % corners.length];
      let a = outline[first],
        b = outline[last];
      const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (width < 3.25 || width > 30) continue;
      let nx = (a[1] - b[1]) / width,
        nz = (b[0] - a[0]) / width;
      const x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2;
      if (Math.abs(x) > 200 || z < -100 || z > 320) continue;
      const toward = (sign: number) =>
        markets.some(
          ([, ring]) =>
            inside([x + nx * sign * 4, z + nz * sign * 4], ring) ||
            inside([x + nx * sign * 7, z + nz * sign * 7], ring),
        );
      const front = toward(1),
        back = toward(-1);
      if (front === back) continue;
      if (!front) {
        [a, b] = [b, a];
        nx = -nx;
        nz = -nz;
      }
      // Keep the full DHMV edge profile so projecting details stop at a sloping
      // eave or gable. Positions along each wall are metres from the left end.
      const eaves: Point[] = [];
      for (let j = first; ; j = (j + 1) % outline.length) {
        const roof = eaveByBase.get(vertices[j]);
        if (roof !== undefined)
          eaves.push([
            Math.round(Math.hypot(outline[j][0] - a[0], outline[j][1] - a[1]) * 1000) / 1000,
            roof - base,
          ]);
        if (j === last) break;
      }
      const projected: Point[][] = [];
      for (const edge of edgesByVertex.get(v0) ?? []) {
        const endpoints = edge.map(id => {
          const x = tx * 1000 + 500 + corrected.p[id * 4] / 16 - a[0];
          const z = -ty * 1000 - 500 + corrected.p[id * 4 + 2] / 16 - a[1];
          return {along: x*nz - z*nx, across: x*nx + z*nz, h: corrected.p[id * 4 + 1] / 16 - base};
        }).sort((a, b) => a.along - b.along);
        const [l, r] = endpoints;
        if (Math.max(Math.abs(l.across), Math.abs(r.across)) > .12 || r.along - l.along < .02) continue;
        const lo = Math.max(0, l.along), hi = Math.min(width, r.along);
        if (hi <= lo) continue;
        projected.push([lo, hi].map(u => [Math.round(u*1000)/1000, l.h + (r.h-l.h) * (u-l.along)/(r.along-l.along)]));
      }
      projected.sort((a, b) => a[0][0] - b[0][0]);
      // Keep both heights at a step. Only replace a frontage profile when the
      // corrected top edges cover its whole width within tile precision.
      if (projected.length && projected[0][0][0] < .12 && projected.at(-1)![1][0] > width - .12 &&
          projected.every((edge, i) => i === 0 || Math.abs(edge[0][0] - projected[i - 1][1][0]) < .12)) {
        eaves.length = 0;
        for (const edge of projected) for (const [u, h] of edge) {
          const height = Math.round(h * 10000) / 10000;
          const previous = eaves.at(-1);
          if (!previous || u !== previous[0] || height !== previous[1]) eaves.push([u, height]);
        }
      }
      eaves.sort((a, b) => a[0] - b[0]);
      walls.push({ a, b, width, nx, nz, eaves, base, style: s.a[v0 * 4], tint: s.a[v0 * 4 + 3] });
    }
  }
}
const candidates = [];
for (const [x, z, kind, id] of venues)
  for (const [index, w] of walls.entries()) {
    const dx = x - (w.a[0] + w.b[0]) / 2,
      dz = z - (w.a[1] + w.b[1]) / 2;
    const depth = dx * w.nx + dz * w.nz,
      along = Math.abs(dx * w.nz - dz * w.nx);
    if (depth > 2.5 || depth < -19 || along > w.width / 2 + 0.6) continue;
    candidates.push({ index, id, kind, x, z, score: Math.abs(depth) + along * 0.7 });
  }
const used = new Set<number>(),
  ids = new Set<number>();
type Facade = Pick<Wall, 'a' | 'b' | 'style' | 'tint' | 'eaves' | 'base'>;
const fronts: [number, number, number, number, string, number, Facade][] = [];
const installed: { x: number; z: number; nx: number; nz: number; width: number }[] = [];
for (const c of candidates.sort((a, b) => a.score - b.score || a.id - b.id)) {
  if (used.has(c.index) || ids.has(c.id)) continue;
  const { a, b, nx, nz, width, style, tint, eaves, base } = walls[c.index];
  // A single restaurant inside a large hotel occupies only a few bays.
  const span = Math.min(12, width);
  const margin = (width - span) / 2;
  const mx = (a[0] + b[0]) / 2,
    mz = (a[1] + b[1]) / 2;
  const shift = Math.min(margin, Math.max(-margin, (c.x - mx) * nz - (c.z - mz) * nx));
  const x = mx + shift * nz,
    z = mz - shift * nx;
  // Some courtyard covers and adjacent roofs contribute a second parallel
  // wall. Paint each physical frontage only once.
  const overlaps = installed.some((w) => {
    const dx = x - w.x,
      dz = z - w.z;
    return (
      nx * w.nx + nz * w.nz > 0.91 &&
      Math.abs(dx * nx + dz * nz) < 3 &&
      Math.abs(dx * nz - dz * nx) < (span + w.width) / 2 - 1
    );
  });
  if (overlaps) continue;
  used.add(c.index);
  ids.add(c.id);
  installed.push({ x, z, nx, nz, width: span });
  const round = (n: number) => Math.round(n * 1000) / 1000;
  fronts.push([
    round(x - (nz * span) / 2),
    round(z + (nx * span) / 2),
    round(x + (nz * span) / 2),
    round(z - (nx * span) / 2),
    c.kind,
    c.id,
    { a, b, style, tint, eaves, base },
  ]);
}
const venueCount = fronts.length;
// Control points sit on the DHMV street-facing edges. The inventory polygon
// of the Regavleugel (42151) and mapped address of no. 14 (206208) identify
// the two individual monuments. Other house openings are interpretations.
const easternFronts: [Point, string][] = [
  [[-56.3, 190.4], 'regavleugel'],
  [[-62.6, 205.3], 'dewit'],
  [[-65.0, 211.5], 'market-house'],
  [[-70.4, 225.3], 'market-house'],
  [[-91.2, 266.9], 'market-house'],
  [[-35.3, 141.7], 'market-house'],
  [[-37.3, 145.4], 'market-house'],
  [[-24.6, 121.4], 'market-house'],
];
for (const [[cx, cz], kind] of easternFronts) {
  const index = walls.findIndex(({ a, b, nx }) =>
    nx < -0.8 && Math.hypot((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz) < 1,
  );
  if (index < 0 || used.has(index)) continue;
  const { a, b, style, tint, eaves, base } = walls[index];
  // Negative identifiers keep these architecture-only records separate from OSM venues.
  fronts.push([...a, ...b, kind, -Math.round(cz * 10), { a, b, style, tint, eaves, base }]);
}
if (!fronts.length) throw Error('Could not locate any market shopfronts');
writeFileSync(output, JSON.stringify(fronts) + '\n');
console.log(venueCount + ' mapped venues and ' + (fronts.length - venueCount) + ' eastern market façades');
