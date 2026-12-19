import { MathUtils, Vector3, type PerspectiveCamera } from 'three';

const up = new Vector3(0, 1, 0);

// The view is rebuilt from the seated driver's head each frame. Keep
// the glance local to the camera so the steering and pose never see it.
export function cabinLook() {
  let yaw = 0,
    pitch = 0,
    pause = 0;
  function reset() {
    yaw = pitch = pause = 0;
  }
  return {
    reset,
    turn(dx: number, dy: number, locked: boolean) {
      yaw = MathUtils.clamp(yaw - dx, -1.68, 1.68);
      pitch = MathUtils.clamp(pitch - dy, -0.86, 0.58);
      // A locked mouse has no end-of-drag event.
      pause = locked ? 0.65 : 0;
    },
    apply(cam: PerspectiveCamera, dt: number, held: boolean, still: boolean, side: number, dash: boolean) {
      pause = Math.max(0, pause - dt);
      if (side || dash || (!held && !pause)) {
        const x = dash ? 0 : side * 1.44;
        const y = dash ? -0.75 : 0;
        yaw = still ? x : MathUtils.damp(yaw, x, 11, dt);
        pitch = still ? y : MathUtils.damp(pitch, y, 11, dt);
        if (!side && !dash && Math.abs(yaw) + Math.abs(pitch) < 0.0006) reset();
      }
      if (yaw) cam.rotateOnWorldAxis(up, yaw);
      if (pitch) cam.rotateX(pitch);
    },
  };
}
