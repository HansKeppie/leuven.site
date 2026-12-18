import type * as T from 'three';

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
) {
  if (typeof requestIdleCallback !== 'function' || signal.aborted) return;
  const hdr = target();
  const expires = performance.now() + 3500;
  let index = 0;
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
    if (idle.timeRemaining() >= 4) {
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
    }
    if (index < candidates.length) ticket = requestIdleCallback(next);
    else signal.removeEventListener('abort', cancel);
  }
}
