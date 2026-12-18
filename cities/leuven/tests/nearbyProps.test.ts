import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { belleVueLamp, fomarLamp } from '../../../shared/fittedFronts.ts';
import { nearbyProps, placeLamp, type StreetProp } from '../../../web/src/game/nearbyProps.ts';

it('keeps the edges inclusive and rechecks parked bikes inside a cached neighbourhood', () => {
  const props: StreetProp[] = [
    ['lamp', 109, -109, 0],
    ['bike', -61, -109, 90],
    ['lamp', 109.01, -109, 0],
    ['column', -85, -85, 0],
  ];
  const near = nearbyProps(props),
    missing = new Set<number>();
  const scratch = near(0, 0, missing);
  expect(scratch).toEqual([3]);
  expect(near(24, -24, missing)).toBe(scratch);
  expect(scratch).toEqual([0, 1]);
  missing.add(1);
  expect(near(24, -24, missing)).toEqual([0]);
  missing.clear();
  expect(near(24, -24, missing)).toEqual([0, 1]);
  expect(near(24.1, -24, missing)).toEqual([0, 2]);
  expect(near(3000, 0, missing)).toEqual([]);
});

it('centres the range check on the three fitted lamp positions', () => {
  const props: StreetProp[] = [
    ['lamp', -741.5, 2180.15, 0],
    ['lamp', 1276.94, -59.55, 0],
    ['lamp', 996.03, -141.4, 0],
  ];
  props.forEach(placeLamp);
  expect(props).toEqual([
    ['lamp', fomarLamp.x, fomarLamp.z, 0, 'waversebaan'],
    ['lamp', belleVueLamp.x, belleVueLamp.z, 0, 'belleVue'],
    ['column', 993.46, -140.74, 0],
  ]);
  const near = nearbyProps(props);
  expect(near(909, -140, new Set())).toEqual([2]);
});

const file = join(tilesDir(), 'street-props.json');
it.skipIf(!existsSync(file))('matches a full map scan in file order across jumps, long rides and small turns', () => {
  const props: StreetProp[] = JSON.parse(readFileSync(file, 'utf8'));
  props.forEach(placeLamp);
  const near = nearbyProps(props);
  const missing = new Set([12, 32, 89]);
  for (const [cx, cz] of [
    [1005, -132],
    [-3, 298],
    [75, 295],
    [-741, 2180],
    [1277, -60],
    [99, 78],
  ]) {
    for (let i = 0; i < 32; i++) {
      const x = cx + Math.sin(i * 0.2) * 48,
        z = cz + i * 3;
      const expected = [];
      for (let j = 0; j < props.length; j++) {
        const p = props[j];
        if (Math.abs(p[1] - x) <= 85 && Math.abs(p[2] - z) <= 85 && !missing.has(j)) expected.push(j);
      }
      expect(near(x, z, missing)).toEqual(expected);
    }
  }
});
