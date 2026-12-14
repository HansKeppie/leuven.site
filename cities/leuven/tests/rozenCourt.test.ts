import { expect, it } from 'vitest';
import { nav, route } from './streetRoute.ts';
import { roseX, roseZ, roseLamps } from '../../../shared/rozenCourt.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import plots from '../../../shared/rozenCourt.json' with { type: 'json' };

function section(points: number[][], expected: 'street' | 'path' = 'street') {
  return route(
    points.map(([a, b]) => [roseX + a, roseZ + b]),
    expected,
    0.045,
  );
}
it('joins the Oudebaan kerbs across the tile seam and loops around the oval', () => {
  section([
    [10, 95],
    [6.25, 18],
    [6, 10],
    [10, 7.5],
    [30, 6],
    [35.3, 4.7],
    [36.3, 1.3],
    [34, -2],
    [31, -3],
    [8, -4],
    [2, -3],
    [6, 10],
  ]);
  section(
    [
      [13.5, 2],
      [31.45, 1.5],
    ],
    'path',
  );
});
it('keeps the turn open and continues on foot between the gardens to Tiensesteenweg', () => {
  section([
    [6.25, 17],
    [4.5, 2],
    [-8, -5],
    [-54, -13.1],
    [-59.2, -16.5],
    [-60, -21],
    [-55, -52],
    [-51.6, -71.8],
    [-45.8, -73.25],
  ]);
  const distance = section(
    [
      [-44.1, -73.4],
      [-30.7, -109.04],
      [-29.2, -113.19],
    ],
    'path',
  );
  expect(distance).toBeGreaterThan(42);
  for (const [a, b] of roseLamps) expect(nav.positionOpen({ x: roseX + a, z: roseZ + b })).toBe(false);
});
it('keeps every garden boundary solid and out of the street', () => {
  for (const [, x, z, u, v] of plots.edges) {
    const mid = { x: (x + u) / 2, z: (z + v) / 2 };
    expect(nav.positionOpen(mid)).toBe(false);
    expect(oudebaanSurface(mid.x, mid.z)).not.toBe('street');
  }
});
