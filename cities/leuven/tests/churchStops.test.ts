import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { atChurch, churchPoint } from '../../../shared/sintMichiel.ts';
import { boardingPoint, BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { churchStops } from './fixtures/churchStops.ts';
import { playableGrid } from './playableGrid.ts';

const source: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const nav = playableGrid();

it.each(churchStops)(
  'places the front door and marker at platform $code towards $direction',
  ({ direction, sequence, from, lat, lon }) => {
    const route = streetRoute(source.find((r) => r.line === '2' && r.destination === direction)!);
    const index = sequence - 1;
    expect(route.stops[index - 1][1]).toBe(from);
    expect(route.stops[index][1]).toBe('Sint-Michielskerk');
    const trip = new BusTrip(route, new Path(route.points), 0);
    trip.arrive(index);
    const p = trip.exit((q) => nav.positionOpen(q));
    const { x, z, heading } = trip.position;
    const dx = p.x - x,
      dz = p.z - z;
    expect(dx * Math.sin(heading) + dz * Math.cos(heading)).toBeCloseTo(4.49);
    expect(-dx * Math.cos(heading) + dz * Math.sin(heading)).toBeGreaterThan(1.9);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.1);
    const marker = boardingPoint({ route, index }, (q) => nav.positionOpen(q));
    expect(marker).toMatchObject({ x: p.x, z: p.z });
    const steps = churchPoint(0, 4);
    expect(atChurch(steps)).toBe(true);
    expect(clearPath(nav, p, steps, 0.05)).toBe(true);
  },
);
