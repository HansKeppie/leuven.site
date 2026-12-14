import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { neighbourhoodName as name } from '../../../web/src/game/oudebaanStreets.ts';
import { clearPath } from '../../../shared/game.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

it('names both Korbeekhof streets, the Rozenlaan footpath and the Oudebaan bookmarks', () => {
  for (const [x, z, n] of [
    [4255.99, 2016.72, 'Oudebaan'],
    [4200.1, 2019.38, 'Oudebaan'],
    [4350, 2006, 'Oudebaan'],
    [4367.68, 1944.04, 'Bierbeekstraat'],
    [4347, 2003, 'Oudebaan'],
    [4325, 2006, 'Oudebaan'],
    [4143.02, 2023.31, 'Oudebaan'],
    [3981.99, 2053.98, 'Oudebaan'],
    [4104.96, 2178.22, 'Vengerstraat'],
    [4319.72, 2349.2, 'Bierbeekstraat'],
    [4086.03, 1928.39, 'Rozenlaan'],
    [4035.9, 1856.6, 'Rozenlaan'],
    [3981.03, 1969.73, 'Rondelaan'],
    [3866.97, 2048, 'Vengerhof'],
    [3874.31, 1971.45, 'Vengerhof'],
    [3913.88, 1975.5, 'Vengerhof'],
    [4295.07, 1898.81, 'Tiensesteenweg'],
    [4437.87, 2055.75, 'Korbeekhof'],
    [-3162, 2238, 'Korbeekhof'],
  ] as const)
    expect(name(x, z), x + ',' + z).toBe(n);
  // Disconnected ways with the same name must never be joined through town.
  expect(name(0, 2185)).toBe('');
  expect(name(48, 98)).toBe('');
  expect(name(4200, 2052)).toBe('');
});
it('keeps the through street at each junction, then changes once on turning', () => {
  const nav = playableGrid();
  for (const [x, z, through, u, v, side] of [
    [3862.87, 2082.24, 'Oudebaan', 3864.19, 2069.24, 'Vengerhof'],
    [3895.23, 2101.62, 'Oudebaan', 3906, 2107, 'Vengerstraat'],
    [4011.89, 2039.73, 'Oudebaan', 4008.63, 2027.23, 'Rondelaan'],
    [4090.99, 2026.89, 'Oudebaan', 4090.21, 2014, 'Rozenlaan'],
    [4366, 2004.3, 'Bierbeekstraat', 4352, 2005.78, 'Oudebaan'],
    [4382.4, 2180, 'Bierbeekstraat', 4369, 2179.53, 'Vengerstraat'],
    [4511, 2170.7, 'Pastoriestraat', 4504.4, 2158.4, 'Korbeekhof'],
    [-3191.7, 2216.8, 'Toverberg', -3181.11, 2223.9, 'Korbeekhof'],

    [4366.7, 1925.65, 'Tiensesteenweg', 4367.68, 1944.04, 'Bierbeekstraat'],
    [4366.7, 1925.65, 'Tiensesteenweg', 4367.4, 1896, 'Koning Albertlaan'],
    [4386.5, 2212.6, 'Bierbeekstraat', 4402, 2211.4, 'Pastoriestraat'],
    [4004.9, 2149.9, 'Vengerstraat', 4005, 2164, 'Pimberg'],
  ] as const) {
    const names: string[] = [];
    expect(clearPath(nav, { x, z }, { x: u, z: v }), side + ' at ' + x).toBe(true);
    for (let i = 0; i <= 100; i++) {
      const n = name(x + ((u - x) * i) / 100, z + ((v - z) * i) / 100);
      if (n !== names.at(-1)) names.push(n);
    }
    expect(names, side + ' at ' + x).toEqual([through, side]);
  }
});
it('holds the name for the full bend, loops and adjoining streets', () => {
  const roads: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  let distance = 0;
  for (const [, , street, points] of roads) {
    if (
      ![
        'Oudebaan',
        'Tiensesteenweg',
        'Rondelaan',
        'Rozenlaan',
        'Korbeekhof',
        'Vengerstraat',
        'Bierbeekstraat',
        'Pastoriestraat',
        'Vengerhof',
      ].includes(street)
    )
      continue;
    let walked = 0;
    const lengths = points.map(([x, z], i) => (i ? Math.hypot(x - points[i - 1][0], z - points[i - 1][1]) : 0));
    const length = lengths.reduce((a, b) => a + b, 0);
    for (let j = 1; j < points.length; j++) {
      const [a, b] = points[j - 1],
        [u, v] = points[j],
        d = lengths[j];
      for (let i = 0.1; i < d; i += 0.2) {
        const x = a + ((u - a) * i) / d,
          z = b + ((v - b) * i) / d;
        if (street !== 'Korbeekhof' && (x < 3815 || x > 4555 || z < 1782 || z > 2375)) continue;
        if (Math.min(walked + i, length - walked - i) < 10) continue;
        expect(name(x, z), x + ',' + z).toBe(street);
        distance += 0.2;
      }
      walked += d;
    }
  }
  expect(distance).toBeGreaterThan(2200);
});
