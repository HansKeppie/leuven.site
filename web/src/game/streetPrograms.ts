import * as T from 'three';
import type { RoamDrop } from '../../../shared/game.ts';

// A turn from the counter can reveal the other half of the city in
// one frame. Ask the renderer to prepare a few of those materials at
// a time during the approach, using the same HDR target as the street.
export function streetPrograms(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const view = new T.PerspectiveCamera(90, 2.2);
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  const batch = new T.Group();
  const queue: T.Mesh[] = [];
  const photos: { mesh: T.Mesh; map: T.Texture }[] = [];
  const scheduled = new WeakSet<T.Texture>();
  function collectPhoto(mesh: T.Mesh, map?: T.Texture | null) {
    if (!map || scheduled.has(map) || renderer.properties.has(map)) return;
    const image = map.image as HTMLImageElement | undefined;
    // Leave live canvas maps, render targets and small signs alone.
    if (!image?.src || !image.complete || image.width * image.height < 512 * 512) return;
    // Give the browser the shader preparation frames to decode WebP.
    // If decoding fails the normal draw path can still retry the image.
    void image.decode?.().catch(() => {});
    scheduled.add(map);
    photos.push({ mesh, map });
  }
  function attached(mesh: T.Mesh) {
    let node: T.Object3D = mesh;
    while (node.parent && node.visible) node = node.parent;
    return node === scene;
  }
  const plain = new WeakSet<T.Mesh['material']>(),
    instanced = new WeakSet<T.Mesh['material']>();
  const visited = new WeakSet<RoamDrop>();
  let door: RoamDrop | undefined;
  let elapsed = 0,
    pass = 0;

  function collect(site: RoamDrop, yaw: number) {
    // Look out from within the room. Include the window edges for
    // someone returning to the street by a different aisle.
    view.position.set(site.x - 8 * Math.sin(site.yaw), camera.position.y, site.z - 8 * Math.cos(site.yaw));
    view.rotation.set(-0.04, yaw + Math.PI, 0, 'YXZ');
    view.far = camera.far;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
    scene.traverseVisible((obj) => {
      if (!(obj instanceof T.Mesh) || obj instanceof T.SkinnedMesh || !obj.layers.test(camera.layers)) return;
      const mat = obj.material;
      if (Array.isArray(mat) || !mat.visible) return;
      // The museum and theatre share one material between their
      // building and their instanced details. They need both variants.
      const repeated = obj instanceof T.InstancedMesh;
      const seen = repeated ? instanced : plain;
      const map = mat instanceof T.ShaderMaterial ? mat.uniforms.interior?.value : mat.map;
      const ready = seen.has(mat) || (!repeated && !instanced.has(mat) && renderer.properties.has(mat));
      if (ready && (!map || scheduled.has(map) || renderer.properties.has(map))) return;
      if (!frustum.intersectsObject(obj)) return;
      collectPhoto(obj, map);
      if (ready) return;
      seen.add(mat);
      queue.push(obj);
    });
  }

  return (site: RoamDrop | undefined, dt: number, target: T.WebGLRenderTarget, aisle?: number) => {
    if (site !== door) {
      for (const mesh of queue) {
        (mesh instanceof T.InstancedMesh ? instanced : plain).delete(mesh.material);
      }
      for (const { map } of photos) scheduled.delete(map);
      photos.length = 0;
      queue.length = 0;
      door = site;
      elapsed = pass = 0;
    }
    if (!site || visited.has(site)) return;
    elapsed += dt;
    // Recheck for models that were still loading at the threshold.
    if (pass < 3 && elapsed >= pass * 0.85) {
      // At Barbóék the return path turns across the shop before
      // turning again to face the street under the arch.
      collect(site, pass === 1 && aisle !== undefined ? aisle : site.yaw);
      pass++;
    }
    // A linked shader can still stall on the first image upload. Use
    // separate frames for the brick, atelier and market windows.
    if (!queue.length) {
      while (photos.length) {
        const { mesh, map } = photos.shift()!;
        scheduled.delete(map);
        if (!attached(mesh) || renderer.properties.has(map)) continue;
        renderer.initTexture(map);
        return;
      }
    }
    const items = batch.children;
    while (queue.length && items.length < 3) {
      const mesh = queue.shift()!;
      if (!attached(mesh)) continue;
      // compileAsync traverses children too. Don't reparent the real
      // meshes or compile an entire building for one material.
      if (mesh.children.length) {
        if (!(mesh instanceof T.InstancedMesh)) items.push(new T.Mesh(mesh.geometry, mesh.material));
      } else items.push(mesh);
    }
    if (pass === 3 && !queue.length && !photos.length) visited.add(site);
    if (!items.length) return;
    const before = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      void renderer.compileAsync(batch, camera, scene);
    } finally {
      renderer.setRenderTarget(before);
      items.length = 0;
    }
  };
}
