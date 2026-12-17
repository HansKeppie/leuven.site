import { Vector3 } from 'three';

// Keep both edges of the camera's near plane inside the same walkable
// corridor as its centre, including when a turn sweeps past a corner.
export function walkCamera() {
  const sample = new Vector3();
  let body = true;
  let clearTime = 0;
  let velocity = 0;
  return {
    resetReturn() {
      velocity = 0;
    },
    extend(length: number, clear: number, dt: number, smooth = true) {
      // Retraction always wins. Carry no momentum through a new obstruction
      // or into another camera mode.
      if (clear <= length || !smooth) {
        velocity = 0;
        return Math.min(clear, length + 2.7 * dt);
      }
      // Exact critically damped spring for this frame's available distance.
      // Measure in fractions of the arm so bicycles settle as quickly as walkers.
      const gap = clear - length;
      const rate = 6.8;
      const slope = velocity - rate * gap;
      const decay = Math.exp(-rate * dt);
      const remaining = (gap - slope * dt) * decay;
      if (remaining <= 0.00005) {
        velocity = 0;
        return clear;
      }
      velocity = (velocity - rate * slope * dt) * decay;
      return clear - remaining;
    },
    clearance(origin: Vector3, arm: Vector3, radius: number, blocked: (p: Vector3) => boolean) {
      const length = arm.length();
      const count = Math.ceil(length / 0.125);
      const side = radius / (Math.hypot(arm.x, arm.z) || 1);
      const dx = arm.z * side,
        dz = -arm.x * side;
      function hit(t: number) {
        sample.copy(origin).addScaledVector(arm, t);
        if (blocked(sample)) return true;
        sample.x += dx;
        sample.z += dz;
        if (blocked(sample)) return true;
        sample.x -= 2 * dx;
        sample.z -= 2 * dz;
        return blocked(sample);
      }
      for (let i = 1; i <= count; i++) {
        if (!hit(i / count)) continue;
        let safe = (i - 1) / count,
          stop = i / count;
        for (let j = 0; j < 4; j++) {
          const mid = (safe + stop) / 2;
          if (hit(mid)) stop = mid;
          else safe = mid;
        }
        return Math.max(0, safe - radius / length);
      }
      return 1;
    },
    showBody(distance: number, dt: number) {
      // Pull the body out immediately if the lens would clip the head.
      // A sliver of open space between two corners can exceed both
      // distance thresholds for several frames during an ordinary turn.
      // Show the whole figure only once the view has stayed clear.
      if (distance < 1.55) body = false;
      if (body || distance < 1.8) clearTime = 0;
      else {
        clearTime += Math.min(dt, 0.05);
        body = clearTime >= 0.2;
      }
      return body;
    },
  };
}
