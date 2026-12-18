import { it, expect } from 'vitest';
import { Vector3 } from 'three';
import { cafeRay } from '../../../web/src/game/cafeSun.ts';
import { streetSceneTime } from '../../../web/src/game/streetSky.ts';
import { sunMoon } from '../../../web/src/engine/sky.ts';
import { cafePlan } from '../../../shared/werf.ts';
import { cafeBays } from '../../../web/src/game/roomVisibility.ts';

const june = Date.UTC(2026, 5, 21);
const vector = (time: number) => {
  const { sun } = sunMoon(time);
  const az = (sun.az * Math.PI) / 180,
    alt = (sun.alt * Math.PI) / 180;
  return new Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
};
const morning = streetSceneTime('morning', june);
const ray = (time: number, cloud = 0, rain = 0) => cafeRay(new Vector3(), vector(time), cloud, rain);

it('moves the patch from the same pane across the room, then under the canopy', () => {
  const [left] = cafeBays[1];
  function patch(time: number) {
    const beam = ray(time);
    const depth = (1.68 - cafePlan.floor) / beam.y;
    return { u: left - 0.43 - depth * beam.x, d: 0.212 - depth, lip: 1.68 + beam.y * (1.611 - 0.212) };
  }
  const early = patch(june + 5 * 3600000),
    middle = patch(morning),
    later = patch(june + 6.5 * 3600000);
  expect(early.d).toBeLessThan(middle.d);
  expect(middle.d).toBeLessThan(later.d);
  expect(early.u - middle.u).toBeGreaterThan(0.3);
  expect(later.lip).toBeLessThan(2.978);
  expect(patch(june + 7.5 * 3600000).lip).toBeGreaterThan(2.978);
  expect(ray(streetSceneTime('day', june)).z).toBe(0);
});

it('passes light through the lower sash onto the table but leaves a clear shadow in rain or darkness', () => {
  const [tableX, tableZ] = cafePlan.tables[2];
  const beam = ray(morning);
  const x = tableX + (0.212 - tableZ) * beam.x;
  const y = cafePlan.floor + 0.8195 + (0.212 - tableZ) * beam.y;
  const [centre, width] = cafeBays[2];
  expect(Math.abs(x - centre)).toBeLessThan(width / 2 - 0.038);
  // The centre of the table sits under the horizontal bar. Its front
  // edge still sees the lower pane on the other side of that shadow.
  expect(Math.abs(y - 1.9345)).toBeLessThan(0.031);
  const front = y - 0.32 * beam.y;
  expect(front).toBeGreaterThan(0.907);
  expect(front).toBeLessThan(1.903);
  expect(beam.z).toBeGreaterThan(0.8);
  expect(ray(morning, 0.66).z).toBeLessThan(beam.z);
  expect(ray(morning, 0.95).z).toBe(0);
  expect(ray(morning, 0, 1).z).toBe(0);
  expect(ray(streetSceneTime('night', june)).z).toBe(0);
});
