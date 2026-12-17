import * as T from 'three';
import { filosofia } from '../../../shared/fittedFronts.ts';

// One texture covers the three coplanar windows. Keep the edges in the
// restaurant's local metres so the shader and the camera agree at any angle.
export const paneBounds = new T.Vector4(-2.44, 0.8, 3.72, 3.11);
export const reflectedPeople = { value: null as T.Texture | null };
export const reflectionStrength = { value: 0 };
const c = Math.cos(filosofia.yaw),
  s = Math.sin(filosofia.yaw);
const glass = 0.134;
const along = (p: T.Vector3) => (p.x - filosofia.x) * c - (p.z - filosofia.z) * s;
const outside = (p: T.Vector3) => (p.x - filosofia.x) * s + (p.z - filosofia.z) * c - glass;

export function shopMirror(renderer: T.WebGLRenderer, player: T.Object3D) {
  const view = new T.PerspectiveCamera();
  view.rotation.y = filosofia.yaw + Math.PI;
  const scene = new T.Scene();
  scene.name = 'Parkstraat mirror';
  scene.matrixWorldAutoUpdate = false;
  const pose = new T.MeshNormalMaterial();
  scene.overrideMaterial = pose;
  const clear = new T.Color();
  let map: T.WebGLRenderTarget | undefined;

  function draw(eye: T.PerspectiveCamera, floor: number | undefined, actors: T.Object3D[], lamps: number) {
    reflectionStrength.value = 0;
    if (floor === undefined || lamps <= 0 || Math.cos(eye.rotation.y - filosofia.yaw) <= 0) return;
    const d = outside(eye.position),
      u = along(eye.position),
      h = eye.position.y - floor;
    if (d < 0.12 || d > 12 || Math.abs(u) > 10 || h > 5 || h < 0) return;
    const { x: left, y: bottom, z: right, w: top } = paneBounds;
    for (const root of actors) {
      if (!root.visible || (root !== player && root.name !== 'walking')) continue;
      const back = outside(root.position);
      if (back < 0.1 || back > 5.8 || Math.abs(root.position.y - floor) > 1.6) continue;
      // Intersect the line from the reflected eye to the walker with the pane.
      const centre = u + ((along(root.position) - u) * d) / (d + back);
      if (centre < left - 0.45 || centre > right + 0.45) continue;
      scene.children.push(root);
    }
    if (!scene.children.length) return;

    // Looking out through the back of the glass reverses the horizontal axis.
    // The asymmetric near plane lies exactly on the glass, clipping the room.
    view.position.copy(eye.position);
    view.position.x -= 2 * s * d;
    view.position.z -= 2 * c * d;
    view.near = d;
    view.far = d + 6;
    view.projectionMatrix.makePerspective(u - right, u - left, top - h, bottom - h, d, view.far);
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    view.updateMatrixWorld(true);
    map ??= new T.WebGLRenderTarget(256, 96);
    const previous = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      // Borrow posed meshes, leaving their parents in the street scene.
      for (const root of scene.children) root.updateMatrixWorld(true);
      renderer.setRenderTarget(map);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, view);
      reflectedPeople.value = map.texture;
      reflectionStrength.value = lamps * 0.35 * (1 - T.MathUtils.smoothstep(d, 8, 12));
    } finally {
      scene.children.length = 0;
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear, alpha);
    }
  }

  return {
    draw,
    dispose() {
      reflectionStrength.value = 0;
      reflectedPeople.value = null;
      map?.dispose();
      pose.dispose();
    },
  };
}
