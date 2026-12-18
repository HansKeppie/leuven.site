import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { approachTile, leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { motorwayPoint, nearWestBridge, rennesBearing, rennesPoint, westBridgeTile } from '../../../shared/rennes.ts';
import { sampleStreetTerrain, SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeHeight, decodeTile } from '../../../shared/tileCodec.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { roadMesh, terrainMesh } from './roadMesh.ts';

type Point = { x: number; z: number };
type Segment = { a: Point; b: Point; ring: boolean };
type Sample = { contact: number; road: number | undefined; paint?: number; soil?: number };
type Probe = (x: number, z: number, ring: boolean) => Sample;
const limit = 0.12;

// Sweep both tyre paths and the centre at 10 cm intervals. A change of
// level between roads is legitimate, a change along a tyre path is not.
export function scanApproach({ a, b, ring }: Segment, probe: Probe) {
  const yaw = Math.atan2(a.x - b.x, a.z - b.z);
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const count = Math.max(1, Math.ceil(length / 0.1));
  const faults: { x: number; z: number; issue: string; error: number; link: string }[] = [];
  let samples = 0,
    painted = 0;
  let peak = 0;
  for (const offset of [-0.8, 0, 0.8]) {
    let last: Sample | undefined;
    let active = false;
    for (let i = 0; i <= count; i++) {
      const x = a.x + ((b.x - a.x) * i) / count + offset * Math.cos(yaw);
      const z = a.z + ((b.z - a.z) * i) / count - offset * Math.sin(yaw);
      const q = probe(x, z, ring);
      samples++;
      if (q.paint !== undefined) painted++;
      // The road paint is clipped against the ground mesh only. The
      // solid upper carriageway and its collision surface travel together.
      const checks = {
        'wheel vs road': Math.abs(q.contact - (q.road ?? Infinity)),
        'paint vs soil': q.paint === undefined ? 0 : Math.abs(q.paint - (q.soil ?? Infinity)),
        'wheel step': last ? Math.abs(q.contact - last.contact) : 0,
        'road step': last ? Math.abs((q.road ?? Infinity) - (last.road ?? 0)) : 0,
      };
      const [issue, error] = Object.entries(checks).reduce((a, b) => (a[1] >= b[1] ? a : b));
      peak = Math.max(peak, error);
      if (!(error <= limit) && !active) {
        const position = [x, z, yaw].map((v) => v.toFixed(5)).join(',');
        faults.push({
          x,
          z,
          issue,
          error,
          link: `https://leuven.site/?roam=${position}&camera=first&pitch=-0.42&light=day`,
        });
      }
      active = !(error <= limit);
      last = q;
    }
  }
  return { samples, painted, peak, faults };
}

// Rank the original lane segments by the drop in the bare terrain. A
// bad bridge fit must not be able to remove itself from the sample.
export function approachSurvey() {
  const dir = tilesDir();
  const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
  const ground = (x: number, z: number) => sampleStreetTerrain(meta, heights, x, z);
  const walk = readStreetGround(dir);
  const upper: number[] = [];
  leuvenDecks(new Float32Array(read('bridge-decks')), ground, upper);
  const top = new SurfaceTriangles(Float32Array.from(upper));
  const soil = terrainMesh();
  // The tile that owns a ribbon may differ from the one under a tyre
  // near a seam. Read both on demand, in the same frame as the renderer.
  const tiles = new Map<string, { drawn: TrafficTile; paint: SurfaceTriangles }>();
  function load(tx: number, ty: number) {
    const key = tx + '_' + ty;
    const cached = tiles.get(key);
    if (cached) return cached;
    const cx = 1000 * tx + 500,
      cz = -1000 * ty - 500;
    const { s } = decodeTile(read('g/' + key));
    const paint = roadMesh([cx], [cz], false, drapeOverlay);
    Object.assign(s, drapeOverlay(s));
    if (s.sp) approachTile(s, cx, cz, ground);
    if (tx === -2 && ty === 0) westBridgeTile(s, ground);
    const tile = { drawn: new TrafficTile(cx, cz, s), paint };
    tiles.set(key, tile);
    return tile;
  }
  const probe: Probe = (x, z, ring) => {
    const { drawn, paint } = load(Math.floor(x / 1000), Math.floor(-z / 1000));
    const deck = ring ? top.elevation(x, z) : undefined;
    const contact = deck === undefined ? walk(x, z) : Math.max(ground(x, z), deck);
    const road = drawn.elevation(x, z, ring || !nearWestBridge(x, z));
    return { contact, road, soil: soil(x, z), paint: paint.elevation(x, z) };
  };
  const results = [];
  for (const [tx, ty] of [
    [-2, 0],
    [-2, -1],
    [-3, -1],
  ]) {
    const { cx, cz, segments } = load(tx, ty).drawn;
    const candidates = [];
    for (let i = 0; i < segments.length; i += 10) {
      const [x, , z, u, , v, m, width, , deck] = segments.subarray(i, i + 10);
      const len = Math.hypot(x - u, z - v);
      if (len < 3 || width < 4 || deck || m === 17) continue;
      const a = { x: cx + x, z: cz + z },
        b = { x: cx + u, z: cz + v };
      const slope = Math.abs(ground(a.x, a.z) - ground(b.x, b.z)) / len;
      const ring = nearWestBridge(a.x, a.z) && Math.abs(Math.cos(Math.atan2(x - u, z - v) - rennesBearing)) > 0.9;
      candidates.push({ a, b, slope, ring });
    }
    const selected: Segment[] = candidates.sort((a, b) => b.slope - a.slope).slice(0, 12);
    if (tx === -2 && ty === 0) {
      selected.push(
        { a: motorwayPoint(-62, 5.7), b: motorwayPoint(62, 5.7), ring: true },
        { a: motorwayPoint(62, -5.7), b: motorwayPoint(-62, -5.7), ring: true },
        ...[6.1, -7.42, 17.57, -16.88].map((u) => ({
          a: motorwayPoint(u - 2.7, -25),
          b: motorwayPoint(u + 2.7, 25),
          ring: false,
        })),
        { a: rennesPoint(-42, 4), b: rennesPoint(42, 4), ring: true },
        { a: rennesPoint(42, -4), b: rennesPoint(-42, -4), ring: true },
        { a: rennesPoint(1.7, 30), b: rennesPoint(-2.26, -30), ring: false },
      );
    }
    for (const segment of selected) results.push(scanApproach(segment, probe));
  }
  return {
    routes: results.length,
    samples: results.reduce((a, b) => a + b.samples, 0),
    painted: results.reduce((a, b) => a + b.painted, 0),
    peak: Math.max(...results.map((r) => r.peak)),
    faults: results.flatMap((r) => r.faults),
  };
}
