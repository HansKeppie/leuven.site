import type { Point } from '../../../shared/game.ts';
import { atRamp, rampMiddle } from '../../../shared/heverlee.ts';
import { localRail } from '../../../shared/spoorlijn.ts';
import type { BusRoute } from './routes.ts';
import type { Directions } from './walkingRoute.ts';

// The campus-bound bus opens onto the same pavement as the station ramp.
export function heverleeTransfer(routes: BusRoute[]) {
  const route = routes.find((r) => r.line === '2' && r.destination === 'Heverlee Campus Arenberg III');
  if (!route) return;
  const index = route.stops.findIndex(([, name]) => name === 'Heverlee Station');
  if (index >= 0 && route.stops[index + 1]) return { route, index };
}

// The raised platform has its own collision model. Join the street route
// where the two walking surfaces overlap, just below the top of the ramp.
export const rampJoin = atRamp(-42.75);
export function fromPlatform(player: Point, street?: Directions): Directions | undefined {
  if (!street) return;
  const { u, d } = localRail(1, player);
  const path = [rampJoin];
  // Get clear of the shelter pillars before walking along the platform.
  if (Math.abs(d - rampMiddle) > 0.25) path.unshift(atRamp(u));
  let metres = street.metres;
  let from = player;
  for (const point of path) {
    metres += Math.hypot(point.x - from.x, point.z - from.z);
    from = point;
  }
  return { path: path.concat(street.path.slice(street.next)), next: 0, metres };
}
