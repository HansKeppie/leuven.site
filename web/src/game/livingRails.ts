import * as T from 'three';

import { Neighbourhood } from '../../../shared/livingCity.ts';

// The regional map draws the ballast as one surface. Add the paired steel
// rails and sleepers only around the camera, on the same curves as the trains.
export function livingRails(
  tracks: Record<string, number[][]>,
  scene: T.Scene,
  floor: (x: number, z: number) => number,
) {
  const grid = new Neighbourhood<[number, number, number]>();
  const seen = new Set<string>();
  for (const path of Object.values(tracks)) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i];
      const id = [x, z, a, b].join();
      if (seen.has(id)) continue;
      seen.add(id);
      const yaw = Math.atan2(z - b, a - x);
      for (let d = 0; d < Math.hypot(a - x, b - z); d += 0.76) {
        const px = x + d * Math.cos(yaw),
          pz = z - d * Math.sin(yaw);
        grid.add(px, pz, [px, pz, yaw]);
      }
    }
  }
  const geo = new T.BoxGeometry(),
    mat = new T.MeshStandardMaterial({ roughness: 0.7 });
  const mesh = new T.InstancedMesh(geo, mat, 7200);
  mesh.count = 0;
  scene.add(mesh);
  const piece = new T.Object3D(),
    color = new T.Color();
  let ax = Infinity,
    az = Infinity;
  return {
    update(x: number, z: number, visible = true) {
      mesh.visible = visible;
      if (!visible) return;
      if (Math.hypot(ax - x, az - z) < 8) return;
      ax = x;
      az = z;
      let count = 0;
      for (const [a, b, yaw] of grid.near(x, z, 86)) {
        if (Math.hypot(a - x, b - z) > 86) continue;
        if (count + 3 > 7200) break;
        const y = floor(a, b);
        piece.rotation.y = yaw;
        for (const s of [-1, 0, 1]) {
          piece.position.set(a + s * 0.72 * Math.sin(yaw), y + (s ? 0.095 : 0.042), b + s * 0.72 * Math.cos(yaw));
          if (s) piece.scale.set(0.79, 0.074, 0.068);
          else piece.scale.set(0.18, 0.06, 2.4);
          piece.updateMatrix();
          mesh.setMatrixAt(count, piece.matrix);
          mesh.setColorAt(count++, color.set(s ? '#74777b' : '#60574e'));
        }
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
}
