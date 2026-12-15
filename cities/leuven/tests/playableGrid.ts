import { rampPath } from '../../../shared/heverlee.ts';
import { pierPath } from '../../../shared/vaartkom.ts';
import { bridgePath } from '../../../shared/bridgeApproaches.ts';
import { publicPavement } from '../../../shared/oudebaan.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { athleticsGrid } from '../../../shared/athleticsGrid.ts';
import { cityGrid, WALK_CLEARANCE_SUBDIVISIONS, WalkGrid } from '../../../shared/game.ts';

// The walkable city extends beyond the detailed wall mask in the centre.
// Match the two grids used together by Traversal, including at the sports grounds.
export function playableGrid() {
  const dir = 'cities/leuven/static';
  const tiles = tilesDir();
  const walls = join(tiles, 'walk-clearance.bin.gz');
  const live = tilesCity() === 'leuven' && existsSync(walls);
  const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
  const mask = live ? gunzipSync(readFileSync(walls)) : undefined;
  const centre = live ? JSON.parse(readFileSync(join(tiles, 'game-nav.json'), 'utf8')) : grid;
  athleticsGrid(grid, bits);
  if (mask) athleticsGrid(centre, mask, WALK_CLEARANCE_SUBDIVISIONS);
  return new WalkGrid(grid, bits, readStreetFixtures(dir), mask, centre, (p) => publicPavement(p) || bridgePath(p) || pierPath(p) || rampPath(p));
}
