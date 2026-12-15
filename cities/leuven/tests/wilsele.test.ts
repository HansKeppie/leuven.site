import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { wilseleRoad as sections, wilselePath } from '../../../shared/wilsele.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { crossings, wilseleRoad } from '../bake/wilseleRoad.ts';
import { playableGrid } from './playableGrid.ts';

describe.runIf(tilesCity() === 'leuven')('Wilsele road crossings', () => {
  const sources: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const services = sources.filter((route) => route.line === '4a').map(streetRoute);

  it('uses the existing avenue edges over the water without duplicating its traffic lanes', () => {
    const { s, before, after } = wilseleRoad(crossings[0]);
    for (const [j, i] of [16429, 16431, 16433, 16447, 16449].entries()) {
      const row = [i, i + 1].flatMap((k) => [1500 + s.op[k * 4] / 16, -3500 + s.op[k * 4 + 2] / 16]);
      expect(row).toEqual(sections[j]);
      expect(Array.from(s.oa.slice(i * 4, i * 4 + 4))).toEqual([31, 0, 34, 2]);
      expect(s.osurface[i]).toBe(17);
    }
    expect(after.segments).toEqual(before.segments);
    expect(before.elevation(1068, -3837, true)).toBeUndefined();
    expect(after.elevation(1068, -3837, true)).toBeGreaterThan(16.3);
    expect(wilselePath({ x: 1068, z: -3837 })).toBe(true);
    expect(wilselePath({ x: 1062, z: -3838 })).toBe(false);
  });

  it('covers the 28 clipped road points and moves all eight off-deck positions onto their own bridge', () => {
    const rows = readFileSync('cities/leuven/wilsele-gaps-before.csv', 'utf8').trim().split('\n').slice(1);
    const [avenue, split] = crossings.map(wilseleRoad);
    const paths = new Map(services.map((r) => [r.destination, new Path(r.points)]));
    let clipped = 0, moved = 0;
    for (const row of rows) {
      const [, destination, d, x, z, raw] = row.split(',');
      const road = raw === 'missing' ? split : avenue;
      expect(road.before.elevation(+x, +z, true), row).toBeUndefined();
      if (road === avenue) {
        expect(road.after.elevation(+x, +z, true), row).toBeDefined();
        clipped++;
      } else {
        expect(road.after.elevation(+x, +z, true), row).toBeUndefined();
        moved++;
      }
      const lane = paths.get(destination)!.at(+d, 1.42);
      expect(road.after.elevation(lane.x, lane.z, true), row).toBeDefined();
    }
    expect([clipped, moved]).toEqual([28, 8]);
  });

  it.each(crossings)('supports both buses across $name at 5 cm intervals', (site) => {
    const { after } = wilseleRoad(site);
    const floor = readStreetGround(tilesDir());
    const nav = playableGrid();
    expect(services.length).toBe(2);
    for (const route of services) {
      const path = new Path(route.points);
      const centre = path.nearest(site).at;
      let error = 0, step = 0, previous = 0, unsupported = 0, blocked = 0;
      for (let k = -700; k <= 700; k++) {
        const distance = centre + k * 0.05;
        const { x, z, heading } = new BusTrip(route, path, distance).position;
        const sin = Math.sin(heading), cos = Math.cos(heading);
        const y = floor(x, z);
        if (k > -700) step = Math.max(step, Math.abs(y - previous));
        previous = y;
        const lane = path.at(distance, 1.42);
        if (after.elevation(lane.x, lane.z, true) === undefined) unsupported++;
        // Cover the body width beyond the two tyre centres on each axle.
        for (const f of [-3.04, 0, 3.1]) for (const side of [-1.25, 0, 1.25]) {
          const u = x + sin * f + cos * side, v = z + cos * f - sin * side;
          const h = after.elevation(u, v, true);
          if (h === undefined) unsupported++;
          else error = Math.max(error, Math.abs(h - floor(u, v)));
          if (!nav.positionOpen({ x: u, z: v })) blocked++;
        }
      }
      expect(unsupported, route.destination).toBe(0);
      expect(blocked, route.destination).toBe(0);
      expect(error, route.destination).toBeLessThan(0.0001);
      expect(step, route.destination).toBeLessThan(0.01);
    }
  });
});
