import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Ray, Vector3 } from 'three';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain, SurfaceTriangles, terrainCell } from '../../../shared/streetGround.ts';

export const districts = ['north', 'south', 'west', 'east', 'centre'] as const;
type District = typeof districts[number];

// Use the original tile buffers independently of the packed terrain table.
// Group the central four-by-four tiles and four surrounding areas so
// that each district can be checked independently.
export function terrainSurvey() {
  const dir = tilesDir();
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  if (meta.city !== 'leuven') throw Error('Expected the Leuven tiles');
  const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
  const data = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (h) => h / 16);
  const old = { ...meta, city: undefined };
  const walking = readStreetGround(dir);
  const tiles: [number, number][] = meta.tiles.g;
  const { tile, gx0, gn0, gw, gh, cell } = meta;
  const stride = gw - 1;
  const sample = (x: number, z: number) => sampleStreetTerrain(meta, data, x, z);
  const bilinear = (x: number, z: number) => sampleStreetTerrain(old, data, x, z);
  const sector = (x: number, y: number) =>
    y >= 2 ? 'north' : y < -2 ? 'south' : x >= 2 ? 'east' : x < -2 ? 'west' : 'centre';
  function survey(tx: number, ty: number) {
    const { s } = decodeTile(read('g/' + tx + '_' + ty));
    const { bp, bi, ba, wp, wi } = s;
    const cx = (tx + 0.5) * tile, cz = -(ty + 0.5) * tile;
    const cells = new Map<number, Vector3[][]>();
    const ground: number[] = [];
    const vertex = (p: Int16Array, i: number) =>
      new Vector3(cx + p[i * 4] / 16, p[i * 4 + 1] / 16, cz + p[i * 4 + 2] / 16);
    const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
    const hit = new Vector3();
    const centre = new Vector3();
    let regular = 0, cut = 0, faces = 0, overlaps = 0, sluis = 0;
    let original = 0, land = 0, irregular = 0, overrides = 0;
    const shores = new Set<string>();
    const edge = (a: Vector3, b: Vector3) =>
      a.x < b.x || (a.x === b.x && a.z < b.z)
        ? [a.x, a.z, b.x, b.z].join(',')
        : [b.x, b.z, a.x, a.z].join(',');
    for (let k = 0; k < bi.length; k += 3) {
      if (ba[bi[k] * 4] !== 0) continue;
      const a = vertex(bp, bi[k]), b = vertex(bp, bi[k + 1]), c = vertex(bp, bi[k + 2]);
      if ((b.x - a.x) * (c.z - a.z) === (b.z - a.z) * (c.x - a.x)) continue;
      const u = Math.floor(((a.x + b.x + c.x) / 3 - gx0) / cell);
      const v = Math.floor((-(a.z + b.z + c.z) / 3 - gn0) / cell);
      const key = u + stride * v;
      const list = cells.get(key) ?? [];
      list.push([a, b, c]);
      cells.set(key, list);
      ground.push(a.x, a.z, a.y, b.x, b.z, b.y, c.x, c.z, c.y);
    }
    const mesh = new SurfaceTriangles(Float32Array.from(ground));
    for (const [key, list] of cells) {
      const code = terrainCell(key);
      if (!code || (code !== 3 && list.length !== 2)) throw Error('Missing terrain at cell ' + key);
      if (code === 3) cut++;
      else regular++;
      for (const [a, b, c] of list) {
        const { x, y, z } = centre.copy(a).add(b).add(c).divideScalar(3);
        let visible = y;
        if (code === 3) {
          faces++;
          shores.add(edge(a, b)).add(edge(b, c)).add(edge(c, a));
          // Quantisation can fold a narrow triangle over a neighbour.
          // Cast down to the first face in this cell, including overlaps.
          ray.origin.set(x, 500, z);
          for (const [u, v, w] of list)
            if (ray.intersectTriangle(u, v, w, false, hit)) visible = Math.max(visible, hit.y);
          if (visible > y + 0.0001) {
            overlaps++;
            if (x > -115 && x < -80 && z > -770 && z < -710) sluis++;
          }
          irregular = Math.max(irregular, Math.abs(visible - sample(x, z)));
        } else land = Math.max(land, Math.abs(visible - sample(x, z)));
        original = Math.max(original, Math.abs(visible - bilinear(x, z)));
        // A bridge, underpass, station ramp or local platform may replace
        // this terrain at the final walking layer. Count these separately.
        if (Math.abs(walking(x, z) - visible) > 0.0001) overrides++;
      }
    }
    const error = (x: number, z: number) => Math.abs(sample(x, z) - (mesh.elevation(x, z) ?? bilinear(x, z)));
    // Probe on both sides of every shared bank edge and over open water.
    let shore = 0, water = 0, shoreError = 0, waterError = 0;
    for (let k = 0; k < wi?.length; k += 3) {
      const q = [vertex(wp, wi[k]), vertex(wp, wi[k + 1]), vertex(wp, wi[k + 2])];
      const { x, z } = centre.copy(q[0]).add(q[1]).add(q[2]).divideScalar(3);
      if (mesh.elevation(x, z) === undefined) {
        water++;
        waterError = Math.max(waterError, Math.abs(sample(x, z) - bilinear(x, z)));
      }
      for (let j = 0; j < 3; j++) {
        const a = q[j], b = q[(j + 1) % 3];
        if (!shores.has(edge(a, b))) continue;
        const dx = a.x - b.x, dz = a.z - b.z;
        const scale = 0.1 / Math.hypot(dx, dz);
        for (const sign of [-1, 1]) {
          const u = (a.x + b.x) / 2 + sign * dz * scale;
          const v = (a.z + b.z) / 2 - sign * dx * scale;
          if (Math.max(Math.abs(u - cx), Math.abs(v - cz)) >= tile / 2) continue;
          shore++;
          shoreError = Math.max(shoreError, error(u, v));
        }
      }
    }
    // Approach every internal seam from inside each of its two tiles.
    // Probe the exact outer boundary, including the final grid row.
    let seams = 0, border = 0, seamError = 0, borderError = 0;
    for (const axis of ['x', 'z']) {
      const mid = axis === 'x' ? cx : cz;
      for (const side of [-1, 1]) {
        const across = mid + side * tile / 2;
        const outer = axis === 'x'
          ? across === gx0 || across === gx0 + stride * cell
          : -across === gn0 || -across === gn0 + (gh - 1) * cell;
        for (let k = 0; k < tile / cell; k++) {
          const along = (k + 0.5) * cell - tile / 2;
          const near = across - side * 0.01;
          const probe = (d: number) => axis === 'x' ? error(d, cz + along) : error(cx + along, d);
          if (outer) {
            border++;
            borderError = Math.max(borderError, probe(across), probe(near));
          } else {
            seams++;
            seamError = Math.max(seamError, probe(near));
          }
        }
      }
    }
    return {
      tx, ty, regular, cut, faces, overlaps, sluis, overrides, shore, water, seams, border,
      original, land, irregular, shoreError, waterError, seamError, borderError,
    };
  }
  return (district: District) => tiles
    .filter(([x, y]) => sector(x, y) === district)
    .sort(([x, y], [a, b]) => b - y || x - a)
    .map(([x, y]) => survey(x, y));
}
