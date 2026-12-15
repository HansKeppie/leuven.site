import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';
import {
  angularSpeed,
  arrival,
  boarding,
  WheelMotion,
  centre,
  firs,
  gate,
  inLane,
  marketLocal,
  marketPoint,
  marketTop,
  nearGate,
  pyramid,
  stalls,
  tunnel,
  wheel,
  winterFixtures,
  winterWalks,
} from '../../../shared/kerstmarkt.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { cableHeight, zipStart as launch, zipFinish as finish } from '../../../web/src/game/zipMotion.ts';
import { entrance } from '../../../web/src/game/excursions.ts';
const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const ordinary = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(base),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);
const winter = ordinary.withFixtures(winterFixtures());
it('fits Ladeuzeplein without blocking the library, regular visitors or the cable landing', () => {
  expect(winter.bits).toBe(ordinary.bits);
  expect(ordinary.positionOpen(centre)).toBe(false);
  expect(winter.positionOpen(centre)).toBe(false);
  expect(winterFixtures().every((p) => ordinary.positionOpen(p))).toBe(true);
  expect(stalls).toHaveLength(51);
  for (const { u, d, turn } of stalls) {
    const p = marketPoint(u, d);
    expect(ordinary.positionOpen(p)).toBe(true);
    expect(winter.positionOpen(p)).toBe(false);
    expect(winter.positionOpen(marketPoint(u, d + 2.55 * Math.cos(turn)))).toBe(true);
    expect(marketTop(p)).toBeGreaterThan(4.95);
  }
  for (const [u, d, h] of firs) {
    expect(winter.positionOpen(marketPoint(u, d))).toBe(false);
    expect(marketTop(marketPoint(u, d))).toBeGreaterThan(4.96 * h);
  }
  for (const q of [pyramid, wheel]) expect(winter.positionOpen(marketPoint(q.u, q.d))).toBe(false);
  expect(winter.positionOpen(gate)).toBe(false);
  expect(winter.positionOpen(entrance)).toBe(true);
  expect(winter.positionOpen({ x: 401, z: 104 })).toBe(true);
  expect(winter.positionOpen(finish)).toBe(true);
  for (let i = 0; i < 101; i++) {
    const k = i / 100,
      p = { x: launch.x + (finish.x - launch.x) * k, z: launch.z + (finish.z - launch.z) * k };
    expect(marketTop(p)).toBeLessThan(cableHeight(53.56, 0, k));
  }
});
it('keeps the light tunnel and all four market walking routes open', () => {
  expect(inLane(arrival)).toBe(true);
  expect(nearGate(arrival)).toBe(false);
  expect(nearGate(boarding)).toBe(true);
  expect(clearPath(winter, arrival, boarding)).toBe(true);
  const player = { ...arrival };
  winter.move(player, boarding.x - player.x, boarding.z - player.z);
  expect(marketLocal(player).d).toBeCloseTo(wheel.d + 6.65, 4);
  expect(winter.positionOpen(marketPoint(tunnel.u + tunnel.width / 2, tunnel.d))).toBe(false);
  for (const loop of winterWalks) {
    const path = new Path(loop);
    expect(loop[0]).toEqual(loop.at(-1));
    for (let at = 0; at < path.length; at += 0.1)
      for (const offset of [0, 0.28, -0.28]) {
        const p = path.at(at, offset);
        if (!winter.positionOpen(p)) throw Error('Blocked market path ' + JSON.stringify(marketLocal(p)));
      }
  }
});
it('keeps a hanging cabin upright and clear of neighbouring gondolas, decking and gliders for a full turn', async () => {
  const data = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Kerstmarkt.glb')).buffer,
    '',
  );
  function mesh(name: string) {
    const m = data.scene.getObjectByName(name) as Mesh;
    expect(m.isMesh).toBe(true);
    m.geometry.computeBoundingBox();
    return m;
  }
  const cabin = mesh('Gondel').geometry.boundingBox!;
  const rim = mesh('Reuzenrad');
  expect(rim.userData.bulbs.length / 5).toBeGreaterThan(2000);
  expect(rim.geometry.boundingBox!.max.y).toBeCloseTo(wheel.radius, 0);
  for (const k of ['Lichttunnel', 'Perron', 'Kraam', 'Feesttent', 'Spar', 'Kersttoren', 'Wieken']) mesh(k);
  const ride = new WheelMotion();
  expect(ride.cabins[8].y - ride.cabins[0].y).toBeCloseTo(20.2);
  ride.update(12, true);
  for (let i = 0; i <= 720; i++) {
    ride.update(40 / 720, true);
    const [p, q] = ride.cabins;
    expect(Math.abs(p.roll)).toBeLessThan(0.028);
    const shift = Math.abs(p.roll * cabin.min.y);
    expect(p.y + cabin.min.y - shift).toBeGreaterThan(0.56);
    expect(Math.hypot(p.u - q.u, p.y - q.y)).toBeGreaterThan(
      Math.hypot(cabin.max.x - cabin.min.x + shift * 2, cabin.max.y - cabin.min.y),
    );
    expect(marketTop(marketPoint(p.u, wheel.d))).toBeGreaterThan(p.y + cabin.max.y);
  }
});

