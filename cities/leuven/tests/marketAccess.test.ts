import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { marketAccess, throughTraffic } from '../../../web/src/game/marketTraffic.ts';
import { oudeMarktWay } from '../../../web/src/game/squareWalks.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';

type Way = {
  id: number;
  direct: boolean;
  tags: Record<string, string>;
  route: number | null;
  points: [number, number][];
};
const { timed, ways }: { timed: number[]; ways: Way[] } =
  JSON.parse(readFileSync('cities/leuven/tests/market-access.json', 'utf8'));
const streets: StreetRoute[] =
  JSON.parse(gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString());
function route(id: number) {
  const [mode, one, name, points] = streets[id];
  const source = new Path(points);
  const local = name === 'Oude Markt' && oudeMarktWay(points);
  const r = { name, oneway: !!one, ...(local || { mode, path: source }) };
  return { ...r, source, access: marketAccess(r) } as const;
}

it('checks every source segment and both directions, including the ring approaches', () => {
  const count = { direct: 0, ring: 0 };
  const generated = new Set<number>();
  for (const { id, tags, points, direct, route: key } of ways) {
    const source = new Path(points);
    const r = key === null ? undefined : route(key);
    if (r) {
      expect(r.name).toBe(tags.name ?? '');
      generated.add(key!);
    } else {
      const dropped = tags.area === 'yes' || ['steps', 'service'].includes(tags.highway) ||
        source.length < (tags.highway === 'residential' ? 55 : 28);
      expect(dropped, 'Unmatched way ' + id).toBe(true);
    }
    for (let i = 1; i < points.length; i++) {
      count[direct ? 'direct' : 'ring']++;
      const [x, z] = points[i - 1], [u, v] = points[i];
      expect(Math.hypot(u - x, v - z)).toBeGreaterThan(0);
      if (!r) continue;
      const mid = r.source.nearest({ x: (x + u) / 2, z: (z + v) / 2 });
      expect(mid.distance, 'Rebake changed way ' + id).toBeLessThan(0.25);
      const heading = r.source.at(mid.at).heading;
      const along = (u - x) * Math.sin(heading) + (v - z) * Math.cos(heading);
      for (const direction of [-1, 1]) {
        const reverse = tags.oneway === 'yes' && along * direction < 0;
        if (reverse || tags.motorcar === 'no' || tags.motor_vehicle === 'no' ||
            ['pedestrian', 'cycleway', 'footway', 'living_street'].includes(tags.highway)) {
          expect(throughTraffic(r, 'driving', direction, 7), 'Car on ' + id).toBe(false);
        }
        if (['no', 'use_sidepath'].includes(tags.foot) || tags.highway === 'cycleway')
          expect(throughTraffic(r, 'walking', direction, 12), 'Walker on ' + id).toBe(false);
        if (['no', 'use_sidepath'].includes(tags.bicycle) || (reverse && tags['oneway:bicycle'] !== 'no'))
          expect(throughTraffic(r, 'cycling', direction, 10), 'Rider on ' + id).toBe(false);
        if (timed.includes(key!) || tags['bicycle:conditional'])
          expect(throughTraffic(r, 'cycling', direction, 12), 'Noon rider on ' + id).toBe(false);
      }
    }
  }
  expect(count).toEqual({ direct: 768, ring: 40 });
  expect(generated.size).toBe(27);
});

it('uses the Leuven street clock for the shopping zone while keeping two-way riding on Oude Markt', () => {
  for (const direction of [-1, 1]) {
    for (const hour of [10.99, 11, 12, 18.49, 18.5, 23]) {
      for (const id of timed) {
        const expected = id !== 3895 && (hour < 11 || hour >= 18.5);
        expect(throughTraffic(route(id), 'cycling', direction, hour)).toBe(expected);
        expect(throughTraffic(route(id), 'walking', direction, hour)).toBe(true);
      }
      for (const id of [3913, 3914, 3915]) {
        expect(throughTraffic(route(id), 'cycling', direction, hour)).toBe(id !== 3915);
        expect(throughTraffic(route(id), 'walking', direction, hour)).toBe(true);
        expect(throughTraffic(route(id), 'driving', direction, hour)).toBe(false);
      }
    }
  }
  expect(throughTraffic(route(3270), 'cycling', 1, 12)).toBe(true);
  expect(throughTraffic(route(4059), 'cycling', -1, 12)).toBe(true);
  expect(throughTraffic(route(4059), 'driving', -1, 12)).toBe(false);
});
