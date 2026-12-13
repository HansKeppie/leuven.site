import { Ray } from 'three/src/math/Ray.js';
import { Triangle } from 'three/src/math/Triangle.js';
import { Vector3 } from 'three/src/math/Vector3.js';
import type { Point3 } from './game.ts';
import type { Sections } from './tileCodec.ts';

// A building belongs to its centroid tile. Its footprint may extend into a neighbour.
export const buildingTileMargin = 250;
const blockSize = 32 * 3;

export interface PackedMesh {
  positions: Int16Array;
  indices: Uint16Array | Uint32Array;
  bounds: Int16Array;
}

/** Baked triangles are grouped by feature. Bound short contiguous runs without copying geometry. */
export function packedMesh(sections: Sections, prefix = ''): PackedMesh | undefined {
  const positions: Int16Array = sections[prefix + 'p'], indices: PackedMesh['indices'] = sections[prefix + 'i'];
  if (!positions || !indices?.length) return;
  const bounds = new Int16Array(Math.ceil(indices.length / blockSize) * 6);
  for (let i = 0, j = 0; i < indices.length; i += blockSize, j += 6) {
    let xmin = 32767, xmax = -32768, ymin = 32767, ymax = -32768, zmin = 32767, zmax = -32768;
    const end = Math.min(indices.length, i + blockSize);
    for (let k = i; k < end; k++) {
      const o = 4 * indices[k], x = positions[o], y = positions[o + 1], z = positions[o + 2];
      xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
      ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
      zmin = Math.min(zmin, z); zmax = Math.max(zmax, z);
    }
    bounds.set([xmin, xmax, ymin, ymax, zmin, zmax], j);
  }
  return { positions, indices, bounds };
}

/** Return the nearest visible triangle along a finite ray with a unit direction. */
export function tracePackedMesh(
  mesh: PackedMesh, cx: number, cz: number, origin: Point3, direction: Point3, limit: number,
  frontOnly = false,
  accept?: (vertex: number, point: Vector3, indexOffset: number, a: Vector3, b: Vector3, c: Vector3) => boolean,
) {
  const { positions, indices, bounds } = mesh;
  const start = new Vector3().copy(origin), ray = new Ray(start, new Vector3().copy(direction));
  const end = ray.at(limit, new Vector3());
  const xmin = (Math.min(start.x, end.x) - cx) * 16, xmax = (Math.max(start.x, end.x) - cx) * 16;
  const ymin = Math.min(start.y, end.y) * 16, ymax = Math.max(start.y, end.y) * 16;
  const zmin = (Math.min(start.z, end.z) - cz) * 16, zmax = (Math.max(start.z, end.z) - cz) * 16;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  const vertex = (v: Vector3, index: number) => {
    const o = indices[index] * 4;
    v.set(cx + positions[o] / 16, positions[o + 1] / 16, cz + positions[o + 2] / 16);
  };
  let nearest = limit, normal: Vector3 | undefined;
  for (let i = 0, j = 0; i < indices.length; i += blockSize, j += 6) {
    if (bounds[j] > xmax || bounds[j + 1] < xmin || bounds[j + 2] > ymax || bounds[j + 3] < ymin
      || bounds[j + 4] > zmax || bounds[j + 5] < zmin) continue;
    const endIndex = Math.min(i + blockSize, indices.length);
    for (let k = i; k < endIndex; k += 3) {
      vertex(a, k); vertex(b, k + 1); vertex(c, k + 2);
      if (!ray.intersectTriangle(a, b, c, frontOnly, hit)) continue;
      const distance = hit.distanceTo(start);
      if (distance > nearest || (accept && !accept(indices[k], hit, k, a, b, c))) continue;
      nearest = distance;
      Triangle.getNormal(a, b, c, normal ??= new Vector3());
    }
  }
  if (!normal) return;
  if (normal.dot(ray.direction) > 0) normal.negate();
  return { distance: nearest, normal, point: ray.at(nearest, hit) };
}
