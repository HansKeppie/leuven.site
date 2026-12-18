import { MathUtils, PerspectiveCamera } from 'three';
import { U } from './env.ts';

export interface CloseUp {
  x: number;
  y: number;
  z: number;
  pitch: number;
  yaw: number;
  // Tangent of half the vertical field of view of the cropped image.
  halfHeight: number;
  overscan?: number;
  // Limit an indoor photograph to the visible shelf or room.
  far?: number;
  layer?: number;
  target: HTMLCanvasElement;
  variant?: { uniform: { value: number }; value: number };
  complete: (ok: boolean) => void;
}

// One camera per street session. Borrow the existing render pass for a
// single frame, without moving the listener, streaming origin or player lens.
export function closeUpCamera() {
  const lens = new PerspectiveCamera();
  return (
    street: PerspectiveCamera,
    source: HTMLCanvasElement,
    shot: CloseUp,
    draw: (cam: PerspectiveCamera) => void,
  ) => {
    const { target, variant } = shot;
    const aspect = target.width / target.height;
    const scale = (shot.overscan ?? 1) * Math.max(1, aspect / street.aspect);
    const tangent = shot.halfHeight * scale;
    lens.copy(street, false);
    if (shot.layer !== undefined) lens.layers.set(shot.layer);
    lens.position.set(shot.x, shot.y, shot.z);
    lens.rotation.set(shot.pitch, shot.yaw, 0, 'YXZ');
    lens.zoom = 1;
    if (shot.far !== undefined) lens.far = Math.min(street.far, shot.far);
    lens.fov = MathUtils.radToDeg(2 * Math.atan(tangent));
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld(true);
    const px = U.uPx.value;
    const previous = variant?.uniform.value ?? 0;
    try {
      if (variant) variant.uniform.value = variant.value;
      U.uPx.value = (px * tangent * street.zoom) / Math.tan(MathUtils.degToRad(street.fov / 2));
      draw(lens);
    } finally {
      if (variant) variant.uniform.value = previous;
      U.uPx.value = px;
    }
    const height = Math.min(source.height / scale, source.width / aspect);
    const width = height * aspect;
    let copied = false;
    try {
      const ctx = target.getContext('2d');
      if (ctx && height > 0) {
        ctx.drawImage(
          source,
          (source.width - width) / 2,
          (source.height - height) / 2,
          width,
          height,
          0,
          0,
          target.width,
          target.height,
        );
        copied = true;
      }
    } catch (error) {
      console.warn('Could not copy the close-up', error);
    }
    shot.complete(copied);
  };
}
