import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { dimensions, type Detail, type Site } from '../../../shared/livingCity.ts';
import { readStreetWater, streetSupport, type StreetProp } from '../bake/streetWater.ts';

it('checks rotated tyre contacts and requires a deck higher than the water', () => {
  const triangle = (height: number) => new SurfaceTriangles(new Float32Array([
    -2, -.4, height, 2, -.4, height, 0, -4, height,
  ]));
  const shore = streetSupport(triangle(2), triangle(1));
  expect(shore.prop(['bike', 0, 0, 0])).toBe(true);
  expect(shore.prop(['bike', 0, 0, 90])).toBe(false);
  expect(shore.prop(['barrier', 0, 0, 90])).toBe(false);
  expect(shore.detail(['bank', 0, 0, Math.PI / 2, 0])).toBe(false);
  expect(shore.detail(['river', 0, -1, 0, 0])).toBe(true);
  expect(streetSupport(triangle(2), triangle(3)).prop(['bike', 0, 0, 90])).toBe(true);
});

const dir = tilesDir();
it.skipIf(!existsSync(join(dir, 'street-props.json')))('keeps street fixtures off open water across Leuven', () => {
  const support = readStreetWater(dir);
  const props: StreetProp[] = JSON.parse(readFileSync(join(dir, 'street-props.json'), 'utf8'));
  const details: Detail[] = JSON.parse(readFileSync('cities/leuven/static/game/dressing.json', 'utf8'));
  const sites: Site[] = JSON.parse(readFileSync('cities/leuven/static/game/living.json', 'utf8'));
  expect(support.dry(-142.4, -11.89)).toBe(false);
  expect(props).toContainEqual(['bike', 410.31, -973.89, 196]); // Vaartkom pier
  expect(props.filter(row => !support.prop(row))).toEqual([]);
  expect(details.filter(row => !support.detail(row))).toEqual([]);
  const unsupported = sites.filter(([kind, x, z, yaw]) => {
    const [width, depth] = dimensions[kind];
    for (const u of [-width / 2, 0, width / 2]) {
      for (const v of [-depth / 2, 0, depth / 2]) {
        if (!support.dry(x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw))) return true;
      }
    }
    return false;
  });
  expect(unsupported).toEqual([]);
});
