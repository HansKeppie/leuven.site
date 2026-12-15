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
  vismarktView,
  terraceView,
  departure,
  pickup,
  passage,
  marketSpot,
  squareTraffic,
  planeTrees,
} from '../../../shared/vismarkt.ts';
import { BakeryRound, deliveries } from '../../../web/src/game/deliveries.ts';
import { cycleMotion, cycleStep } from '../../../web/src/game/cycling.ts';
import { axleOffset, tyreRadius, vehicle, rollingTyre } from '../../../web/src/game/livingVehicles.ts';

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

it('keeps the bakery, tables and customers accessible between parked cars and trees', () => {
  for (const p of [vismarktView, terraceView, departure, pickup, passage, ...deliveries.map((s) => s.target)])
    expect(nav.positionOpen(p), JSON.stringify(p)).toBe(true);
  for (const [u, d] of planeTrees) expect(nav.positionOpen(marketSpot(u, d))).toBe(false);
  const fixtures = squareTraffic([]);
  expect(squareTraffic(fixtures)).toEqual(fixtures);
  expect(fixtures.filter(([k]) => k === 'van' || k === 'car')).toHaveLength(26);
});
it.each([10, 30, 60])('rides the complete delivery loop at %i fps with the live clearance grid when present', (fps) => {
  const round = new BakeryRound(),
    p = { ...departure, velocity: 0, pitch: 0, riding: false };
  const bike = cycleMotion(p.yaw, round);
  expect(round.handOver(p)).toBe(false);
  for (const [i, stop] of deliveries.entries()) {
    expect(round.pin).toBe(stop.target);
    expect(round.bags).toBe(3 - i);
    round.assist = true;
    for (let f = 0; f < fps * 20 && round.assist; f++) {
      cycleStep(bike, nav, () => 20, p, { yaw: p.yaw, strafe: 0, forward: 0, pitch: 0, sprint: false }, 1 / fps);
    }
    expect(round.assist).toBe(false);
    expect(round.pausedDestination).toBeUndefined();
    expect(round.near(p), stop.target.name).toBe(true);
    expect(round.handOver(p)).toBe(true);
    expect(round.handOver(p)).toBe(false);
  }
  expect(round.finished).toBe(true);
  expect(round.bags).toBe(0);
  expect(round.pin).toBeUndefined();
  expect(bike.frontWheel).not.toBeCloseTo(bike.wheel);
});
it('returns control on manual input and checks clearance ahead of the cargo box', () => {
  const round = new BakeryRound(),
    p = { ...departure, velocity: 2, pitch: 0, riding: false };
  const bike = cycleMotion(p.yaw, round);
  round.assist = true;
  cycleStep(
    bike,
    { positionOpen: (q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.64 },
    () => 20,
    p,
    { yaw: p.yaw, strafe: 0, forward: 1, pitch: 0, sprint: false },
    1 / 30,
  );
  expect(round.assist).toBe(false);
  expect(round.status).toBe('Assist paused · 3 bags left');
  expect(round.pausedDestination).toBe('Next · De Optimist');
  expect(p.velocity).toBe(0);
  expect(p.x).toBe(departure.x);
});
it('lets mouse or arrow-key steering override route assistance before the next bend', () => {
  const round = new BakeryRound(),
    p = { ...departure, velocity: 2, pitch: 0, riding: false };
  const bike = cycleMotion(p.yaw, round);
  round.assist = true;
  p.yaw += 0.021;
  cycleStep(bike, nav, () => 20, p, { yaw: p.yaw, strafe: 0, forward: 0, pitch: 0, sprint: false }, 1 / 60);
  expect(round.assist).toBe(false);
  expect(round.pausedDestination).toBe('Next · De Optimist');
  expect(p.yaw).toBeCloseTo(departure.yaw + 0.021, 4);
});
it('keeps the active stop, bends and remaining order through pause, resume and manual handoff', () => {
  const round = new BakeryRound();
  expect(round.pausedDestination).toBeUndefined();
  for (const [i, stop] of deliveries.entries()) {
    round.assist = true;
    for (const bend of stop.via) {
      const p = { ...bend, velocity: 2, pitch: 0, riding: false };
      round.guide(p, { yaw: p.yaw, strafe: 0, forward: 0, pitch: 0, sprint: false }, 0.1, p.yaw);
    }
    round.assist = false;
    expect(round.status).toBe('Assist paused · ' + ['3 bags left', '2 bags left', '1 bag left', 'All delivered'][i]);
    expect(round.pausedDestination).toBe((i === 3 ? 'Return bike · ' : 'Next · ') + stop.target.name);
    expect(round.handOver(vismarktView)).toBe(false);
    expect(round.pin).toBe(stop.target);
    round.assist = true;
    expect(round.pausedDestination).toBeUndefined();
    expect(round.waypoint).toBe(stop.via.length);
    expect(round.bags).toBe(3 - i);
    round.assist = false;
    expect(round.handOver(stop.target)).toBe(true);
    expect(round.pausedDestination).toBeUndefined();
  }
  expect(round.finished).toBe(true);
  expect(round.status).toBe('All 3 orders delivered!');
});
it('exports both wheels, orders and façades at bicycle scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Vismarkt.glb')).buffer,
    '',
  );
  function bounds(name: string) {
    const m = scene.getObjectByName(name) as Mesh;
    expect(m?.isMesh, name).toBe(true);
    m.geometry.computeBoundingBox();
    return m.geometry.boundingBox!;
  }
  for (const name of [
    'Bakfiets',
    'Trapas',
    'Trapper',
    'Voorvork',
    'Broodzak',
    'Gevel',
    'Steen',
    'Baksteen',
    'Ramen',
    'Licht',
    'Terras',
    'Leien',
  ])
    bounds(name);
  expect(bounds('Voorwiel').min.y).toBeCloseTo(-0.254, 2);
  expect(bounds('Achterwiel').min.y).toBeCloseTo(-0.344, 2);
});
it('keeps independently rotating wheels on the same road plane as parked tyres', () => {
  const tyre = rollingTyre();
  tyre.computeBoundingBox();
  expect(tyre.boundingBox!.min.y).toBeCloseTo(-tyreRadius, 2);
  for (const kind of ['car', 'van'] as const) {
    const parked = vehicle(kind, 1, true),
      moving = vehicle(kind, 1, true, true);
    expect(parked.getAttribute('position').count).toBe(
      moving.getAttribute('position').count + 4 * tyre.getAttribute('position').count,
    );
    expect(axleOffset(kind, 1)).toBeGreaterThan(1.3);
    parked.dispose();
    moving.dispose();
  }
  tyre.dispose();
});
