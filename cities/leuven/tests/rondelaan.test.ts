import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { playableGrid } from './playableGrid.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { rondX, rondZ, rondPole, rondHouses } from '../../../shared/rondelaan.ts';
import { cycleMotion, cycleStep, mount, wheelbase } from '../../../web/src/game/cycling.ts';
import { rondFront } from '../../../web/src/game/rondelaan.ts';

const dir = tilesDir();
const terrain = tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')) ? readStreetGround(dir) : () => 48;
const nav = playableGrid();
const west = [
  [-24, 11.12],
  [-15, 7.37],
  [-8, 4.52],
  [-5, 3],
  [-3.22, 0.93],
  [-2.65, -2.77],
  [-3.24, -9.6],
  [-4.71, -19.7],
  [-5.22, -29.3],
];
const east = [
  [21, -5.66],
  [12, -3.33],
  [6, -1.34],
  [2.5, -0.88],
  [-0.42, -1.76],
  [-2.49, -4.65],
  [-3.24, -9.6],
  [-4.71, -19.7],
  [-5.22, -29.3],
];
for (const fps of [20, 60])
  it('rides both turns in and out of Rondelaan with both tyres on the carriageway at ' + fps + ' fps', () => {
    let maxRise = 0;
    for (const path of [west, east, [...west].reverse(), [...east].reverse()]) {
      const [x0, z0] = path[0];
      const p = {
        x: rondX + x0,
        z: rondZ + z0,
        yaw: Math.atan2(x0 - path[1][0], z0 - path[1][1]),
        velocity: 0,
        riding: true,
        pitch: 0,
      };
      expect(mount(nav, p, p.yaw)).toBe(p.yaw);
      const bike = cycleMotion(p.yaw);
      const heights = [0, 0];
      let i = 1;
      for (let frame = 0; frame < fps * 19 && i < path.length; frame++) {
        const dx = rondX + path[i][0] - p.x,
          dz = rondZ + path[i][1] - p.z;
        const yaw = Math.atan2(-dx, -dz);
        cycleStep(bike, nav, terrain, p, { yaw, pitch: 0, forward: 0.72, strafe: 0, sprint: false }, 1 / fps);
        if (Math.hypot(dx, dz) < (i === path.length - 1 ? 0.46 : 1.55)) i++;
        for (const wheel of [0, 1]) {
          const d = wheel * wheelbase - 0.53;
          const x = p.x - Math.sin(p.yaw) * d,
            z = p.z - Math.cos(p.yaw) * d;
          if (oudebaanSurface(x, z) !== 'street') throw new Error('left road at ' + [x, z]);
          const y = terrain(x, z);
          if (frame) maxRise = Math.max(maxRise, Math.abs(y - heights[wheel]));
          heights[wheel] = y;
        }
      }
      expect(i).toBe(path.length);
    }
    expect(maxRise).toBeLessThan(0.008);
  });
it('leaves room to pass the surveyed pole and keeps the windows outside each wall', () => {
  expect(nav.positionOpen(rondPole)).toBe(false);
  for (const house of rondHouses) {
    const { body, glass } = rondFront(house);
    body.computeBoundingBox();
    glass.computeBoundingBox();
    expect(glass.boundingBox!.max.z).toBeGreaterThan(0.38);
    expect(glass.boundingBox!.min.z).toBeLessThan(-8);
    expect(body.attributes.position.array.every(Number.isFinite)).toBe(true);
    body.dispose();
    glass.dispose();
  }
});
