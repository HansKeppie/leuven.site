import { expect, it } from 'vitest';
import { nav, route } from './streetRoute.ts';
import { bankShrubs, streamWall } from '../../../shared/loosbeek.ts';
import valley from '../../../shared/loosbeek.json' with { type: 'json' };
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

it('follows Vengerstraat across the tile boundary and between the grass verges', () => {
  const distance = route(
    [
      [3930.1, 2120.8],
      [3943, 2127],
      [4006, 2150],
      [4033, 2160],
      [4046, 2164],
      [4079, 2173],
      [4091, 2176],
      [4105, 2178],
      [4133, 2182],
      [4154, 2184],
      [4191, 2184],
      [4242, 2183],
      [4328, 2180],
      [4338, 2179],
      [4350, 2179],
    ],
    'street',
    { peak: 0.05429, rise: -4.5766 },
  );
  expect(distance).toBeGreaterThan(429);
  route(
    [
      [4079.5, 2177],
      [4094, 2180.5],
      [4107, 2182.55],
      [4130, 2185.9],
      [4154, 2188.14],
      [4173, 2188],
      [4215, 2187.3],
      [4236, 2185.69],
      [4326, 2184.03],
    ],
    'path',
    { peak: 0.05511, rise: -3.33794 },
  );
});

it('keeps the stream wall beside a continuous pavement and both banks below the crossing', () => {
  const [x, z, u, v] = streamWall;
  expect(nav.positionOpen({ x: (x + u) / 2, z: (z + v) / 2 })).toBe(false);
  expect(nav.positionOpen({ x: 4316, z: 2350 })).toBe(false);
  expect(nav.positionOpen({ x: 4334, z: 2348 })).toBe(false);
  route(
    [
      [4341.8, 2290],
      [4323.56, 2349],
      [4314.5, 2379.9],
    ],
    'street',
    { peak: 0.08618, rise: -0.5551 },
  );
  route(
    [
      [4333.7, 2302],
      [4330.2, 2314],
      [4324.5, 2334],
      [4320.74, 2346.15],
      [4319.72, 2349.2],
      [4317.1, 2357.2],
      [4312.98, 2371.8],
    ],
    'path',
    { peak: 0.02325, rise: -0.32326 },
  );
  route(
    [
      [4339.7, 2310],
      [4329.7, 2342],
      [4327.34, 2349.2],
      [4324.8, 2357.2],
      [4320.36, 2371.8],
    ],
    'path',
    { peak: 0.10042, rise: -0.11854 },
  );
});

it('keeps the garden boundaries and bank shrubs off the public way', () => {
  for (const [, x, z, u, v] of valley.edges) {
    const mid = { x: (x + u) / 2, z: (z + v) / 2 };
    expect(nav.positionOpen(mid)).toBe(false);
    expect(oudebaanSurface(mid.x, mid.z)).toBe('grass');
  }
  for (const [x, z] of bankShrubs) {
    expect(oudebaanSurface(x, z)).toBe('grass');
    expect(nav.positionOpen({ x, z })).toBe(false);
  }
  expect(oudebaanSurface(4127, 2199)).toBe('path');
  expect(oudebaanSurface(4136, 2199)).toBe('grass');
  expect(oudebaanSurface(4127, 2241)).toBe('grass');
  expect(oudebaanSurface(4150, 2303)).toBe('grass');
});
