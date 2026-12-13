import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetFixtures, readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';

const city = 'cities/leuven/static';
const navFile = join(tilesDir(), 'game-nav.json');
const { details } = readStreetLayouts(city);

it.skipIf(!existsSync(navFile)).each(details!.shelters.filter(s => s.bench))(
  'blocks the glass at shelter $way and leaves both ends open', ({ supports: [[ax, az], [bx, bz]] }) => {
    const nav = readWalkGrid(navFile, readStreetFixtures(city));
    const length = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / length, uz = (bz - az) / length;
    // Walk perpendicular to the pane, starting 85 cm behind it.
    function cross(along: number) {
      const x = ax + along * ux, z = az + along * uz;
      const runner = { x: x + 0.85 * uz, z: z - 0.85 * ux };
      expect(nav.positionOpen(runner)).toBe(true);
      for (let i = 0; i < 60; i++) nav.move(runner, -0.025 * uz, 0.025 * ux);
      return (runner.z - z) * ux - (runner.x - x) * uz;
    }
    for (const t of [0.15, 0.5, 0.85]) expect(cross(length * t)).toBeLessThan(-0.25);
    for (const along of [-0.65, length + 0.65]) expect(cross(along)).toBeCloseTo(0.65);
  },
);

it('places even single-post fixtures at finite coordinates for collision checks', () => {
  const fixtures = readStreetFixtures(city);
  expect(fixtures.filter(f => !Number.isFinite(f.x) || !Number.isFinite(f.z))).toEqual([]);
  const pump = details!.civicFurnishings!.find(([name]) => name === 'Sint-Janspomp')!;
  expect(fixtures).toContainEqual(expect.objectContaining({ x: pump[1], z: pump[2], radius: pump[5] }));
});
