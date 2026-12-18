import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { clinicRoof, clinicSeats, clinicStop, clinicCrossing, platformPoint } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { type Point, clearPath } from '../../../shared/game.ts';
import { boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import { type BusRoute } from '../../../web/src/game/routes.ts';
import { searchTerms } from '../../../web/src/game/discover.ts';
import { landmarks, guideDirections } from '../../../web/src/game/guide.ts';
import { clinicRoute } from '../../../web/src/game/clinicRoute.ts';
import { playableGrid } from './playableGrid.ts';

it('matches the actual bus exit, the shelter and both open ends of the walkway', () => {
  const nav = playableGrid();
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const route = streetRoute(routes.find((r) => r.line === '11' && r.destination === 'Binnenringbus')!);
  const index = route.stops.findIndex(([, s]) => s === clinicStop.name);
  const exit = boardingPoint({ route, index }, (p) => nav.positionOpen(p))!;
  expect(exit.x).toBeCloseTo(clinicStop.x, 4);
  expect(exit.z).toBeCloseTo(clinicStop.z, 4);
  expect(clearPath(nav, platformPoint(-clinicRoof.half - 1, 0), platformPoint(clinicRoof.half + 1, 0))).toBe(true);
  for (const u of clinicSeats) {
    expect(nav.positionOpen(platformPoint(u, -1.33))).toBe(false);
    expect(nav.positionOpen(platformPoint(u, -1.72))).toBe(false);
  }
  expect(clearPath(nav, exit, clinicCrossing[0])).toBe(true);
});

it('routes both ways across the bus lane and all the way to the public entrance', () => {
  const nav = playableGrid();
  function verify(a: Point, b: Point, name: string, stops: Point[]) {
    const it = clinicRoute(nav, a, b);
    let result = it.next();
    while (!result.done) result = it.next();
    const points = result.value!;
    expect(points[0]).toEqual(a);
    expect(points.at(-1)).toEqual(b);
    expect(points.filter((p) => clinicCrossing.includes(p))).toEqual(stops);
    const pedestrian = { ...a };
    for (const p of points.slice(1)) {
      const dx = p.x - pedestrian.x,
        dz = p.z - pedestrian.z;
      const n = Math.ceil(Math.hypot(dx, dz) / 0.16);
      for (let i = 0; i < n; i++) nav.move(pedestrian, dx / n, dz / n);
      expect(Math.hypot(pedestrian.x - p.x, pedestrian.z - p.z)).toBeLessThan(0.02);
    }
    const guide = guideDirections(),
      target = { ...b, name };
    let route;
    for (let i = 0; i < 80 && !route; i++) route = guide(nav, a, target);
    const coords = ({ x, z }: Point) => [x, z];
    expect(route?.path.map(coords)).toEqual(points.map(coords));
    expect(route?.metres).toBeGreaterThan(475);
    expect(route?.metres).toBeLessThan(570);
  }
  verify(clinicStop, emergencyRoom.approach, 'Spoed UZ Leuven', clinicCrossing);
  verify(emergencyRoom.approach, clinicStop, clinicStop.name, [...clinicCrossing].reverse());
});

it('finds the ER from both languages without matching every name containing er', () => {
  for (const term of ['spoed', 'ER', 'emergency room', 'ziekenhuis', 'UZ Leuven', 'Gasthuisberg']) {
    const matches = landmarks.filter(([label, , , , aliases]) => searchTerms(term)(label + ' ' + (aliases ?? '')));
    expect(matches[0][0]).toBe('Spoed UZ Leuven');
    if (term === 'ER') expect(matches).toHaveLength(1);
  }
});