it.each([15, 30, 60, 144])('swings on startup and braking, then settles at %i fps', (hz) => {
  const ride = new WheelMotion();
  let peak = 0,
    bottom = Infinity;
  function run(seconds: number, running: boolean) {
    for (let i = 0; i < seconds * hz; i++) {
      ride.update(1 / hz, running);
      for (const { roll, y } of ride.cabins) {
        peak = Math.max(peak, Math.abs(roll));
        bottom = Math.min(bottom, y - 2.41 - 0.8 * Math.abs(roll));
      }
    }
  }
  run(1, true);
  expect(ride.cabins[0].roll).toBeLessThan(-0.06);
  expect(ride.cabins[8].roll).toBeGreaterThan(0.06);
  run(2, true);
  expect(ride.speed).toBeCloseTo(angularSpeed, 7);
  const a = ride.angle;
  run(40, true);
  expect(ride.angle).toBeCloseTo(a, 7);
  run(1, false);
  expect(ride.cabins[0].roll).toBeGreaterThan(0.06);
  expect(ride.speed).toBeGreaterThan(0);
  run(2, false);
  expect(ride.speed).toBe(0);
  expect(ride.angle).toBeCloseTo(3 * angularSpeed, 7);
  expect(ride.cabins[0].roll).toBeGreaterThan(0.01);
  run(8, false);
  expect(peak).toBeLessThan(0.09);
  expect(bottom).toBeGreaterThan(0.82);
  for (const tub of ride.cabins) expect(Math.abs(tub.roll)).toBeLessThan(0.00005);
});

it('loads only the nearest gondola without jumping the camera or disturbing the others', () => {
  const a = new WheelMotion(),
    b = new WheelMotion();
  a.update(10, true);
  b.update(10, true);
  for (let i = 0; i < 63; i++) {
    a.update(0.75, true);
    b.update(0.75, true);
    const seat = a.board();
    expect(a.cabins[seat].y).toBe(Math.min(...a.cabins.map((c) => c.y)));
    expect(a.cabins[seat].roll).toBe(b.cabins[seat].roll);
    a.update(0.49, true);
    b.update(0.49, true);
    for (const [j, tub] of b.cabins.entries()) {
      if (j === seat) expect(a.cabins[j].roll - tub.roll).toBeGreaterThan(0.02);
      else expect(a.cabins[j]).toEqual(tub);
    }
    b.cabins[seat] = { ...a.cabins[seat] };
  }
});

it('keeps the reduced-motion overlook still, including reboarding partway through a turn', () => {
  const ride = new WheelMotion(true);
  for (const seconds of [0, 2.25, 8.9, 27.7, 34, 13.4]) {
    ride.update(seconds, true);
    const cabin = ride.cabins[ride.board()];
    expect(cabin.y).toBeCloseTo(wheel.height + wheel.radius, 8);
    const pose = { ...cabin };
    ride.update(3, false);
    expect(cabin).toEqual(pose);
    for (const tub of ride.cabins) expect(tub.roll).toBe(0);
  }
});

it('bounds boarding impulses when repeatedly stepping on and off as the wheel starts', () => {
  const ride = new WheelMotion();
  for (let i = 0; i < 240; i++) {
    const seat = ride.board();
    expect(ride.cabins[seat].rate).toBeLessThanOrEqual(0.14);
    ride.update(1 / 60, true);
  }
});
