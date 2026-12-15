import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, type Explorer, type GameInput } from '../../../shared/game.ts';
import { hotels, eaves, ridgeRise, roofDepth, squareRoof } from '../../../shared/martelarenplein.ts';
import { storefrontPoint } from '../../../shared/streetDetails.ts';
import { bikeStart, mount, cycleMotion, cycleStep, makeRoom } from '../../../web/src/game/cycling.ts';
import { squareWalks } from '../../../web/src/game/squareWalks.ts';

const dir = 'cities/leuven/static';
const city = tilesDir();
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const fixtures = readStreetFixtures(dir);
const nav = new WalkGrid(grid, bits, fixtures);
const flat = () => 30;
const rider = (): Explorer => ({ ...bikeStart, riding: false, velocity: 0, pitch: 0 });
const input: GameInput = { yaw: bikeStart.yaw, pitch: 0, forward: 1, strafe: 0, sprint: false };

it('stays on the outbound lane for 150 m, coasts with still pedals and brakes', () => {
  const p = rider(),
    bike = cycleMotion(p.yaw);
  expect(mount(nav, p, p.yaw)).toBe(p.yaw);
  for (let i = 0; i < 1650; i++) cycleStep(bike, nav, flat, p, input, 1 / 60);
  expect(Math.hypot(p.x - bikeStart.x, p.z - bikeStart.z)).toBeGreaterThan(150);
  const old = { ...bike },
    speed = p.velocity;
  cycleStep(bike, nav, flat, p, { ...input, forward: 0 }, 1 / 20);
  expect(bike.crank).toBe(old.crank);
  expect(bike.wheel).not.toBe(old.wheel);
  expect(p.velocity).toBeLessThan(speed);
  expect(p.velocity).toBeGreaterThan(4);
  for (let i = 0; i < 60; i++) cycleStep(bike, nav, flat, p, { ...input, forward: -1 }, 1 / 60);
  expect(p.velocity).toBe(0);
});

it('checks the front tyre on every substep and banks into the turn', () => {
  const p = rider(),
    bike = cycleMotion(p.yaw);
  const across = { positionOpen: ({ x }: { x: number }) => x > bikeStart.x - 2 };
  p.velocity = 8;
  cycleStep(bike, across, flat, p, input, 0.5);
  expect(p.x).toBeGreaterThan(bikeStart.x - 1.23);
  expect(p.velocity).toBe(0);
  for (let i = 0; i < 30; i++) cycleStep(bike, nav, flat, p, { ...input, yaw: p.yaw, strafe: 1 }, 1 / 60);
  expect(p.yaw).toBeLessThan(bikeStart.yaw - 0.42);
  expect(bike.bank).toBeGreaterThan(0);
  expect(bike.turn).toBeLessThan(0);
  expect(mount({ positionOpen: () => false }, p, p.yaw)).toBeUndefined();
});

it('uses the bell to signal further ahead without drawing people into the bicycle', () => {
  const p = { x: 0, z: 0 },
    bike = cycleMotion(0),
    ahead = { x: 0.24, z: -10 };
  expect(makeRoom(p, bike, ahead, 0, false)).toBeUndefined();
  expect(makeRoom(p, bike, ahead, 0, true)).toBeLessThan(0);
  expect(makeRoom(p, bike, ahead, Math.PI, true)).toBeGreaterThan(0);
  expect(makeRoom(p, bike, { x: 0.1, z: 3 }, 0, true)).toBeUndefined();
});

it('matches solid terrace tables, side aisles and the raised hotel roofline', () => {
  const tables = hotels.flatMap((front) => front.terrace?.tables.map(([u, d]) => storefrontPoint(front, u, d)) ?? []);
  expect(tables).toHaveLength(29);
  for (const p of tables) expect(nav.positionOpen(p)).toBe(false);
  for (const site of hotels) {
    const roof = storefrontPoint(site, 0, -2.5),
      publicSpace = storefrontPoint(site, 0, 2.1);
    expect(squareRoof(roof.x, roof.z), site.id).toBeGreaterThan(11);
    expect(squareRoof(publicSpace.x, publicSpace.z), site.id).toBe(0);
  }
  expect(squareRoof(1010, -149)).toBe(0);
});

it('preserves the surveyed hotel ridges and enough room for both lanterns at the street corners', () => {
  // Door levels in the game and ridge levels from the one-metre DHMV II
  // surface. Isolated chimney and lantern peaks are excluded here.
  const survey: Record<string, [number, number]> = {
    klimop: [29.51, 48], royale: [29.2, 50.3], industrie: [29.07, 47.4],
    brasserie: [29.03, 47.1], weyer: [28.95, 48.8], guild: [28.87, 47.9],
    sport: [28.77, 46.1], lace: [28.75, 46.3], gare: [28.7, 47.2],
  };
  for (const site of hotels) {
    if (site.id === 'depot') continue;
    const [foot, ridge] = survey[site.id];
    const peak = eaves(site) + ridgeRise(site);
    expect(Math.abs(foot + peak - ridge), site.id).toBeLessThan(0.23);
    const p = storefrontPoint(site, 0, -roofDepth(site) * 0.5);
    expect(squareRoof(p.x, p.z), site.id).toBeGreaterThan(peak);
    if (site.roof !== 'twin' && site.roof !== 'dome') continue;
    const royale = site.roof === 'twin';
    const u = (site.width - site.width / site.bays) * (royale ? 0.5 : -0.5);
    const corner = storefrontPoint(site, u, -1.459);
    expect(foot + squareRoof(corner.x, corner.z)).toBeGreaterThan(royale ? 54.5 : 52.12);
  }
});

describe.skipIf(!existsSync(join(city, 'game-nav.json')))('plaza navigation with surveyed walls', () => {
  it('clears walls, furniture and lamp posts in both walking directions', () => {
    const world = new WalkGrid(
      grid,
      bits,
      fixtures,
      gunzipSync(readFileSync(join(city, 'walk-clearance.bin.gz'))),
      JSON.parse(readFileSync(join(city, 'game-nav.json'), 'utf8')),
    );
    const lamps = (
      JSON.parse(readFileSync(join(city, 'street-props.json'), 'utf8')) as [string, number, number][]
    ).filter(([id]) => id.includes('lamp'));
    const blocked = [];
    for (const [i, path] of squareWalks.entries()) {
      const local = lamps.filter(([, x, z]) => path.points.some(([a, b]) => Math.hypot(x - a, z - b) < 42));
      for (let d = 0; d < path.length; d += 0.14)
        for (const direction of [-1, 1]) {
          const p = path.at(d, 0.39, direction);
          if (!world.positionOpen(p) || local.some(([, x, z]) => Math.hypot(x - p.x, z - p.z) < 0.33))
            blocked.push([i, d, p.x, p.z]);
        }
    }
    expect(blocked.slice(0, 5)).toEqual([]);
  });
});
