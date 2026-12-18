import { Object3D, type InstancedMesh } from 'three';

export type Stamp = [x: number, z: number, yaw: number, scale?: number, soilElevation?: number];

const matrix = new Object3D();

// Keep the active prefix in layout order. A stamp's pose is fixed, but
// streamed terrain and fitted paving can change even on an ordinary walk.
export function streetInstances(
  mesh: InstancedMesh,
  stamps: Stamp[],
  floor: (x: number, z: number) => number,
  roofAnchor?: [number, number],
) {
  const slots: Stamp[] = [];
  const attr = mesh.instanceMatrix;
  // Three clears ranges on a partial update, but not after the first bufferData.
  attr.onUpload(() => attr.clearUpdateRanges());
  return (x: number, z: number) => {
    let count = 0,
      first = Infinity,
      end = 0;
    for (const stamp of stamps) {
      const [px, pz, yaw, scale = 1, soil] = stamp;
      const cx = roofAnchor?.[0] ?? px,
        cz = roofAnchor?.[1] ?? pz;
      if ((x - cx) ** 2 + (z - cz) ** 2 > 110 ** 2) continue;
      const slot = count++;
      const height = (soil ?? floor(px, pz)) - (roofAnchor ? 0.04 : 0);
      const vertical = roofAnchor ? floor(...roofAnchor) + 2.68 - height : scale;
      // Only translation Y and local Y scale can vary at the same yaw.
      if (
        slots[slot] === stamp &&
        attr.array[16 * slot + 13] === Math.fround(height) &&
        attr.array[16 * slot + 5] === Math.fround(vertical)
      )
        continue;
      slots[slot] = stamp;
      matrix.position.set(px, height, pz);
      matrix.rotation.y = yaw;
      matrix.scale.set(scale, vertical, scale);
      matrix.updateMatrix();
      mesh.setMatrixAt(slot, matrix.matrix);
      first = Math.min(first, slot);
      end = count;
    }
    const resized = mesh.count !== count;
    mesh.count = count;
    mesh.visible = count > 0;
    if (end) {
      // A culled mesh may still have a range waiting for its next draw.
      // Keep that work in one bounded span even across many updates.
      const pending = attr.updateRanges[0];
      const start = Math.min(first * 16, pending?.start ?? Infinity);
      const limit = Math.max(end * 16, pending ? pending.start + pending.count : 0);
      attr.clearUpdateRanges();
      attr.addUpdateRange(start, limit - start);
      attr.needsUpdate = true;
    }
    if (count && (resized || end)) mesh.computeBoundingSphere();
  };
}
