import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { SurfaceTriangles, sampleStreetTerrain } from '../../../shared/streetGround.ts';
import { decodeHeight, decodeTile } from '../../../shared/tileCodec.ts';
import { approachTile, leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { wilseleTile } from '../../../shared/wilsele.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { terrainMesh } from './roadMesh.ts';
import { districts, terrainSurvey } from './terrainSurvey.ts';

function report(file, rows) {
  const csv = rows.map((row) => row.join(',')).join('\n') + '\n';
  const path = new URL('../' + file, import.meta.url);
  if (!process.argv.includes('--check')) writeFileSync(path, csv);
  else if (readFileSync(path, 'utf8') !== csv) throw Error('Survey changed in ' + file);
}

const check = terrainSurvey();
const tiles = [['District', 'Tile_X', 'Tile_N', 'Regular_cells', 'Cut_cells', 'Cut_faces', 'Covered_faces', 'Walking_overrides',
  'Shore_probes', 'Open_water_probes', 'Seam_probes', 'Boundary_pairs', 'Bilinear_max_mm',
  'Regular_max_mm', 'Cut_max_mm', 'Shore_max_mm', 'Water_max_mm', 'Seam_max_mm', 'Boundary_max_mm']];
for (const district of districts) {
  const rows = check(district);
  for (const r of rows) {
    const errors = [r.land, r.irregular, r.shoreError, r.waterError, r.seamError, r.borderError];
    if (!errors.every((e) => e < 0.0001)) throw Error('Height mismatch in ' + r.tx + '_' + r.ty);
    tiles.push([district, r.tx, r.ty, r.regular, r.cut, r.faces, r.overlaps, r.overrides, r.shore, r.water, r.seams, r.border,
      ...[r.original, ...errors].map((e) => (1000 * e).toFixed(4))]);
  }
  console.log(district, rows.length, 'tiles checked');
}
report('terrain-coverage.csv', tiles);

// A source road over open water may be clipped away when the overlay is
// draped. Record the missing surface instead of accepting a fallback as proof.
const dir = tilesDir();
const read = (file) => Uint8Array.from(gunzipSync(readFileSync(join(dir, file + '.bin.gz')))).buffer;
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
const terrain = (x, z) => sampleStreetTerrain(meta, heights, x, z);
const upper = [];
const decks = new SurfaceTriangles(leuvenDecks(new Float32Array(read('bridge-decks')), terrain, upper));
const ring = new SurfaceTriangles(Float32Array.from(upper));
const source = JSON.parse(readFileSync(new URL('../static/game/buses.json', import.meta.url), 'utf8'));
const ground = terrainMesh();
const gaps = [['Line', 'Destination', 'Route_m', 'X', 'Z', 'Raw_road_m', 'Drawn_road_m', 'Water_m']];
const crossings = new Map();
let dry = 0, deck = 0, high = 0;
for (const route of source.map(streetRoute)) {
  const path = new Path(route.points);
  for (let d = 0; d <= path.length; d++) {
    const { x, z } = path.at(d, 1.42);
    if (ground(x, z) !== undefined) { dry++; continue; }
    if (ring.elevation(x, z) !== undefined) { high++; continue; }
    if (decks.elevation(x, z) !== undefined) { deck++; continue; }
    const tx = Math.floor(x / meta.tile), ty = Math.floor(-z / meta.tile);
    const key = tx + '_' + ty;
    if (!crossings.has(key)) {
      const { s } = decodeTile(read('g/' + key));
      const cx = (tx + 0.5) * meta.tile, cz = -(ty + 0.5) * meta.tile;
      approachTile(s, cx, cz, terrain);
      if (tx === 1 && ty === 3) wilseleTile(s);
      const points = [];
      for (const i of s.wi ?? []) points.push(cx + s.wp[i * 4] / 16, cz + s.wp[i * 4 + 2] / 16, s.wp[i * 4 + 1] / 16);
      crossings.set(key, {
        raw: new TrafficTile(cx, cz, s),
        drawn: new TrafficTile(cx, cz, { ...s, ...drapeOverlay(s) }),
        water: new SurfaceTriangles(Float32Array.from(points)),
      });
    }
    const { raw, drawn, water } = crossings.get(key);
    const height = (mesh) => mesh.elevation(x, z, true)?.toFixed(4) ?? 'missing';
    gaps.push([route.line, route.destination, d, x.toFixed(4), z.toFixed(4), height(raw), height(drawn), height(water)]);
  }
}
report('terrain-gaps.csv', gaps);
console.log({ dry, deck, high, unverified: gaps.length - 1 });
