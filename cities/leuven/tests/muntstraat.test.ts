import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  courses,
  diningTables,
  restaurants,
  lane,
  outside,
  pendants,
  replacesPost,
  tastingRoute,
} from '../../../shared/muntstraat.ts';
import { chairs, dinnerTrail } from '../../../web/src/game/dining.ts';
import { Path } from '../../../web/src/game/routes.ts';

const dir = 'cities/leuven/static';
const city = tilesDir();
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const fixtures = readStreetFixtures(dir);
const nav = new WalkGrid(grid, bits, fixtures);
const seats = diningTables.flatMap(chairs);

it('places both diners at the same table with solid furniture and an open return point', () => {
  expect(new Set(restaurants.map((r) => r.name)).size).toBe(restaurants.length);
  for (const t of diningTables) {
    expect(nav.positionOpen(t)).toBe(false);
    for (const seat of chairs(t)) {
      expect(nav.positionOpen(seat)).toBe(false);
      expect(seat.x + 0.66 * Math.sin(seat.yaw)).toBeCloseTo(t.x, 5);
      expect(seat.z + 0.66 * Math.cos(seat.yaw)).toBeCloseTo(t.z, 5);
    }
    if (t.reserved) expect(nav.positionOpen(outside(t, 0, 1.31)), t.room.name).toBe(true);
  }
  for (const r of restaurants) expect(diningTables.filter((t) => t.room === r && t.reserved)).toHaveLength(1);
});

it('can start at any restaurant, count a dish once and continue to the remaining tables', () => {
  const trail = dinnerTrail(seats);
  expect(trail.start().table.room.name).toBe(tastingRoute[0]);
  trail.taste('Maki');
  trail.taste('Maki');
  expect(trail.progress()).toBe('1 / 5');
  for (const i of [0, 2, 3, 4]) {
    const seat = trail.next()!;
    expect(seat.table.room.name).toBe(tastingRoute[i]);
    trail.taste(seat.table.room.course);
  }
  expect(trail.next()).toBeUndefined();
  expect(trail.progress()).toBe('5 / 5');
  expect(trail.start().table.room.name).toBe(tastingRoute[0]);
  trail.taste('Burger');
  expect(trail.next()?.table.room.name).toBe(tastingRoute[1]);
});
it('packs every dish, table finish and pendant into the Blender file', () => {
  const glb = readFileSync(dir + '/game/Muntstraat.glb');
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const names = json.nodes.map((n: { name: string }) => n.name);
  for (const key of [...Object.keys(courses), 'Tafellaken', 'Planken', 'Rotan', 'Bestek', 'Hanglamp', 'Verdieping'])
    expect(names).toContain(key);
});

describe.skipIf(!existsSync(join(city, 'game-nav.json')))('Muntstraat on the surveyed tile', () => {
  it('clears the centre, both walking lines and the pavement beside each reserved table', () => {
    const world = new WalkGrid(
      grid,
      bits,
      fixtures,
      gunzipSync(readFileSync(join(city, 'walk-clearance.bin.gz'))),
      JSON.parse(readFileSync(join(city, 'game-nav.json'), 'utf8')),
    );
    const path = new Path(lane);
    for (let d = 0; d < path.length; d += 0.08)
      for (const side of [0, -0.45, 0.45]) {
        const p = path.at(d, side);
        expect(world.positionOpen(p), [d, side].join(' ')).toBe(true);
      }
    for (const t of diningTables.filter((t) => t.reserved))
      expect(world.positionOpen(outside(t, 0, 1.31)), t.room.name).toBe(true);
    const props = JSON.parse(readFileSync(join(city, 'street-props.json'), 'utf8')) as [string, number, number][];
    expect(props.filter(([k, x, z]) => k === 'lamp' && replacesPost(x, z))).toHaveLength(pendants.length);
  });
});
