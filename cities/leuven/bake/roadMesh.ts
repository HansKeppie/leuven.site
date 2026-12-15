import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { gardenGround } from '../../../web/src/engine/oudebaan.ts';

// Load land faces on demand. The draped road overlay ends at the edge
// of the pavement, while tyres can also touch the surrounding apron.
export function terrainMesh() {
  const tiles = new Map<string, SurfaceTriangles>();
  return (x: number, z: number) => {
    const tx = Math.floor(x / 1000), ty = Math.floor(-z / 1000);
    const key = tx + '_' + ty;
    let surface = tiles.get(key);
    if (!surface) {
      const bytes = gunzipSync(readFileSync(join(tilesDir(), 'g', key + '.bin.gz')));
      const { s: { bp, bi, ba } } = decodeTile(Uint8Array.from(bytes).buffer);
      const points: number[] = [];
      for (let i = 0; i < bi.length; i += 3) {
        if (ba[bi[i] * 4] !== 0) continue;
        for (let k = i; k < i + 3; k++) {
          const j = bi[k] * 4;
          points.push((tx + 0.5) * 1000 + bp[j] / 16, -(ty + 0.5) * 1000 + bp[j + 2] / 16, bp[j + 1] / 16);
        }
      }
      surface = new SurfaceTriangles(Float32Array.from(points));
      tiles.set(key, surface);
    }
    return surface.elevation(x, z);
  };
}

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
