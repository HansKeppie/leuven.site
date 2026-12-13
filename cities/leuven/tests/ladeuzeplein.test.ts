import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { decodeFooting, footingAt } from '../../../shared/streetGround.ts';

const dir = tilesDir();
it.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')(
  'keeps Ladeuzeplein paved and traversable between Totem and the library', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    const floor = decodeFooting(Uint8Array.from(gunzipSync(readFileSync(join(dir, 'footing.bin.gz')))).buffer);
    // Centres of the thirteen former building detections, in local metres.
    for (const [x, z] of [[405, 160], [405, 146], [395, 127], [405, 105], [429, 125],
      [446, 122], [443, 141], [433, 142], [450, 142], [452, 156], [445, 179], [444, 168], [429, 174]]) {
      expect(nav.positionOpen({ x, z }), 'walk ' + [x, z]).toBe(true);
      expect(footingAt(floor, x, z), 'surface ' + [x, z]).toBe('square');
    }
    expect(nav.positionOpen({ x: 411.64, z: 133.68 })).toBe(false);
    expect(nav.positionOpen({ x: 475, z: 188 })).toBe(false);
  },
);
