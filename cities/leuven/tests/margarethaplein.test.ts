import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Mesh } from 'three';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  margarethaPoint as point,
  margarethaFixtures,
  freedomTree,
  margarethaSeats,
  platformSeats,
  waitingAtShelter,
  screen,
  onChoirPath,
} from '../../../shared/margarethaplein.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const nav = playableGrid();
it('keeps both pavements, the route around the tree and the gap in the wind screens open', () => {
  for (const path of [
    [
      [-23, 2.1],
      [12, 2.1],
      [20, 3.2],
      [32, 5.3],
      [44, 8.35],
      [54, 11],
    ],
    [
      [45, 16.98],
      [37, 16.98],
      [32, 15.92],
      [26, 15.8],
      [-18, 15.8],
      [-26, 16.8],
    ],
    [
      [-22, -1.7],
      [-19.8, -5.5],
      [-13, -5.7],
      [-11, 1.88],
    ],
    [
      [0, 2.08],
      [0, -3.3],
    ],
  ]) {
    for (const delta of [-0.49, 0, 0.49]) {
      const points = path.map(([u, d]) => point(u, d + delta));
      for (const [i, q] of points.slice(1).entries())
        expect(clearPath(nav, points[i], q) && clearPath(nav, q, points[i])).toBe(true);
    }
  }
  expect(readStreetLayouts('cities/leuven/static').living?.some(([kind, x, z]) => onChoirPath(kind, x, z))).toBe(false);
  for (const p of [freedomTree, ...margarethaSeats, ...platformSeats, ...waitingAtShelter]) expect(nav.positionOpen(p)).toBe(false);
  for (const u of [-10, -6, -2, 2, 6, 10]) expect(nav.positionOpen(point(u, screen(u)))).toBe(false);
});

it('keeps all three inbound lines clear of the furniture at platform B and lets passengers walk away', () => {
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const fixtures = margarethaFixtures();
  const lines = [];
  for (const route of routes.map(streetRoute)) {
    const path = new Path(route.points);
    for (const [stop, name] of route.stops) {
      if (name !== 'Rector De Somerplein perron B') continue;
      lines.push(route.line);
      const trip = new BusTrip(route, path, stop);
      const p = trip.exit((q) => nav.positionOpen(q));
      expect(clearPath(nav, p, point(-6, 2.1))).toBe(true);
      let nearest = Infinity;
      for (let d = stop - 53; d < stop + 40; d += 0.3) {
        const q = path.at(d, 1.42);
        for (const f of fixtures) nearest = Math.min(nearest, Math.hypot(f.x - q.x, f.z - q.z) - f.radius);
      }
      expect(nearest).toBeGreaterThan(4.5);
    }
  }
  expect(lines.sort()).toEqual(['1', '3', '4a']);
});
it('keeps the steel, panes and platform lettering out of the bus lane', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Margarethaplein.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [22.566, 4.711, 4.818],
    tolerance: 0.012,
    parts: { Luifel: 1, Perron_B: 1, Windscherm: 1 },
  });
  for (const o of scene.children) {
    if (!(o instanceof Mesh)) continue;
    const pos = o.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      if (pos.getZ(i) >= 3.6 + 0.06 * u) throw Error('Canopy hangs over the bus lane');
    }
  }
});
const trees = join(tilesDir(), 't/0_0.bin.gz');
it.runIf(tilesCity() === 'leuven' && existsSync(trees))(
  'centres the bank of seats around the existing Vrijheidsboom',
  () => {
    const data = decodeTile(Uint8Array.from(gunzipSync(readFileSync(trees))).buffer).s.t as Int16Array;
    let found = 0;
    for (let i = 0; i < data.length; i += 4) {
      const x = 500 + data[i] / 16,
        z = -500 + data[i + 2] / 16;
      if (Math.hypot(x - freedomTree.x, z - freedomTree.z) < 0.1) found++;
    }
    expect(found).toBe(1);
  },
);

it('keeps the full bus body clear of both walks through the Diestsestraat turn in both directions', () => {
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const sides = [
    [
      [32, 5.3],
      [44, 8.35],
      [54, 11],
    ],
    [
      [45, 16.98],
      [37, 16.98],
      [32, 15.92],
    ],
  ];
  const samples = sides.flatMap((path) =>
    path.slice(1).flatMap(([u, d], i) => {
      const [a, b] = path[i];
      return Array.from({ length: 41 }, (_, j) => point(a + ((u - a) * j) / 40, b + ((d - b) * j) / 40));
    }),
  );
  let checked = 0;
  for (const source of routes) {
    if (!source.points.some(([x, z]) => x === 90.16 && z === 22.14)) continue;
    const route = streetRoute(source),
      path = new Path(route.points);
    const bend = route.points.findIndex(([x, z]) => Math.hypot(x - 90, z - 23) < 3);
    expect(bend).toBeGreaterThan(0);
    const centre = path.distances[bend];
    for (let d = centre - 25; d < centre + 20; d += 0.3) {
      const trip = new BusTrip(route, path, d);
      if (samples.some((p) => trip.covers(p, 0.78))) throw Error('Bus cuts into footway on ' + route.destination);
    }
    const original = new Path(source.points);
    for (const [i, [stop, name]] of route.stops.entries()) {
      if (!name.startsWith('Rector De Somerplein')) continue;
      const p = path.at(stop),
        q = original.at(source.stops[i][0]);
      expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.02);
    }
    checked++;
  }
  expect(checked).toBe(6);
});
