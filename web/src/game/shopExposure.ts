import { MathUtils, type PerspectiveCamera } from 'three';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';

// The clear door on the bevel and the two panes in pepas.py. A projection
// of their screen area avoids reading pixels back from the GPU every frame.
const openings = [
  [chipShop.point(-0.66, 0), chipShop.point(0.66, 0), 0.02, 2.49],
  [shopPoint(0.16, 0), shopPoint(3.02, 0), 0.48, 2.51],
  [{ x: -7.44, z: 297.47 }, { x: -4.06, z: 298.45 }, 0.48, 2.51],
] as const;
const clamp = (x: number) => MathUtils.clamp(x, -1, 1);

export function shopDaylight(camera: PerspectiveCamera, floor: number) {
  const { x, y, z } = camera.position;
  const { x: pitch, y: yaw } = camera.rotation;
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const halfY = Math.tan(MathUtils.degToRad(camera.fov) / 2);
  const halfX = halfY * camera.aspect;
  let coverage = 0;
  for (const [a, b, sill, top] of openings) {
    // Clip the horizontal span at the eye. Use the middle depth of the
    // clipped span to estimate how much lies above and below the frame.
    let ua = (a.x - x) * c - (a.z - z) * s,
      ub = (b.x - x) * c - (b.z - z) * s;
    let da = -(a.x - x) * s - (a.z - z) * c,
      db = -(b.x - x) * s - (b.z - z) * c;
    if (Math.max(da, db) <= 0.05) continue;
    if (da < 0.05) {
      ua += ((ub - ua) * (0.05 - da)) / (db - da);
      da = 0.05;
    } else if (db < 0.05) {
      ub += ((ua - ub) * (0.05 - db)) / (da - db);
      db = 0.05;
    }
    const width = Math.abs(clamp(ua / (da * halfX)) - clamp(ub / (db * halfX)));
    if (!width) continue;
    const depth = 0.5 * (da + db);
    const highest = clamp(((floor + top - y) / depth - Math.tan(pitch)) / halfY);
    const lowest = clamp(((floor + sill - y) / depth - Math.tan(pitch)) / halfY);
    coverage += 0.25 * width * (highest - lowest);
  }
  return Math.min(1, coverage);
}

export function shopExposure() {
  let stops = 0;
  return (
    dt: number,
    view: PerspectiveCamera,
    floor: number | undefined,
    depth: number | undefined,
    night: number,
    rain: number,
  ) => {
    let desired = 0;
    if (depth !== undefined && floor !== undefined) {
      const wall = 1 - MathUtils.smoothstep(shopDaylight(view, floor), 0.18, 0.64);
      const inside = MathUtils.smoothstep(depth, -0.25, 1.47);
      // The room is darker than a sunny street but brighter than the
      // pavement at night. Keep the menu from flaring after sunset.
      desired = wall * inside * MathUtils.lerp(0.26 - 0.106 * rain, -0.105, night);
    } else if (Math.abs(stops) < 0.0001 || !chipShop.nearby(view.position)) {
      stops = 0;
      return 1;
    }
    const rate = Math.abs(desired) > Math.abs(stops) ? 3.2 : 5.8;
    stops = MathUtils.damp(stops, desired, rate, Math.min(dt, 1 / 30));
    return 2 ** stops;
  };
}
