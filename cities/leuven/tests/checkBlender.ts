import { Box3, BufferGeometry, Mesh, Vector3, type Object3D } from 'three';

export interface BlenderSpec {
  /** Expected dimensions of the exported kit in metres, after node transforms. */
  metres: readonly [number, number, number];
  tolerance: number;
  /** Named meshes and the expected instance count of each source geometry. */
  parts: Record<string, number>;
}

/** Check a vertex-painted Blender export before instancing it in the city. */
export function checkBlender(scene: Object3D, spec: BlenderSpec) {
  const instances = new Map<BufferGeometry, number>();
  const bounds = new Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const geometry: BufferGeometry = part.geometry;
    const count = instances.get(geometry) ?? 0;
    instances.set(geometry, count + 1);
    if (!count) {
      const positions = geometry.getAttribute('position');
      const colours = geometry.getAttribute('color');
      if (!positions?.count || positions.itemSize !== 3 || !positions.array.every(Number.isFinite))
        throw Error(part.name + ' has missing or non-finite vertices');
      if (colours?.count !== positions.count || colours.itemSize < 3 || !colours.array.every(Number.isFinite))
        throw Error(part.name + ' needs a finite RGB colour for every vertex');
      geometry.computeBoundingBox();
    }
    const box = geometry.boundingBox!.clone().applyMatrix4(part.matrixWorld);
    if (box.isEmpty() || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite))
      throw Error(part.name + ' has invalid bounds');
    bounds.union(box);
  });
  for (const [name, expected] of Object.entries(spec.parts)) {
    const part = scene.getObjectByName(name);
    if (!(part instanceof Mesh)) throw Error('Missing Blender mesh ' + name);
    const count = instances.get(part.geometry);
    if (count !== expected) throw Error(`${name} expected ${expected} instances, found ${count}`);
  }
  const size = bounds.getSize(new Vector3()).toArray();
  if (bounds.isEmpty() || size.some((length, i) => Math.abs(length - spec.metres[i]) > spec.tolerance))
    throw Error(`Expected ${spec.metres.join(' × ')} m, found ${size.join(' × ')} m`);
  return bounds;
}
