import { DoubleSide, Group, LOD, Mesh, MeshDepthMaterial } from 'three';
import type { StreetProp } from './nearbyProps.ts';

// Reuse the parked geometry in the static light map. The rider and
// moving bicycle belong to the separate, much smaller actor atlas.
export function parkedShadows() {
  const depth = new MeshDepthMaterial({ side: DoubleSide, colorWrite: false });
  const props: Mesh[] = [];
  const batches: Mesh[] = [];
  return {
    batches,
    props,
    updateBatches(near: readonly Mesh[]) {
      if (!near.length && !batches.length) return false;
      batches.length = 0;
      for (const mesh of near) {
        mesh.userData.depth = depth;
        batches.push(mesh);
      }
      // A parking change can remove one frame from a rack without
      // changing the number of instanced draws.
      return true;
    },
    updateProps(visible: ReadonlyMap<number, Group>, sites: readonly StreetProp[], x: number, z: number) {
      let count = 0,
        changed = false;
      for (const [id, root] of visible) {
        const [kind, px, pz] = sites[id];
        if (kind !== 'bike' || (px - x) ** 2 + (pz - z) ** 2 > 16 ** 2) continue;
        // Submit the close mesh itself. Running LOD selection with a
        // distant light camera would change the street's visible bike.
        const lod = root.children[0];
        if (!(lod instanceof LOD)) continue;
        const mesh = lod.levels[0]?.object;
        if (!(mesh instanceof Mesh)) continue;
        if (props[count] !== mesh) {
          changed = true;
          mesh.updateWorldMatrix(true, false);
          mesh.userData.depth = depth;
          props[count] = mesh;
        }
        count++;
      }
      if (count !== props.length) changed = true;
      props.length = count;
      return changed;
    },
    dispose() {
      props.length = batches.length = 0;
      depth.dispose();
    },
  };
}
