import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { gardenGround } from '../../../web/src/engine/oudebaan.ts';

// Query the same vertex and index buffers sent to the GPU, independently
// of the heights used by the game controller. Tile centres in world metres.
export function roadMesh(xs: number[], zs: number[], asphaltOnly = false, draw = gardenGround, asphalt = 0) {
  const triangles: number[] = [],
    k = 32767 / 16;
  for (const cx of xs)
    for (const cz of zs) {
      const file = Math.floor(cx / 1000) + '_' + Math.floor(-cz / 1000) + '.bin.gz';
      const bytes = gunzipSync(readFileSync(join(tilesDir(), 'g', file)));
      const { s } = decodeTile(Uint8Array.from(bytes).buffer);
      const { qp, qa, qi } = draw(s, cx, cz)!;
      for (const index of qi) {
        const j = index * 4;
        if (asphaltOnly && (qa[j] !== 30 || qa[j + 3] !== asphalt)) continue;
        triangles.push(cx + qp[j] * k, cz + qp[j + 2] * k, qp[j + 1] * k);
      }
    }
  return new SurfaceTriangles(Float32Array.from(triangles));
}
export function korbeekRoads(asphaltOnly = false) {
  return roadMesh([3500, 4500], [1500, 2500], asphaltOnly);
}

export function philipsAsphalt() {
  return roadMesh([1500, 2500], [1500], true);
}
