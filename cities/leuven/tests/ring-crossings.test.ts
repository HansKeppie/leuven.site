import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';

const dir = tilesDir();
describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Leuven ring-road traversal', () => {
  const crossings = [
    { site: 'Geldenaaksevest', x: 821.44, z: 864.73, az: 127.5 },
    { site: 'Tervuursevest', x: -572.06, z: 900.73, az: 237.1 },
    { site: 'Diestsevest', x: 782.44, z: -491.27, az: 54.8 },
  ];
  it.each(crossings)('joins both sides of $site', ({ x, z, az }) => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    const start = { x, z }, runner = { ...start };
    const angle = az * Math.PI / 180;
    const dx = 27 * Math.sin(angle), dz = -27 * Math.cos(angle);
    expect(nav.positionOpen(start)).toBe(true);
    nav.move(runner, dx, dz);
    expect(runner.x).toBeCloseTo(x + dx, 5);
    expect(runner.z).toBeCloseTo(z + dz, 5);
    nav.move(runner, -dx, -dz);
    expect(runner.x).toBeCloseTo(x, 5);
    expect(runner.z).toBeCloseTo(z, 5);
  });

  it('retains the old clearance survey boundary on Geldenaaksebaan underneath free roam', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    const outline = nav.grid.boundary!;
    expect(outline[0]).toEqual(outline.at(-1));
    expect(outline.length).toBeGreaterThan(50);
    const start = { x: 744.8, z: 1544.61 };
    expect(nav.positionOpen(start)).toBe(true);
    nav.move(start, 1.97, 27);
    expect(start.z).toBeCloseTo(1556.5, 0);
    expect(nav.positionOpen({ x: 745.7, z: 1558 })).toBe(false);
  });
});
