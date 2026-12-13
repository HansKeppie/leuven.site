import * as T from 'three';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';

// Index the same pitched roofs the player sees. The city tiles underneath
// predate the steeple and the raised ridges on the canal houses.
export function roofClearance() {
  const vertices: number[] = [];
  const point = new T.Vector3();
  const identity = new T.Matrix4();
  function add(geo: T.BufferGeometry, matrix = identity) {
    const positions = geo.getAttribute('position');
    const index = geo.getIndex();
    for (let i = 0; i < (index?.count ?? positions.count); i++) {
      point.fromBufferAttribute(positions, index ? index.getX(i) : i).applyMatrix4(matrix);
      vertices.push(point.x, point.z, point.y);
    }
  }
  function finish() {
    const surface = new SurfaceTriangles(new Float32Array(vertices));
    return (x: number, z: number) => surface.elevation(x, z) ?? -Infinity;
  }
  return { add, finish };
}
