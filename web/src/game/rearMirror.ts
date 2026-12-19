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

// Retain the same buffers and instance order. Find the last instance
// that can reach the glass and trim the tail for this pass only.
export function rearBatches() {
  const clip = new T.Frustum(),
    pose = new T.Matrix4(),
    bounds = new T.Sphere(),
    extent = new T.Box3(),
    box = new T.Box3();
  const skipped: T.Mesh[] = [];
  const shortened: T.InstancedMesh[] = [],
    counts: number[] = [];
  const forests: T.InstancedBufferGeometry[] = [],
    trees: number[] = [];

  function skip(mesh: T.Mesh) {
    skipped.push(mesh);
    mesh.visible = false;
  }
  function cull(mesh: T.Object3D) {
    if (!(mesh instanceof T.Mesh)) return;
    const g = mesh.geometry;
    // Ground strips have a large enclosing sphere. Keep their original
    // paint order and reject a complete tile only when its bounds miss.
    if (g.attributes.pos4 && g.boundingBox) {
      box.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld);
      if (!extent.intersectsBox(box) || !clip.intersectsBox(box)) skip(mesh);
      return;
    }
    if (g instanceof T.InstancedBufferGeometry && g.attributes.tree) {
      // Street and district trees are ordered by distance. The shader
      // uses world-space roots and scales crown and sway by tree height.
      const a = g.attributes.tree;
      let end = Math.min(g.instanceCount, a.count);
      while (end > 0) {
        const i = end - 1,
          h = a.getW(i);
        bounds.center.set(a.getX(i), a.getY(i) + 0.5 * h, a.getZ(i));
        bounds.radius = 1.25 * h;
        if (clip.intersectsSphere(bounds)) break;
        end--;
      }
      if (!end) skip(mesh);
      else if (end < g.instanceCount) {
        forests.push(g);
        trees.push(g.instanceCount);
        g.instanceCount = end;
      }
      return;
    }
    if (!(mesh instanceof T.InstancedMesh) || !mesh.frustumCulled || !mesh.count) return;
    if ((g.index?.count ?? 0) * mesh.count < 12000 || !g.boundingSphere) return;
    mesh.updateWorldMatrix(true, false);
    let end = mesh.count;
    while (end > 0) {
      mesh.getMatrixAt(end - 1, pose);
      pose.premultiply(mesh.matrixWorld);
      bounds.copy(g.boundingSphere).applyMatrix4(pose);
      if (clip.intersectsSphere(bounds)) {
        if (!g.boundingBox) break;
        box.copy(g.boundingBox).applyMatrix4(pose);
        if (extent.intersectsBox(box) && clip.intersectsBox(box)) break;
      }
      end--;
    }
    if (!end) skip(mesh);
    else if (end < mesh.count) {
      // Three may cache the bounds on the first render. Include the
      // complete batch so the main camera can still see the far end.
      if (!mesh.boundingSphere) mesh.computeBoundingSphere();
      shortened.push(mesh);
      counts.push(mesh.count);
      mesh.count = end;
    }
  }
  return {
    hide(scene: T.Scene, camera: T.PerspectiveCamera) {
      clip.setFromProjectionMatrix(pose.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      extent.min.setScalar(-1);
      extent.max.setScalar(1);
      extent.applyMatrix4(pose.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse));
      scene.traverseVisible(cull);
    },
    restore() {
      for (const mesh of skipped) mesh.visible = true;
      for (let i = 0; i < shortened.length; i++) shortened[i].count = counts[i];
      for (let i = 0; i < forests.length; i++) forests[i].instanceCount = trees[i];
      skipped.length = shortened.length = counts.length = forests.length = trees.length = 0;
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
