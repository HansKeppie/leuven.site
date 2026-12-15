import { expect, it } from 'vitest';
import { tilesCity } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { approaches, enclosed, flood, pockets, start } from '../bake/boundarySurvey.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps blocked, isolated and connected samples distinct at row ends and narrow barriers', () => {
  const cells = Uint8Array.of(
    1, 1, 1,
    1, 0, 0,
    0, 1, 1,
  );
  expect(flood(cells, 3, 2, (i, j) => i !== 1 || j !== 0)).toBe(2);
  expect([...cells]).toEqual([1, 2, 2, 1, 0, 0, 0, 1, 1]);
  expect(() => flood(cells, 3, 4, () => true)).toThrow('blocked');
});

it('allows a short walk at each district point and stops outward travel at all five limits', () => {
  const nav = playableGrid();
  expect(nav.positionOpen(start)).toBe(true);
  for (const [area, road, [x, z], [ex, ez], [ox, oz]] of approaches) {
    const length = Math.hypot(ox - ex, oz - ez);
    const dx = (ox - ex) / length, dz = (oz - ez) / length;
    expect(nav.positionOpen({ x, z }), area).toBe(true);
    expect(clearPath(nav, { x, z }, { x: x + 5 * dx, z: z + 5 * dz }), area).toBe(true);
    expect(nav.positionOpen({ x: ox, z: oz }), road).toBe(false);
    expect(nav.index({ x: ox, z: oz }), road).toBe(-1);
    const p = { x: ex, z: ez };
    expect(nav.positionOpen(p), road).toBe(true);
    // Walk the same 22 m in frame-sized steps. A single large move
    // subdivides differently when the optional fine wall mask is absent
    // and can stop a coarse-grid walker over half a metre short.
    for (let frame = 0; frame < 110; frame++) nav.move(p, dx * 0.2, dz * 0.2);
    expect(nav.positionOpen(p), road).toBe(true);
    expect(nav.index({ x: p.x + 2 * dx, z: p.z + 2 * dz }), road).toBe(-1);
    expect(nav.positionOpen({ x: p.x + 0.4 * dx, z: p.z + 0.4 * dz }), road).toBe(false);
  }
});

it.skipIf(tilesCity() !== 'leuven')('isolates the three marked pockets at 12.5 cm and lets a visitor leave Grote Markt', () => {
  const nav = playableGrid();
  for (const [name, x, z] of pockets) expect(enclosed(nav, x, z), name).toBeGreaterThan(1);
  expect(enclosed(nav, start.x, start.z)).toBe(false);
});
