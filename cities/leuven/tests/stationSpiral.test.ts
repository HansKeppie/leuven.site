import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { moveRunner } from '../../../shared/game.ts';
import {
  spiral,
  spiralJoin,
  spiralHeading,
  SpiralTravel,
  removeSpiralDecks,
  removeSpiralTile,
} from '../../../shared/stationSpiral.ts';
import { cycleMotion, cycleStep } from '../../../web/src/game/cycling.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the ground, both laps and both directions separate at shared coordinates', () => {
  const travel = new SpiralTravel();
  const low = spiral[63],
    high = spiral[203];
  expect(Math.hypot(low.x - high.x, low.z - high.z)).toBeLessThan(0.001);
  travel.update({ ...low });
  expect(travel.height(low.x, low.z)).toBeUndefined();
  for (const section of [...spiral.slice(1, -1), ...spiral.slice(1, -1).reverse()]) {
    const p = { ...section };
    travel.update(p);
    expect(travel.height(p.x, p.z)).toBeCloseTo(section.y, 4);
  }
  expect(high.y - low.y).toBeGreaterThan(3.5);
  travel.update({ ...spiral[0] });
  expect(travel.at).toBeUndefined();
});

it('slides along a railing without falling to the lower lap or snapping through the ceiling', () => {
  const travel = new SpiralTravel();
  const p = { ...spiral[180] };
  travel.at = p.s;
  for (let i = 0; i < 30; i++) {
    p.x += 0.19 * p.nx;
    p.z += 0.19 * p.nz;
    travel.update(p);
  }
  expect(Math.hypot(p.x - spiral[180].x, p.z - spiral[180].z)).toBeLessThan(2.4);
  expect(travel.height(p.x, p.z)).toBeGreaterThan(34);
});

for (const ride of [true, false])
  for (const downhill of [true, false]) {
    it(
      (ride ? 'cycles' : 'walks') +
        (downhill ? ' down from the bridge' : ' up to the bridge') +
        ' with normal forward input',
      () => {
        const travel = new SpiralTravel(),
          from = downhill ? spiral[spiralJoin] : spiral[1];
        travel.at = from.s;
        const p = {
          x: from.x,
          z: from.z,
          velocity: 0,
          riding: false,
          pitch: 0,
          yaw: downhill ? 1.81 : -Math.PI + 0.255,
        };
        const bike = cycleMotion(p.yaw);
        const height = (x: number, z: number) => travel.height(x, z) ?? 29.59;
        let previous = from.y,
          worst = 0;
        for (let i = 0; i < 2200; i++) {
          const dt = i % 2 ? 0.028 : 0.062;
          const input = {
            yaw: spiralHeading(p, travel.at!, p.yaw, dt),
            pitch: 0,
            forward: 1,
            sprint: false,
            strafe: 0,
          };
          if (ride) cycleStep(bike, { positionOpen: () => true }, height, p, input, dt);
          else
            moveRunner(
              {
                move(p, dx, dz) {
                  p.x += dx;
                  p.z += dz;
                },
              },
              p,
              input,
              dt,
            );
          travel.update(p);
          const y = height(p.x, p.z);
          worst = Math.max(worst, Math.abs(y - previous));
          previous = y;
          if (travel.at === undefined || travel.at >= spiral[spiralJoin].s) break;
        }
        expect(worst).toBeLessThan(0.09);
        expect(downhill ? travel.at === undefined && p.z < -115 : p.x > 1097 && previous >= 38).toBe(true);
      },
    );
  }

it.runIf(tilesCity() === 'leuven')(
  'removes the same old spans in the packed scene and on the server and meets both banks',
  () => {
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), name + '.bin.gz')))).buffer;
    const points = new Float32Array(read('bridge-decks'));
    const tile = decodeTile(read('g/1_0')).s;
    expect(points.length - removeSpiralDecks(points).length).toBe(29 * 18);
    expect(tile.si.length - removeSpiralTile(tile).length).toBe(29 * 30);
    const nav = playableGrid(),
      floor = readStreetGround(tilesDir());
    for (const end of [spiral[0], spiral.at(-1)!]) {
      expect(nav.positionOpen(end)).toBe(true);
      expect(Math.abs(floor(end.x, end.z) - end.y)).toBeLessThan(0.06);
    }
    for (const p of spiral.slice(spiralJoin)) expect(Math.abs(floor(p.x, p.z) - p.y)).toBeLessThan(0.06);
    expect(floor(spiral[63].x, spiral[63].z)).toBeLessThan(31);
  },
);
