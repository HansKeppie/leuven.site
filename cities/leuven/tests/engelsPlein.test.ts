import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { approachTile, leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  engelsPoint as at,
  engelsLocal,
  engelsFixtures,
  engelsCeiling,
  engelsRoof,
  engelsTile,
  supports,
  viaductGrade,
} from '../../../shared/engelsPlein.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain, SurfaceTriangles } from '../../../shared/streetGround.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { playableGrid } from './playableGrid.ts';

const assets = 'cities/leuven/static/game/';
it('matches the 15 column centres, leaves gaps between the portals and supports both crossheads and beams', async () => {
  const data = readFileSync(assets + 'EngelsPlein.glb');
  const model = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  const mesh = model.scene.getObjectByName('Viaduct') as Mesh;
  mesh.material = new MeshBasicMaterial({ side: DoubleSide });
  const grid = playableGrid();
  expect(supports).toHaveLength(15);
  for (const [u, v] of supports) {
    expect(grid.positionOpen(at(u, v))).toBe(false);
    const ray = new Raycaster(new Vector3(u - 3, 24, v + 0.24), new Vector3(1, 0, 0));
    const hits = ray.intersectObject(mesh);
    expect(hits[0].point.x - u).toBeCloseTo(Math.abs(v) > 4 ? -1.26 : -1.01, 2);
  }
  for (const d of [-0.54, 0, 0.54]) {
    expect(clearPath(grid, at(22 + d, 22), at(22 + d, -21))).toBe(true);
    expect(clearPath(grid, at(-62, 4.7 + d), at(83, 4.7 + d))).toBe(true);
  }
  const ceiling = (u: number, v: number) =>
    new Raycaster(new Vector3(u, 20, v), new Vector3(0, 1, 0)).intersectObject(mesh)[0]?.point.y;
  expect(ceiling(22, 0)).toBeUndefined();
  expect(ceiling(0, 0)).toBeCloseTo(viaductGrade(0) - 4.06);
  expect(ceiling(22, 1.19)).toBeCloseTo(viaductGrade(22) - 2.26, 2);
  for (const u of [-67, 0, 33.6, 67, 137.8]) {
    const p = at(u, 5);
    expect(engelsCeiling({ ...p, y: viaductGrade(u) - 4.1 })).toBe(true);
    expect(engelsCeiling({ ...p, y: 23 })).toBe(false);
    expect(engelsRoof(p.x, p.z)).toBeGreaterThan(viaductGrade(u) + 0.69);
  }
});

it('takes the full twelve-metre bus past each pier in both directions on line 2', () => {
  const sources: BusRoute[] = JSON.parse(readFileSync(assets + 'buses.json', 'utf8'));
  const routes = sources.filter((r) => r.line === '2').map(streetRoute);
  expect(routes).toHaveLength(2);
  const posts = engelsFixtures();
  for (const route of routes) {
    const path = new Path(route.points);
    const end = route.stops.at(-1)![1] === 'Engels Plein';
    let minimum = Infinity;
    for (let i = 0; i <= (end ? 9000 : 3600); i++) {
      const { x, z, heading: h } = new BusTrip(route, path, end ? path.length - i * 0.05 : i * 0.05).position;
      const c = Math.cos(h),
        s = Math.sin(h);
      for (const post of posts) {
        const dx = x - post.x,
          dz = z - post.z;
        const length = Math.abs(dx * s + dz * c),
          width = Math.abs(dx * c - dz * s);
        minimum = Math.min(minimum, Math.hypot(Math.max(0, length - 6.1), Math.max(0, width - 1.32)) - post.radius);
      }
    }
    expect(minimum).toBeGreaterThan(0.075);
    expect(minimum).toBeLessThan(1);
  }
});

it.runIf(tilesCity() === 'leuven')(
  'holds street traffic below the ring and keeps the separate lane surfaces aligned with the visible tile',
  () => {
    const dir = tilesDir();
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
    const ground = (x: number, z: number) => sampleStreetTerrain(meta, heights, x, z);
    const floor = readStreetGround(dir);
    const { s } = decodeTile(read('g/0_0'));
    const source = engelsTile(s);
    approachTile(s, 500, -500, ground, source);
    const mesh = new TrafficTile(500, -500, s),
      upper: number[] = [];
    leuvenDecks(new Float32Array(read('bridge-decks')), ground, upper);
    const road = new SurfaceTriangles(Float32Array.from(upper));
    let error = 0,
      gradeError = 0,
      walkError = 0;
    for (let i = -720; i <= 1400; i++) {
      const u = i / 10;
      for (const v of [-11.6, -7, -2.5, 4.7, 8, 11.63]) {
        const { x, z } = at(u, v);
        const y = road.elevation(x, z)!;
        error = Math.max(error, Math.abs(y - mesh.elevation(x, z, true)!));
        gradeError = Math.max(gradeError, Math.abs(y - viaductGrade(u) + (Math.abs(v) > 11 ? 0.125 : 0)));
        walkError = Math.max(walkError, Math.abs(floor(x, z) - ground(x, z)));
      }
    }
    expect(error).toBeLessThan(0.0001);
    expect(gradeError).toBeLessThan(0.04);
    expect(walkError).toBeLessThan(0.001);
    // Include the kerbs added at runtime. They must rise with the road.
    let edges = 0;
    for (let k = source.length; k < s.sp.length; k += 4) {
      const { u, v } = engelsLocal(500 + s.sp[k] / 16, -500 + s.sp[k + 2] / 16);
      if (Math.abs(u) > 100 || Math.abs(v) > 13) continue;
      edges++;
      if (s.sp[k + 1] / 16 < viaductGrade(u) - 1.4) throw Error('Detached kerb at ' + [u, v]);
    }
    expect(edges).toBeGreaterThan(300);
  },
);
