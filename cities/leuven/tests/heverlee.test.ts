import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import {
  atRamp,
  heverleeGrade,
  heightOnPlatform,
  rampFoot,
  rampTop,
  rampMiddle,
  halfRamp,
  crossingPosts,
} from '../../../shared/heverlee.ts';
import { localRail, platformWalk, railProfile } from '../../../shared/spoorlijn.ts';
import { playableGrid } from './playableGrid.ts';

it('opens only the railed exit to walkers and keeps the footway clear on both sides of the tracks', () => {
  const nav = playableGrid();
  for (const d of [rampMiddle - 0.6, rampMiddle, rampMiddle + 0.6]) {
    const p = atRamp(-37, d),
      q = atRamp(-42.48, d);
    platformWalk(1, p, q.x - p.x, q.z - p.z, true);
    expect(localRail(1, p).u).toBeCloseTo(-42.48, 4);
    for (let u = -42.36; u >= -55; u -= 0.04) {
      if (!nav.positionOpen(atRamp(u, d))) throw Error('Blocked at ' + [u, d]);
    }
  }
  for (const s of [-1, 1]) {
    const p = atRamp(-37, rampMiddle + s * halfRamp),
      q = atRamp(-43, rampMiddle + s * halfRamp);
    platformWalk(1, p, q.x - p.x, q.z - p.z, true);
    expect(localRail(1, p).u).toBeGreaterThan(-39.26);
    expect(nav.positionOpen(atRamp(-49, rampMiddle + s * halfRamp))).toBe(false);
  }
  for (const post of crossingPosts) expect(nav.positionOpen(post)).toBe(false);
  for (let z = 1920; z < 1948; z += 0.1) expect(nav.positionOpen({ x: -331, z })).toBe(true);
});

it('fits the pavement to all four rails and the ramp to both landings', () => {
  const terrain = (x: number, z: number) => 34.354 - 0.025 * (x + 326) + 0.007 * (z - 1932);
  const grade = heverleeGrade(terrain);
  let rails = 0;
  for (const p of railProfile(terrain).path) {
    if (p.z < 1910 || p.x < -333 || p.x > -316) continue;
    for (const d of [-0.718, 0.718, 3.825 - 0.718, 3.825 + 0.718]) {
      const x = p.x + d * Math.sin(p.yaw),
        z = p.z + d * Math.cos(p.yaw);
      expect(Math.abs(grade.pavement(x, z) + 0.011 - p.y)).toBeLessThan(0.002);
      rails++;
    }
  }
  expect(rails).toBeGreaterThan(16);
  for (const d of [rampMiddle - 1, rampMiddle, rampMiddle + 1]) {
    expect(grade.ramp(rampTop, d)).toBe(heightOnPlatform);
    const { x, z } = atRamp(rampFoot, d);
    expect(grade.ramp(rampFoot, d)).toBeCloseTo(grade.pavement(x, z), 5);
  }
});

it.runIf(tilesCity() === 'leuven')('holds the grade along the pavement and through each rail groove', () => {
  const ground = readStreetGround(tilesDir());
  for (const x of [-331, -326, -321, -317]) {
    for (let z = 1912; z < 1957; z += 0.1) {
      expect(Math.abs(ground(x, z) - ground(x, z + 0.1))).toBeLessThan(0.012);
    }
  }
});
