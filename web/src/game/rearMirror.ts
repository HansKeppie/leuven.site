import * as T from 'three';

// The estate faces +X and the driver sits on its -Z side. The glass
// bisects the rays to the seated eye and through the centre of the hatch.
export const mirrorSize = new T.Vector2(0.291, 0.076);
const centre = new T.Vector3(0.685, 1.536, 0);
const normal = new T.Vector3(0.07, 1.427, -0.432)
  .sub(centre)
  .normalize()
  .add(new T.Vector3(-1, -0.078, 0).normalize())
  .normalize();
const across = new T.Vector3(0, 1, 0).cross(normal).normalize();
export const mirrorMount = new T.Matrix4().makeBasis(across, normal.clone().cross(across), normal).setPosition(centre);
const eyeLocal = new T.Vector3(),
  inverse = new T.Matrix4(),
  reflected = new T.Matrix4();

// The reflected eye looks out from behind the glass. Its right points
// along the negative pane X axis. Swap texture U once on the way back.
export function rearLens(view: T.PerspectiveCamera, eye: T.Vector3, glass: T.Matrix4) {
  const { x, y, z } = eyeLocal.copy(eye).applyMatrix4(inverse.copy(glass).invert());
  if (z < 0.05) return false;
  view.position.set(x, y, -z).applyMatrix4(glass);
  reflected.makeRotationY(Math.PI).premultiply(glass);
  view.quaternion.setFromRotationMatrix(reflected);
  view.near = z;
  view.far = 58;
  const w = mirrorSize.x / 2,
    h = mirrorSize.y / 2;
  view.projectionMatrix.makePerspective(x - w, x + w, h - y, -h - y, z, view.far);
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
  view.updateMatrixWorld(true);
  return true;
}

// A single batch of parked bicycles can span an entire square. Three
// culls the batch as a whole. Check the individual bounds for the narrow
// rear window and leave all buffers intact for the main camera.
function rearBatches() {
  const clip = new T.Frustum(),
    pose = new T.Matrix4(),
    bounds = new T.Sphere();
  const skipped: T.InstancedMesh[] = [];
  function cull(mesh: T.Object3D) {
    if (!(mesh instanceof T.InstancedMesh) || !mesh.frustumCulled || mesh.count < 2) return;
    const g = mesh.geometry;
    if ((g.index?.count ?? 0) * mesh.count < 12000 || !g.boundingSphere) return;
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, pose);
      bounds.copy(g.boundingSphere).applyMatrix4(pose.premultiply(mesh.matrixWorld));
      if (clip.intersectsSphere(bounds)) return;
    }
    skipped.push(mesh);
    mesh.visible = false;
  }
  return {
    hide(scene: T.Scene, camera: T.PerspectiveCamera) {
      clip.setFromProjectionMatrix(pose.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      scene.traverseVisible(cull);
    },
    restore() {
      for (const mesh of skipped) mesh.visible = true;
      skipped.length = 0;
    },
  };
}

export function rearMirror(renderer: T.WebGLRenderer, scene: T.Scene) {
  const view = new T.PerspectiveCamera();
  view.name = 'Rear view';
  const glass = new T.Matrix4(),
    inset = new T.Matrix4(),
    batches = rearBatches(),
    sight = new T.Frustum(),
    pane = new T.Sphere(new T.Vector3(), mirrorSize.length() / 2);
  const surface = new T.Mesh(
    new T.PlaneGeometry(mirrorSize.x, mirrorSize.y),
    new T.MeshBasicMaterial({ fog: false, color: 0xe9f3f8 }),
  );
  surface.name = 'Rear mirror';
  surface.matrixAutoUpdate = false;
  surface.visible = false;
  const rim = new T.Mesh(
    new T.BoxGeometry(mirrorSize.x + 0.015, mirrorSize.y + 0.014, 0.008),
    new T.MeshBasicMaterial({ color: 0x18202a, fog: false }),
  );
  rim.position.z = -0.0045;
  surface.add(rim);
  scene.add(surface);
  let target: T.WebGLRenderTarget | undefined;
  let next = 0;
  function draw(eye: T.PerspectiveCamera, body: T.Object3D | undefined, mini: boolean, now: number) {
    surface.visible = false;
    if (!body) {
      next = 0;
      return;
    }
    body.updateWorldMatrix(true, false);
    glass.multiplyMatrices(body.matrixWorld, mirrorMount);
    if (!rearLens(view, eye.position, glass)) return;
    rim.visible = eye.aspect < 1.23;
    if (!rim.visible) {
      sight.setFromProjectionMatrix(inset.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
      pane.center.setFromMatrixPosition(glass);
      if (!sight.intersectsSphere(pane)) {
        next = 0;
        return;
      }
    }
    const width = mini ? 144 : 288;
    if (!target) {
      target = new T.WebGLRenderTarget(width, mini ? 38 : 76, { type: T.HalfFloatType });
      target.texture.repeat.x = -1;
      target.texture.offset.x = 1;
      surface.material.map = target.texture;
    }
    if (target.width !== width) {
      target.setSize(width, mini ? 38 : 76);
      next = 0;
    }
    if (now >= next) {
      const prior = renderer.getRenderTarget();
      try {
        batches.hide(scene, view);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, view);
        next = now + (mini ? 65 : 30);
      } finally {
        batches.restore();
        renderer.setRenderTarget(prior);
      }
    }
    // Keep the full reflection below the top controls when the narrow
    // windscreen crops the physical mirror out of the picture.
    if (rim.visible) {
      const depth = 0.32;
      const halfHeight = depth / eye.projectionMatrix.elements[5];
      const ratio = (halfHeight * Math.min(0.73, 1.22 * eye.aspect)) / mirrorSize.x;
      // Centre at 26.5% on tall phones. Leave about 182 CSS pixels
      // above the centre for the driving and parking prompts on short ones.
      const centreY = T.MathUtils.clamp(182 / innerHeight, 0.265, 0.38);
      inset.makeScale(ratio, ratio, ratio).setPosition(0, halfHeight * (1 - 2 * centreY), -depth);
      surface.matrix.multiplyMatrices(eye.matrixWorld, inset);
    } else {
      surface.matrix.multiplyMatrices(glass, inset.makeTranslation(0, 0, 0.002));
    }
    surface.matrixWorldNeedsUpdate = true;
    surface.visible = true;
  }
  return {
    draw,
    dispose() {
      scene.remove(surface);
      surface.material.dispose();
      surface.geometry.dispose();
      rim.material.dispose();
      rim.geometry.dispose();
      target?.dispose();
    },
  };
}
