import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group, Mesh, MeshBasicMaterial } from 'three';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { rectorScreen, storefrontPoint as point, type StreetDetails } from '../../../shared/streetDetails.ts';
import { clearPath } from '../../../shared/game.ts';
import { entranceChannels, leuvenPaving } from '../../../web/src/game/leuvenPaving.ts';
import { northAwnings } from '../../../web/src/game/leuvenMarketFronts.ts';
import { oudeMarktWay } from '../../../web/src/game/squareWalks.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const details: StreetDetails = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
const front = (id: string) => details.centralStorefronts!.find((s) => s.id === id)!;
const rector = front('rector');

it('widens both channels around the corner and keeps the central walk open past the pump', () => {
  const [west, east] = entranceChannels;
  expect(east[0][0] - west[0][0]).toBeCloseTo(3.35);
  function at(line: number[][], z: number) {
    const i = line.findIndex((p) => p[1] >= z),
      [x1, z1] = line[i - 1],
      [x2, z2] = line[i];
    return x1 + ((x2 - x1) * (z - z1)) / (z2 - z1);
  }
  expect(at(east, 132) - at(west, 132)).toBeGreaterThan(7);
  for (const line of [
    ...entranceChannels,
    [
      [-23.4, 103],
      [-29.2, 116],
      [-34, 121],
      [-40, 127],
      [-41.2, 131],
      [-43, 137],
    ],
  ]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i];
      expect(clearPath(nav, { x, z }, { x: u, z: v })).toBe(true);
    }
  }
});

it('regrades the channel stones, inlets and covers when a terrain tile arrives', () => {
  let offset = 0;
  const parent = new Group(),
    material = new MeshBasicMaterial(),
    floor = (x: number, z: number) => offset + x * 0.02 - z * 0.03;
  const paving = leuvenPaving(parent, floor, material);
  const positions = (parent.getObjectByName('Leuven · stone channels') as Mesh).geometry.getAttribute('position');
  for (offset of [0, 28]) {
    paving.regrade();
    const levels = new Set<number>();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i);
      if (x < -55 || x > -18 || z < 90 || z > 145) continue;
      levels.add(Math.round((positions.getY(i) - floor(x, z)) * 1000));
    }
    expect([...levels].sort()).toEqual([32, 35, 38, 41]);
  }
  paving.dispose();
  material.dispose();
});

it('blocks the benches and both windbreaks but leaves the aisle open from Ambiorix through De Rector', () => {
  const { start, end, inset } = rectorScreen;
  for (const side of [-1, 1])
    for (const d of [start, (start + end) / 2, end])
      expect(nav.positionOpen(point(rector, side * (rector.width / 2 - inset), d))).toBe(false);
  for (const bay of [-1, 0, 1])
    expect(nav.positionOpen(point(rector, ((bay - 0.14) * (rector.width - 0.05)) / 3, 0.76))).toBe(false);
  expect(clearPath(nav, point(rector, -10.6, 1.58), point(rector, 6.6, 1.58))).toBe(true);
});

it.runIf(tilesCity() === 'leuven')(
  'covers the first tables, leaves the parasols free and clears the rising pavement',
  () => {
    const floor = readStreetGround(tilesDir());
    for (const key of ['rector', 'ambiorix'] as const) {
      const shop = front(key),
        { front: depth, edge } = northAwnings[key];
      const base = point(shop, 0, 0.5);
      for (const [, d, parasol] of shop.terrace!.tables) {
        if (parasol) expect(depth + 0.06).toBeLessThan(d - 1.5);
        if (d < 3) expect(depth).toBeGreaterThan(d + 0.34);
      }
      for (const side of [-0.5, 0, 0.5]) {
        const p = point(shop, side * shop.width, depth);
        expect(floor(base.x, base.z) + edge - 0.228 - floor(p.x, p.z)).toBeGreaterThan(2.3);
      }
    }
  },
);

it('routes cyclists past the north terrace in either direction and keeps them out of the window aisle', () => {
  const roads: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  const ways = roads
    .filter(([mode, , name]) => mode === 'plaza' && name === 'Oude Markt')
    .map((r) => oudeMarktWay(r[3]))
    .filter((way) => way !== undefined);
  const southern = roads.find(([, , name, points]) => name === 'Oude Markt' && points.at(-1)![1] > 260)!;
  expect(oudeMarktWay(southern[3])).toBeUndefined();
  expect(ways.map((w) => w.mode).sort()).toEqual(['path', 'plaza']);
  const { path } = ways.find((w) => w.mode === 'plaza')!;
  for (let d = 0; d < path.length; d += 0.1)
    for (const side of [-0.95, -0.64, 0, 0.64, 0.95]) {
      const p = path.at(d, side);
      if (p.z < 160 && !nav.positionOpen(p)) throw Error(JSON.stringify(p));
    }
});
