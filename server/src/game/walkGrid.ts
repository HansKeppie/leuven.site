import { rampPath } from '../../../shared/heverlee.ts';
import { pierPath } from '../../../shared/vaartkom.ts';
import { bridgePath } from '../../../shared/bridgeApproaches.ts';
import { publicPavement } from '../../../shared/oudebaan.ts';
import { athleticsGrid } from '../../../shared/athleticsGrid.ts';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { WALK_CLEARANCE_FILE, WALK_CLEARANCE_SUBDIVISIONS, WalkGrid, type Fixture, type GridFile } from '../../../shared/game.ts';

export function readWalkGrid(path: string, fixtures?: readonly Fixture[]) {
  const { bits, ...grid }: GridFile = JSON.parse(readFileSync(path, 'utf8'));
  const bytes = Buffer.from(bits, 'base64');
  if (bytes.length !== Math.ceil((grid.width * grid.height) / 8) || !(grid.step > 0))
    throw new Error('Invalid walking grid');
  let clearance: Uint8Array | undefined;
  try {
    clearance = gunzipSync(readFileSync(join(dirname(path), WALK_CLEARANCE_FILE + '.gz')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  athleticsGrid(grid, bytes);
  if (clearance) athleticsGrid(grid, clearance, WALK_CLEARANCE_SUBDIVISIONS);
  return new WalkGrid(grid, bytes, fixtures, clearance, grid, (p) => publicPavement(p) || bridgePath(p) || pierPath(p) || rampPath(p));
}
