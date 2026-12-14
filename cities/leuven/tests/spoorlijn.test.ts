import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cycleBridgeDecks, cycleBridgeRise } from '../../../shared/railBridges.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';

import {
  alignment,
  aisleStep,
  atStation,
  cruise,
  doorDelay,
  journeyLength,
  localRail,
  motion,
  platformFixtures,
  platformWalk,
  railPoint,
  railProfile,
  rideDuration,
  stops,
} from '../../../shared/spoorlijn.ts';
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

it('has accessible exits and keeps the raised Heverlee platform out of the street grid', () => {
  expect(atStation({ x: 0, z: 0 })).toBe(-1);
  for (const [i, s] of stops.entries()) {
    expect(atStation(s.exit)).toBe(i);
    expect(nav.positionOpen(s.exit)).toBe(true);
  }
  for (const p of platformFixtures()) expect(nav.positionOpen(p)).toBe(false);
});

it('stays on the platform and slides past benches without crossing the rails', () => {
  for (const [i, { side }] of stops.entries()) {
    const bench = i === 0 ? 0 : -6;
    const p = railPoint(i, bench - 7, 4.212 * side);
    const walk = (u: number, d: number) => {
      const q = railPoint(i, u, d * side);
      platformWalk(i, p, q.x - p.x, q.z - p.z);
      const a = localRail(i, p);
      return { u: a.u, w: a.d * side };
    };
    expect(walk(bench, 4.212).u).toBeCloseTo(bench);
    expect(walk(bench, 7).w).toBeLessThan(i ? 4.66 : 5.02);
    const edge = walk(bench, -9);
    expect(edge.w).toBeGreaterThanOrEqual(2.309);
    expect(edge.w).toBeLessThan(2.46);
    expect(walk(171, 3.8).u).toBeLessThan(i ? 18.51 : 69.19);
    expect(walk(-172, 3.8).u).toBeGreaterThan(i ? -39.26 : -79.64);
  }
});

it('holds the cycle bridges above the wires and ties them back to the banks', () => {
  const path = railProfile(() => 24);
  const deck = cycleBridgeDecks(new Float32Array([1098, -124, 31, 1276, 976, 35.9, 1242, 976, 37, 1100, -175, 31]));
  expect(deck[2] - path.at(52).y).toBeGreaterThan(7);
  expect(deck[5] - path.at(1167).y).toBeGreaterThan(7);
  expect(deck[8]).toBe(37);
  expect(deck[11]).toBe(31);
  expect(cycleBridgeRise(1303, 978)).toBe(0);
  if (live && existsSync(join(tilesDir(), 'bridge-decks.bin.gz'))) {
    const floor = readStreetGround(tilesDir());
    for (const m of [52, 972, 1167, 1722]) {
      const { x, y, z } = path.at(m);
      expect(floor(x, z) - y).toBeGreaterThan(7);
    }
  }
});

it('walks with the view in either direction and stops at the carriage ends', () => {
  for (const sign of [-1, 1]) {
    const facing = (-sign * Math.PI) / 2;
    expect(aisleStep(0, facing, 1, 0, 1)).toBeCloseTo(sign * 1.654);
    expect(aisleStep(0, 0, 0, sign, 1)).toBeCloseTo(sign * 1.654);
    expect(aisleStep(0, facing, 1, 0, 20)).toBe(sign * 11.29);
  }
});

it('joins the platforms without breaks or jumps at survey boundaries', () => {
  const path = railProfile(() => 24);
  expect(journeyLength).toBeCloseTo(3266.53, 1);
  for (const [i, s] of stops.entries()) {
    const q = path.at(i * journeyLength);
    expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeLessThan(0.002);
    expect(q.y).toBeCloseTo(s.y, 3);
    expect(q.yaw).toBeCloseTo(s.yaw, 3);
  }
  for (let m = 0; m < journeyLength; m += 1) {
    const a = alignment(m),
      b = alignment(m + 1);
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(1, 2);
    expect(Math.abs(path.at(m).yaw - path.at(m + 1).yaw)).toBeLessThan(0.017);
  }
});

it('closes both ways before moving, brakes to a stop and finishes opening before arrival', () => {
  for (const origin of [0, 1]) {
    expect(motion(origin, 0)).toMatchObject({ doors: 1, speed: 0, metres: origin * journeyLength, arrived: false });
    expect(motion(origin, doorDelay)).toMatchObject({ doors: 0, speed: 0 });
    let last = journeyLength;
    for (let i = 0; i < rideDuration * 10; i++) {
      const s = motion(origin, i * 0.1);
      expect(s.speed).toBeLessThanOrEqual(cruise);
      expect(s.remaining).toBeLessThanOrEqual(last);
      expect(s.remaining).toBeGreaterThanOrEqual(0);
      if (s.speed > 0) expect(s.doors).toBe(0);
      last = s.remaining;
    }
    const finish = { speed: 0, remaining: 0, metres: (1 - origin) * journeyLength };
    expect(motion(origin, rideDuration)).toMatchObject({ ...finish, doors: 0, arrived: false });
    expect(motion(origin, rideDuration + 2)).toMatchObject({ ...finish, doors: 1, arrived: true });
  }
});

it('links the station roof, platforms, clocks and upholstered seats in the Blender model', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Perrons.glb')).buffer,
    '',
  );
  for (const [id, count] of Object.entries({
    Gewelf: 25,
    Perron: 100,
    Stationsklok: 2,
    Uurwijzer: 1,
    Minuutwijzer: 1,
    Stationshuis: 1,
    Zetel: 56,
    Stuurpost: 1,
    SchuifdeurL: 1,
    SchuifdeurR: 1,
    Berm: 1,
  })) {
    const part = scene.getObjectByName(id) as Mesh;
    expect(part?.isMesh, id).toBe(true);
    expect(
      part.parent?.children.filter((q) => (q as Mesh).geometry === part.geometry),
      id,
    ).toHaveLength(count);
    expect(part.geometry.getAttribute('color').count).toBe(part.geometry.getAttribute('position').count);
  }
});
