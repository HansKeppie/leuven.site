import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const dir = tilesDir();
describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Martelarenplein', () => {
  it('connects the square to the ticket hall and keeps the wings and monument solid', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    for (let d = -15; d < 9; d += .2)
      expect(nav.positionOpen({ x: 1057.69 + .969 * d, z: -169.61 - .247 * d })).toBe(true);
    for (const [x, z] of [[1010.74, -155.52], [1069.63, -172.62], [1072, -152]])
      expect(nav.positionOpen({ x, z })).toBe(false);
  });
  it.each(['b', 'm', 'l'])('preserves the memorial and three station pavilions in %s', kind => {
    const far = kind === 'l';
    const bytes = gunzipSync(readFileSync(join(dir, kind, far ? '0_0.bin.gz' : '1_0.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer);
    const peaks = [[1010.74, -155.52, 51.4], [1054.94, -180.43, 45.1],
      [1051.83, -211.66, 40.3], [1072.21, -130.74, 40.3]];
    for (const [x, z, y] of peaks) {
      let found = false;
      for (let i = 0; i < s.p.length; i += 4) {
        const px = s.p[i] / 16 + (far ? 2000 : 1500);
        const pz = s.p[i + 2] / 16 - (far ? 2000 : 500);
        if (Math.hypot(px - x, pz - z) < 1.25 && Math.abs(s.p[i + 1] / 16 - y) < .05) found = true;
      }
      expect(found, [x, z, y].join(',')).toBe(true);
    }
  });
});
