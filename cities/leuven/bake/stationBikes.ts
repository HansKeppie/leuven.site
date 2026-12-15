import { readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';
import { stationRacks } from '../../../shared/benedenplein.ts';
import type { Point } from '../../../shared/game.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { stationJunction } from '../../../shared/martelarenplein.ts';

const { living = [] } = readStreetLayouts('cities/leuven/static');
const parked = [...stationRacks, ...living].filter(([kind, x, z]) =>
  ['rack', 'bike', 'fallen', 'cargo'].includes(kind) &&
  Math.hypot(x - stationJunction.x, z - stationJunction.z) < 60,
).flatMap(footprints);

export function bikeGap({ x, z }: Point) {
  let gap = Infinity;
  for (const p of parked) gap = Math.min(gap, Math.hypot(x - p.x, z - p.z) - p.radius);
  return gap;
}
