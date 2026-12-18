import { clinicCrossing, clinicStop, platformLocal } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import type { Point, WalkGrid } from '../../../shared/game.ts';
import { walkingRoute } from './walkingRoute.ts';

function near(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z) < 1;
}

// A route leaving the platform should cross the bus lane squarely.
// Preserve both bends when the grid search simplifies each leg.
export function* clinicRoute(nav: WalkGrid, start: Point, target: Point) {
  const entering = near(target, clinicStop);
  if (!entering && !near(target, emergencyRoom.approach)) return yield* walkingRoute(nav, start, target);
  const { u, d } = platformLocal(start);
  const local = Math.abs(u) < 19 && d >= -1.6;
  const [kerb, path] = clinicCrossing;
  const stops: Point[] = [];
  if (entering) {
    if (d >= 16 && u < 26 && u > -530 && d < 420) stops.push(path, kerb);
    else if (local && d > 3) stops.push(kerb);
  } else if (local && d < 16) {
    if (d < 3) stops.push(kerb);
    stops.push(path);
  }
  if (!stops.length) return yield* walkingRoute(nav, start, target);
  const route = [start];
  for (const next of [...stops, target]) {
    const leg = yield* walkingRoute(nav, route[route.length - 1], next);
    if (!leg) return yield* walkingRoute(nav, start, target);
    route.push(...leg.slice(1));
  }
  return route;
}
