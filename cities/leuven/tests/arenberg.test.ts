import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  castleArrival,
  atGate,
  boardingLawn,
  castlePoint,
  castleWalk,
  court,
  gateLift,
  gateway,
  lawn,
  localCastle,
  millBank,
  parkStop,
  parkTrees,
} from '../../../shared/arenberg.ts';
import { BalloonTour, views } from '../../../web/src/game/balloon.ts';

const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(base),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);
it('keeps arrivals open and the park routes and moat banks separate', () => {
  for (const p of [castleArrival, gateway, court, millBank, boardingLawn, lawn]) {
    expect(nav.positionOpen(p), parkStop(p)).toBe(true);
    expect(parkStop(p)).toBeTruthy();
  }
  expect(parkStop(castleArrival)).toBe('Arenbergkasteel');
  expect(parkStop(boardingLawn)).toBe('Ballonweide');
  for (const side of [-1, 1]) expect(nav.positionOpen(castlePoint(7.2 + side * 6, 7))).toBe(false);
  const local = (u: number, d: number) => {
    const p = castlePoint(u, d);
    return [Math.round((p.x + 1500) * 16), 48, Math.round((p.z - 1500) * 16), 9];
  };
  const bank = local(51, 67);
  expect([...parkTrees(Int16Array.from([...local(1, 73), ...bank, ...local(0, -29)]), -1500, 1500)]).toEqual(bank);
});
it('walks through the arch both ways without leaking into the castle walls', () => {
  for (const start of [gateway, court]) {
    const p = { ...start };
    const stride = 0.2;
    for (let i = 0; i < 227; i++) {
      const dx = -stride * Math.sin(p.yaw),
        dz = -stride * Math.cos(p.yaw);
      if (atGate(p)) castleWalk(nav, p, dx, dz);
      else nav.move(p, dx, dz);
    }
    const end = start === gateway ? court : gateway;
    expect(Math.hypot(p.x - end.x, p.z - end.z)).toBeLessThan(0.013);
  }
  const inside = castlePoint(7.2, -4);
  expect(gateLift(inside, 23.8)).toBeCloseTo(0.352, 3);
  castleWalk(nav, inside, Math.cos(inside.yaw) * 6, -Math.sin(inside.yaw) * 6);
  expect(localCastle(inside).u).toBeLessThan(8.6);
});
it('exports both wheels, the masonry, and a basket and envelope at the same scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Arenberg.glb')).buffer,
    '',
  );
  function mesh(name: string) {
    const m = scene.getObjectByName(name) as Mesh;
    expect(m?.isMesh, name).toBe(true);
    m.geometry.computeBoundingBox();
    return m;
  }
  expect(mesh('Waterrad').userData.placements).toHaveLength(14);
  expect(mesh('Leien').geometry.boundingBox!.max.y).toBeGreaterThan(32);
  expect(mesh('Ballon').geometry.boundingBox!.max.y).toBeGreaterThan(25);
  expect(mesh('Mand').geometry.boundingBox!.min.y).toBeLessThan(0.12);
  for (const k of ['Gracht', 'Brug', 'Baksteen', 'Poort', 'Erker', 'Kalksteen']) mesh(k);
});
function launch() {
  const p = { ...boardingLawn, pitch: 0, riding: false, velocity: 0 };
  const trip = new BalloonTour();
  trip.start(p, 23.61);
  return { p, trip };
}
it('visits every district continuously, stays above the skyline and loops to Heverlee', () => {
  const { p, trip } = launch();
  const passed = [trip.title];
  expect(trip.canGlide).toBe(false);
  for (let i = 0; i < 30 * 360; i++) {
    const { x, z, yaw } = p;
    trip.update(p, 1 / 30, false, false);
    if (Math.hypot(p.x - x, p.z - z) > 1.61 || Math.abs(p.yaw - yaw) > 0.024 || !Number.isFinite(p.pitch))
      throw Error('Jump at ' + trip.title);
    if (i > 30 * 20 && trip.y < 143) throw Error('Low flight at ' + trip.title);
    if (!trip.title.startsWith('To ') && trip.title !== passed.at(-1)) passed.push(trip.title);
    if (passed.length > views.length) break;
  }
  expect(passed).toEqual([...views.map((v) => v.name), views[0].name]);
  expect(p.x).toBeCloseTo(lawn.x);
  expect(trip.canGlide).toBe(true);
});
it('can hold a viewpoint, look around, change altitude, skip and relaunch', () => {
  const { p, trip } = launch();
  trip.skip(p);
  const { x, z, yaw } = p;
  trip.paused = true;
  p.yaw += 0.63;
  for (let i = 0; i < 60 * 20; i++) trip.update(p, 1 / 60, true, false);
  expect(trip.atTop).toBe(true);
  for (let i = 0; i < 60 * 25; i++) trip.update(p, 1 / 60, false, true);
  expect(trip.atFloor).toBe(true);
  expect(p).toMatchObject({ x, z, yaw: yaw + 0.63 });
  trip.skip(p);
  expect(trip.title).toBe('Oude Markt');
  trip.start(p, 23.61);
  expect(trip.paused).toBe(false);
  expect(trip.canGlide).toBe(false);
  expect(trip.y).toBe(23.61);
});

it.each([30, 60, 120])('brakes over the launch lawn and settles under the burner at %i Hz', (hz) => {
  const { p, trip } = launch();
  const tick = (n: number, down = false) => {
    for (let i = 0; i < n * hz; i++) trip.update(p, 1 / hz, false, down);
  };
  tick(3);
  expect(trip.rate).toBeGreaterThan(7);
  tick(7, true);
  expect(trip.grounded).toBe(true);
  expect(trip.paused).toBe(true);
  expect(trip.motion.balance.roll).toBeCloseTo(0, 6);
  expect(trip.motion.balance.pitch).toBeCloseTo(0, 6);
  tick(1);
  expect(trip.y).toBeCloseTo(23.61);
  trip.paused = false;
  tick(19);
  expect(Math.hypot(p.x - lawn.x, p.z - lawn.z)).toBeGreaterThan(1);
  expect(Math.hypot(trip.motion.balance.pitch, trip.motion.balance.roll)).toBeGreaterThan(0.005);
  expect(trip.motion.balance.compression).toBeCloseTo(0, 2);
  for (let i = 0; i < views.length; i++) trip.skip(p);
  expect(trip.title).toBe(views[0].name);
  tick(23, true);
  expect(trip.grounded).toBe(true);
  expect(trip.y).toBeCloseTo(23.61);
});
