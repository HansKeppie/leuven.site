import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { crossingPosts } from '../../../shared/heverlee.ts';
import { localRail } from '../../../shared/spoorlijn.ts';
import { cycleMotion, cycleStep, mount, wheelbase } from '../../../web/src/game/cycling.ts';
import { northSouthRide as points, rideControls } from '../bake/northSouthRide.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const ground = tilesCity() === 'leuven' ? readStreetGround(tilesDir()) : () => 0;
const steer = rideControls();

it.each([20, 60])('rides Vaartkom to Heverlee on one bicycle at %i fps', (fps) => {
  const { x, z } = points[0];
  const yaw = Math.atan2(x - points[1].x, z - points[1].z);
  const p = { x, z, yaw, pitch: 0, velocity: 0, riding: false };
  expect(mount(nav, p, yaw)).toBe(yaw);
  const bike = cycleMotion(yaw);
  const visits = [points[0].name];
  let reached = 0, metres = 0;
  for (let i = 1, frame = 0; i < points.length; frame++) {
    const input = steer(points, i, p.x, p.z, p.yaw, p.velocity);
    if (input.passed) {
      if (points[i].name) visits.push(points[i].name);
      reached = frame;
      i++;
      continue;
    }
    const { x, z } = p;
    if (frame - reached > fps * 30) throw Error(`Blocked at (${x}, ${z}) towards ${JSON.stringify(points[i])}`);
    cycleStep(bike, nav, ground, p, { ...input, yaw: p.yaw, pitch: 0 }, 1 / fps);
    const step = Math.hypot(p.x - x, p.z - z);
    if (step > 12.5 / fps + 1e-6) throw Error('Position jumped near ' + [x, z]);
    metres += step;
  }
  expect(visits).toEqual(['Vaartkom', 'Vaartstraat', 'Vismarkt', 'Naamsestraat', 'Naamsepoort', 'Heverlee']);
  expect(metres).toBeGreaterThan(3180);
  expect(metres).toBeLessThan(3250);
});

// The last crossing squeezes between the ramp rails and the signal post.
// Ride through all four rail grooves with both tyres, then reverse direction.
it('passes the Heverlee crossing in both directions with room for steering drift', () => {
  for (const post of crossingPosts) expect(nav.positionOpen(post)).toBe(false);
  for (const x of [-331.2, -331, -330.8]) for (const direction of [-1, 1]) {
    const yaw = direction === 1 ? Math.PI : 0;
    const p = { x, z: direction === 1 ? 1920 : 1952, yaw, pitch: 0, velocity: 0, riding: false };
    const bike = cycleMotion(yaw);
    const previous = [0, 0];
    const crossed = [new Set<number>(), new Set<number>()];
    for (let frame = 0; frame < 60 * 9; frame++) {
      cycleStep(bike, nav, ground, p, { yaw, pitch: 0, forward: 1, strafe: 0, sprint: false }, 1 / 60);
      for (const wheel of [0, 1]) {
        const z = p.z + direction * (wheel * wheelbase - 0.53);
        const d = localRail(1, { x, z }).d;
        if (!nav.positionOpen({ x, z })) throw Error('Blocked tyre at ' + [x, z]);
        if (frame) for (const rail of [-0.718, 0.718, 3.825 - 0.718, 3.825 + 0.718]) {
          if ((previous[wheel] - rail) * (d - rail) <= 0) crossed[wheel].add(rail);
        }
        previous[wheel] = d;
      }
      if (direction * (p.z - 1936) >= 16) break;
    }
    expect(direction * (p.z - 1936)).toBeGreaterThanOrEqual(16);
    expect(crossed.map((s) => s.size)).toEqual([4, 4]);
  }
});
