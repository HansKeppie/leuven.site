import * as T from 'three';

// Walkers and platform visitors are direct children of the street scene.
// Prepare everyone close enough to cast a nearby shadow, and anyone the
// camera could see. A quick turn can change this set between two frames.
export function poseQueue(eye: T.Vector3, view: T.Frustum, now = () => performance.now()) {
  const pending = new Map<T.Object3D, () => void>();
  const bounds = new T.Sphere(new T.Vector3(), 1.7);
  const urgent = (root: T.Object3D) => {
    bounds.center.copy(root.position);
    bounds.center.y += 1;
    return bounds.center.distanceToSquared(eye) <= 22 ** 2 || view.intersectsSphere(bounds);
  };
  return {
    add(root: T.Object3D, prepare: () => void) {
      if (urgent(root)) prepare();
      else pending.set(root, prepare);
    },
    cancel(root: T.Object3D) {
      pending.delete(root);
    },
    update() {
      if (!pending.size) return;
      const until = now() + 1.6;
      // Prepare at least one actor on slow devices. Recheck all the
      // bounds even after the time slice runs out.
      let used = false;
      for (const [root, prepare] of pending) {
        if (used && now() >= until && !urgent(root)) continue;
        pending.delete(root);
        prepare();
        used = true;
      }
    },
  };
}

export type PoseQueue = ReturnType<typeof poseQueue>;
