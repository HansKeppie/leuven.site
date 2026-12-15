import { stationJunction } from '../../../shared/martelarenplein.ts';
import { Path, type StreetRoute } from './routes.ts';

export type Lane = { path: Path; direction: number; at: number; side: number };
type Road = { path: Path; mode: StreetRoute[0]; oneway: boolean; name: string };
type Crossing = { entry: Lane; path: Path; exit: Lane };
export const laneOffset = 1.43;
export const cycleOffset = 2.41;

// Martelarenplein's mapped plaza paths are outlines. A positive offset
// points inside a counterclockwise ring in the x,z plane.
export function plazaInterior(path: Path) {
  const points = path.points;
  const [x, z] = points[0];
  if (points.at(-1)![0] !== x || points.at(-1)![1] !== z) return 0;
  let area = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [c, d] = points[i];
    area += a * d - b * c;
  }
  return Math.sign(area);
}

// Begin steering before the centreline endpoint. The two quarter circles
// share a centre, with different radii so oncoming traffic stays separated.
function crossing(entry: Lane, exit: Lane, through: boolean): Crossing {
  const sample = (l: Lane, d: number) => l.path.at(l.at + d * l.direction, l.side, l.direction);
  const a = sample(entry, 0),
    b = sample(exit, 0);
  const radius = Math.hypot(a.x - b.x, a.z - b.z) / Math.SQRT2;
  const tangent = through ? 7 : ((radius * 4) / 3) * Math.tan(Math.PI / 8);
  const c = sample(entry, tangent),
    d = sample(exit, -tangent);
  const points: [number, number][] = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24,
      u = 1 - t;
    return [
      u ** 3 * a.x + 3 * u * u * t * c.x + 3 * u * t * t * d.x + t ** 3 * b.x,
      u ** 3 * a.z + 3 * u * u * t * c.z + 3 * u * t * t * d.z + t ** 3 * b.z,
    ];
  });
  // Leave straight road for the wheelbase and the change in speed.
  const approach = sample(entry, -5),
    departure = sample(exit, 5);
  points.unshift([approach.x, approach.z]);
  points.push([departure.x, departure.z]);
  return {
    entry: { ...entry, at: entry.at - 5 * entry.direction },
    path: new Path(points),
    exit: { ...exit, at: exit.at + 5 * exit.direction },
  };
}

export function stationTurns(roads: Iterable<Road>, mode: 'driving' | 'cycling' = 'driving') {
  const offset = mode === 'cycling' ? cycleOffset : laneOffset;
  const turns = new Map<Path, Crossing>();
  let west: Lane | undefined, south: Lane | undefined, north: Lane | undefined;
  for (const { path, name, oneway, mode: road } of roads) {
    if (road !== 'road' || (name !== 'Bondgenotenlaan' && name !== 'Tiensevest')) continue;
    const { distance, at } = path.nearest(stationJunction);
    if (distance > 0.25 || (at > 0 && at < path.length)) continue;
    const direction = at === 0 ? -1 : 1;
    if (oneway && direction < 0) continue;
    const lane = { path, direction, at: at - 7.5 * direction, side: oneway ? 0 : offset };
    if (name === 'Bondgenotenlaan' && !oneway) west = lane;
    if (name === 'Tiensevest' && !oneway) south = lane;
    if (name === 'Tiensevest' && oneway) north = lane;
  }
  const away = (lane: Lane) => ({ ...lane, direction: -lane.direction });
  if (west && south) {
    turns.set(west.path, crossing(west, away(south), false));
    turns.set(south.path, crossing(south, away(west), false));
  }
  if (mode === 'driving' && north && south) turns.set(north.path, crossing(north, away(south), true));
  return turns;
}
