import { retiredPortraits } from './portraitMaps.ts';
import * as T from 'three';

// Only prepare the outfits that can enter a short horizontal turn.
// A portrait contains several large maps. Cloned hands share one source
// despite their different UV offsets. Never traverse the whole city.
export function turnTextures(camera: T.PerspectiveCamera, actors: Iterable<{ root: T.Object3D }>) {
  const facing = camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
  const half = Math.atan(camera.aspect * Math.tan(T.MathUtils.degToRad(camera.fov) / 2));
  // Allow for a walker crossing the edge during the turn, but keep
  // distant portraits out of the narrower phone view until first use.
  const edge = Math.cos(half + 0.78);
  const reach = camera.aspect < 1 ? 44 : 60;
  const maps = new Map<T.Texture['source'], T.Texture>();
  for (const { root } of actors) {
    if (!root.visible) continue;
    const dx = root.position.x - camera.position.x,
      dz = root.position.z - camera.position.z;
    const distance = dx * dx + dz * dz;
    if (distance > reach * reach || (distance > 4 && dx * facing.x + dz * facing.z < edge * Math.sqrt(distance))) continue;
    root.traverseVisible((mesh) => {
      if (!(mesh instanceof T.SkinnedMesh) || !(mesh.material instanceof T.MeshStandardMaterial)) return;
      const { map, normalMap, roughnessMap } = mesh.material;
      for (const texture of [map, normalMap, roughnessMap]) if (texture) maps.set(texture.source, texture);
    });
  }
  return [...maps.values()];
}

// Start after the first actual street draw, so materials that were already
// visible cost nothing. These candidates all use the same HDR street pass.
// The post shaders are already linked before the first change of weather.
export function prepareTurn(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  target: () => T.WebGLRenderTarget,
  signal: AbortSignal,
  candidates: T.Mesh[],
  portraits?: () => T.Texture[] | undefined,
) {
  if (typeof requestIdleCallback !== 'function' || signal.aborted) return;
  const hdr = target();
  const expires = performance.now() + 3500;
  let index = 0;
  let maps: T.Texture[] | undefined;
  let ticket = requestIdleCallback(next);
  signal.addEventListener('abort', cancel, { once: true });
  function cancel() {
    cancelIdleCallback(ticket);
  }
  function next(idle: IdleDeadline) {
    if (signal.aborted || hdr !== target() || performance.now() > expires) {
      signal.removeEventListener('abort', cancel);
      return;
    }
    // Never force completion. Without parallel compilation the normal
    // renderer can still finish a pending link on its first real draw.
    if (index < candidates.length && idle.timeRemaining() >= 4) {
      while (index < candidates.length) {
        const mesh = candidates[index++];
        if (!mesh.parent || Array.isArray(mesh.material) || renderer.properties.has(mesh.material)) continue;
        // A fast jump removes the entire storefront. Its window pane
        // still has a parent but the material may have been disposed.
        let root = mesh.parent;
        while (root.parent) root = root.parent;
        if (root !== scene) continue;
        const previous = renderer.getRenderTarget();
        try {
          renderer.setRenderTarget(hdr);
          void renderer.compileAsync(mesh, camera, scene);
        } finally {
          renderer.setRenderTarget(previous);
        }
        break;
      }
    } else if (index === candidates.length && portraits && idle.timeRemaining() >= 6) {
      // The rig can arrive after the street. Retry until it is ready or
      // the turn expires. Keep each upload in its own idle slice.
      maps ??= portraits();
      while (maps?.length) {
        const map = maps.shift()!;
        if (retiredPortraits.has(map) || renderer.properties.has(map)) continue;
        renderer.initTexture(map);
        break;
      }
    }
    if (index < candidates.length || (portraits && maps?.length !== 0)) ticket = requestIdleCallback(next);
    else signal.removeEventListener('abort', cancel);
  }
}
