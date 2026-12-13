import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeFooting, footingAt } from '../../../shared/streetGround.ts';

const file = join(tilesDir(), 'footing.bin.gz');
it.skipIf(!existsSync(file) || tilesCity() !== 'leuven')('uses mapped asphalt and paving for footsteps', () => {
  const grid = decodeFooting(Uint8Array.from(gunzipSync(readFileSync(file))).buffer);
  expect(footingAt(grid, 832.041, -109.452)).toBe('street'); // Bondgenotenlaan carriageway
  expect(footingAt(grid, 833.170, -105.044)).toBe('path'); // Paving stones on the sidewalk
  expect(footingAt(grid, 501.250, -17.336)).toBe('street'); // A different sidewalk tagged asphalt
  expect(footingAt(grid, 405.469, 267.079)).toBe('square'); // Herbert Hooverplein
});
