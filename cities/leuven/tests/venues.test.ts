import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import {
  venues,
  doorstep,
  interiorAccess,
  shopWalk,
  nearVenue,
  localPos,
  shopWorld,
  counterFront,
} from '../../../web/src/game/venues.ts';
import { MAX_SHOP_ROOMS } from '../../../web/src/engine/env.ts';

const dir = 'cities/leuven/static';
const asset = (file: string) => readFileSync(dir + '/game/' + file);
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(asset('leuven.bin.gz'))).buffer);
const nav = new WalkGrid(grid, bits, readStreetFixtures(dir));
const spans = JSON.parse(asset('windows.json').toString()) as [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
][];

it('matches each door to one named building span on the right street', () => {
  expect(venues).toHaveLength(7);
  expect(venues.length).toBeLessThanOrEqual(MAX_SHOP_ROOMS);
  expect(new Set(venues.map((v) => v.name)).size).toBe(venues.length);
  for (const v of venues) {
    const matching = spans.filter((row) => Math.hypot(row[3] - v.x, row[4] - v.z) < 0.5);
    expect(matching).toEqual([[v.name, v.street, expect.any(String), v.x, v.z, v.yaw, v.width]]);
    expect(Math.abs(v.door) + 0.79).toBeLessThan(v.width * 0.5);
  }
});
it.each(venues)('walks across the threshold at $name, stops at the counter and gets back outside', (v) => {
  const p = doorstep(v);
  expect(nav.positionOpen(p)).toBe(true);
  expect(nearVenue(p)?.inside).toBe(false);
  expect(nav.positionOpen(doorstep(v, -2))).toBe(false);
  for (let i = 0; i < 80; i++) shopWalk(nav, p, -v.s * 0.13, -v.c * 0.13);
  const { d, u } = localPos(v, p);
  expect(d).toBeGreaterThan(counterFront + 0.32);
  expect(d).toBeLessThan(counterFront + 0.47);
  expect(u).toBeCloseTo(v.door, 4);
  expect(nearVenue(p)?.inside).toBe(true);
  expect(interiorAccess(p)).toBe(true);
  shopWalk(nav, p, v.s * 6.4, v.c * 6.4);
  expect(localPos(v, p).d).toBeGreaterThan(2);
  expect(nav.positionOpen(p)).toBe(true);
});
it.each(venues)('keeps glass, stock and furniture solid at $name', (v) => {
  if (v.fixture) expect(interiorAccess(shopWorld(v, v.fixture.x, v.fixture.z))).toBe(false);
  for (const sign of [-1, 1]) {
    expect(interiorAccess(shopWorld(v, sign * (v.width * 0.5 - 0.24), -2))).toBe(false);
    const x = v.door + sign * 1.04;
    expect(interiorAccess(shopWorld(v, x, 0.2))).toBe(false);
    const p = shopWorld(v, x, 1.63);
    shopWalk(nav, p, -v.s * 2.7, -v.c * 2.7);
    expect(localPos(v, p).d).toBeGreaterThan(0.6);
  }
});

it('ships the seven Blender displays with normals and vertex colours', () => {
  const glb = asset('Etalage.glb');
  expect(glb.toString('ascii', 0, 4)).toBe('glTF');
  expect(glb.readUInt32LE(8)).toBe(glb.length);
  const { meshes, nodes, asset: metadata } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  expect(metadata.generator).toContain('Blender');
  expect(nodes.map((n: { name: string }) => n.name).sort()).toEqual([
    'Albums',
    'Boeken',
    'Espresso',
    'Kleding',
    'Koffie',
    'Patisserie',
    'Pralines',
  ]);
  for (const m of meshes)
    expect(m.primitives[0].attributes).toMatchObject({
      POSITION: expect.any(Number),
      NORMAL: expect.any(Number),
      COLOR_0: expect.any(Number),
    });
});
