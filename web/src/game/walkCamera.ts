import { Vector3 } from 'three';

// Keep both edges of the camera's near plane inside the same walkable
// corridor as its centre, including when a turn sweeps past a corner.
export function walkCamera() {
  const sample = new Vector3();
  let body = true;
  return {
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
    showBody(distance: number) {
      // Separate hide and restore distances prevent flicker when turning
      // slowly or breathing against the edge of a doorway.
      body = distance >= (body ? 1.55 : 1.8);
      return body;
    },
  };
}
