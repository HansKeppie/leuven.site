import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { approachTile } from '../../../shared/bridgeApproaches.ts';
import { decodeHeight, decodeTile } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import { wilseleTile } from '../../../shared/wilsele.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';

export const crossings = [
  { name: 'Aarschotsesteenweg', x: 1067.78125, z: -3836, tx: 1, ty: 3 },
  { name: 'Kolonel Begaultlaan', x: 557, z: -2675, tx: 0, ty: 2 },
];

// Query the same top faces as the renderer, independently of bridge-decks.bin.
export function wilseleRoad({ tx, ty }: typeof crossings[number]) {
  const dir = tilesDir();
  const read = (file: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, file + '.bin.gz')))).buffer;
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
  const cx = (tx + 0.5) * meta.tile, cz = -(ty + 0.5) * meta.tile;
  const { s } = decodeTile(read('g/' + tx + '_' + ty));
  Object.assign(s, drapeOverlay(s));
  approachTile(s, cx, cz, (x, z) => sampleStreetTerrain(meta, heights, x, z));
  const before = new TrafficTile(cx, cz, s);
  if (tx === 1 && ty === 3) wilseleTile(s);
  const after = new TrafficTile(cx, cz, s);
  return { s, before, after };
}
