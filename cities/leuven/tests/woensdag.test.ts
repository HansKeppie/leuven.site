import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Group, Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';

import { Arrangement, bouquetRecipient, capacity, blooms } from '../../../web/src/game/florist.ts';
import { boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import type { BusRoute } from '../../../web/src/game/routes.ts';
import {
  remy,
  localRemy,
  marketEntrance,
  tempoView,
  iceView,
  marketStands,
  marketTrees,
  lightPosts,
  squarePlantings,
  marketDayFixtures,
  marketHours,
  openSquare,
  remyParking,
  squareTrees,
} from '../../../shared/beckerRemy.ts';
import { dimensions, footprints } from '../../../shared/livingCity.ts';
import { clearPath } from '../../../shared/game.ts';
const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const nav = new WalkGrid(
  grid,
  bits,
  [...lightPosts, ...squarePlantings.flatMap(footprints), ...readStreetFixtures(base)],
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);

it('uses Leuven time for Wednesday trading in winter and summer', () => {
  for (const [day, offset] of [['2026-07-08', '+02:00'], ['2026-12-16', '+01:00']]) {
    const at = (time: string) => marketHours(new Date(day + 'T' + time + ':00' + offset));
    expect(at('13:59')).toBe(false);
    expect(at('14:00')).toBe(true);
    expect(at('18:59')).toBe(true);
    expect(at('19:00')).toBe(false);
  }
  expect(marketHours(new Date('2026-07-07T14:00:00Z'))).toBe(false);
});

it('clears only the stall footprints when the square empties', () => {
  const permanent = marketDayFixtures('permanent');
  const stalls = marketDayFixtures('stalls');
  expect([...stalls, ...permanent]).toEqual(marketDayFixtures());
  const ordinary = new WalkGrid(grid, bits, [...permanent, ...lightPosts,
    ...squarePlantings.flatMap(footprints), ...remyParking.flatMap(footprints)]);
  const market = ordinary.withFixtures(stalls);
  for (const [, u, d] of marketStands) {
    expect(ordinary.positionOpen(remy(u, d))).toBe(true);
    expect(market.positionOpen(remy(u, d))).toBe(false);
  }
  for (const p of permanent) expect(ordinary.positionOpen(p)).toBe(false);
});

it('leaves a four-metre passage from the outbound line 1 door across both rows, to Memorijs and the flower aisle', () => {
  const routes: BusRoute[] = JSON.parse(readFileSync(base + '/game/buses.json', 'utf8'));
  const route = streetRoute(routes.find(r => r.line === '1' && r.destination === 'Kessel-Lo Sparrenboslaan')!);
  const index = route.stops.findIndex(([, name]) => name === 'Kessel-Lo De Becker Remypl.');
  const stop = boardingPoint({ route, index }, p => nav.positionOpen(p))!;
  expect(localRemy(stop).u).toBeCloseTo(-23.37, 2);
  const junction = remy(-23.37, 0), turn = remy(-23.37, 19.5);
  for (const [a, b] of [[stop, openSquare], [openSquare, turn], [turn, iceView], [junction, marketEntrance]]) {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    for (let d = -2; d <= 2; d += .1) {
      const offset = (p: { x: number; z: number }) => ({ x: p.x + dz * d / len, z: p.z - dx * d / len });
      expect(clearPath(nav, offset(a), offset(b), .05)).toBe(true);
    }
  }
});

it('keeps De Becker Remyplein open between occupied stalls on the full Leuven grid', () => {
  for (const site of [marketEntrance, tempoView, iceView, remy(-7.65, -2.667)])
    expect(nav.positionOpen(site)).toBe(true);
  expect(clearPath(nav, remy(-29, 0.64), remy(44, 0.64))).toBe(true);
  for (const [name, u, d] of marketStands) {
    expect(nav.positionOpen(remy(u, d)), name).toBe(false);
    expect(nav.positionOpen(remy(u, d - 3.337 * Math.sign(d))), name).toBe(true);
  }
  const p = localRemy(marketEntrance);
  expect(p.u).toBeCloseTo(-12.2, 5);
  expect(p.d).toBeCloseTo(0.24, 5);
});
it('leaves room beside parked cars and keeps bikes clear of tree trunks and other fixtures', () => {
  const obstacles = [...lightPosts, ...squarePlantings.flatMap(footprints), ...marketDayFixtures()];
  for (const site of remyParking) {
    const [kind, x, z, yaw] = site;
    const offset = dimensions[kind][1] / 2 + 0.72;
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(nav.positionOpen({ x: x - offset * Math.sin(yaw), z: z - offset * Math.cos(yaw) }), site.join(' ')).toBe(
      true,
    );
    const parts = footprints(site);
    for (const a of parts)
      if (obstacles.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius)) throw Error('Overlap ' + site);
    obstacles.push(...parts);
  }
});
it('places the extra crowns in the same tile and at matching trunk coordinates', () => {
  const data = Int16Array.from([13, 15, 12, 105]);
  expect(squareTrees(data, 500, 500, () => 0)).toBe(data);
  const points = squareTrees(data, 1500, -500, () => 23.5);
  expect(points.length).toBe(4 + marketTrees.length * 4);
  for (const [i, [u, d]] of marketTrees.entries()) {
    const p = remy(u, d),
      record = points.slice((i + 1) * 4, (i + 2) * 4);
    expect(Math.hypot(1500 + record[0] / 16 - p.x, -500 + record[2] / 16 - p.z)).toBeLessThan(0.05);
    expect(record[1] / 16).toBe(23.5);
    expect(nav.positionOpen(p)).toBe(false);
  }
});
it('spaces the chosen cut flowers without duplicating angles or exceeding seven', () => {
  const draft = new Arrangement();
  draft.add(-1);
  draft.add(50);
  draft.add(2);
  draft.add(3);
  expect(draft.stems).toEqual([2, 3]);
  expect(draft.ready).toBe(false);
  draft.add(4);
  expect(draft.ready).toBe(true);
  for (let i = 0; i < 8; i++) draft.add(1);
  expect(draft.stems).toHaveLength(capacity);
  const slots = draft.stems.map((_, i) => draft.angles(i));
  expect(slots[0].tilt).toBe(0);
  expect(new Set(slots.slice(1).map((s) => s.turn)).size).toBe(6);
});
it('marks only the closest reachable, visible passer-by ahead without a bouquet', () => {
  const square = new Group();
  const p = remy(-7.65, -2.667);
  function shopper(u: number, d: number) {
    const root = new Group();
    const q = remy(u, d);
    root.position.set(q.x, 0, q.z);
    square.add(root);
    return root;
  }
  const near = shopper(-7.65, -3.4);
  const farther = shopper(-6.2, -4.1);
  const given = new Map<Group, Group>();
  const candidates = [
    shopper(-7.65, -2), // behind
    shopper(-7.65, -5.9), // blocked by flower stall
    shopper(-3.2, -4), // too far
    farther,
    near,
  ];
  const marked = () => bouquetRecipient(candidates, given, nav, p, p.yaw);
  expect(marked()).toBe(near);
  near.visible = false;
  expect(marked()).toBe(farther);
  near.removeFromParent();
  near.visible = true;
  expect(marked()).toBe(farther);
  square.visible = false;
  expect(marked()).toBeUndefined();
  square.visible = true;
  given.set(farther, new Group());
  expect(marked()).toBeUndefined();
});

it('ships the workbench, all stall types and five bouquet meshes at the correct scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Woensdag.glb')).buffer,
    '',
  );
  function bounds(name: string) {
    const mesh = scene.getObjectByName(name) as Mesh;
    expect(mesh?.isMesh, name).toBe(true);
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!;
  }
  for (const name of new Set(marketStands.map((s) => s[0]))) expect(bounds(name).max.y).toBeGreaterThan(2.5);
  for (const name of ['Ramen', 'Gevelsteen', 'Pleinwand', 'Parasol', 'Wilg', 'Papier']) bounds(name);
  for (const i of blooms.keys()) {
    const b = bounds('Stem' + i);
    expect(b.max.y).toBeGreaterThan(0.38);
    expect(b.min.y).toBeCloseTo(-0.216, 3);
  }
});
