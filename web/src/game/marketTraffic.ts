import type { Path, StreetRoute } from './routes.ts';

type Route = { mode: StreetRoute[0]; oneway: boolean; path: Path; name: string };
type Traveller = 'walking' | 'cycling' | 'driving';

// Match the local extract by name and endpoint, independent of array
// order. Apply restrictions to a whole generated through journey, which
// can merge several OSM ways. See cities/leuven/MARKET_ACCESS.md.
export function marketAccess({ name, mode, path }: Route) {
  const [x, z] = path.points[0];
  if (mode === 'road') {
    // The two generated lanes end at opposite piers of Sint-Janspoort.
    // Visitors park by the mill. Keep through cars off the narrow walk.
    if (name === 'Abdij van Park' &&
        ((x === 1012.79 && z === 1726.18) || (path.points.at(-1)?.[0] === 1021.54 && path.points.at(-1)?.[1] === 1725.77)))
      return 'abbey';
    if (name === 'Margarethaplein' && x === 115.18 && z === 58.55) return 'bus';
    if (name === 'Diestsevest' &&
        ((x === 595.66 && z === -736.29) || (x === 953.68 && z === -290.11))) return 'sidepath';
    if (name === 'Tiensevest' &&
        ((x === 969 && z === -261.84) || (x === 957.98 && z === -255.32))) return 'forward';
  }
  if (mode === 'cycle' && x === 627.44 && z === -702.97) return 'forward';
  if (mode !== 'plaza') return;
  // The merged eastern leg has compulsory directions facing each other.
  if (name === 'Diestsestraat' && x === 572.66 && z === -153.13) return 'opposed';
  if (name === 'Diestsestraat' || name === 'Leopold Vanderkelenstraat' || name === 'Vaartstraat' ||
      name === 'Puttegang' || name === 'Lepelstraat' ||
      (name === 'Sint-Maartenstraat' && x === 418.26 && z === -78.42)) return 'shopping';
}

export type MarketAccess = ReturnType<typeof marketAccess>;

// This governs generated traffic only. Scheduled bus routes and vehicles
// controlled by the player are independent of the street population.
export function throughTraffic(route: Pick<Route, 'mode' | 'oneway'> & { access?: MarketAccess },
  kind: Traveller, direction: number, hour: number) {
  const { mode, access } = route;
  if (kind === 'driving')
    return mode === 'road' && access !== 'bus' && access !== 'abbey' && (!route.oneway || direction > 0);
  if (access === 'sidepath') return false;
  if (kind === 'walking') return mode !== 'cycle';
  if (mode === 'path' || access === 'opposed') return false;
  if (access === 'forward') return direction > 0;
  return access !== 'shopping' || hour < 11 || hour >= 18.5;
}
