import { MathUtils, type PerspectiveCamera } from 'three';
import { jazzRoom } from '../../../shared/kater.ts';
import { chipShop } from '../../../shared/pepas.ts';
import { chipWindows } from './roomVisibility.ts';

const clamp = (x: number) => MathUtils.clamp(x, -1, 1);

// Measure only the actual door and the panes between the stone piers
// on Mechelsestraat. The wider visibility opening includes the awning.
const jazzWindows: typeof chipWindows = [
  [jazzRoom.at(-0.63, 0), jazzRoom.at(0.63, 0), 0, 2.53],
  [jazzRoom.at(-4.61, 0), jazzRoom.at(-1.01, 0), 0.923, 2.5],
  [jazzRoom.at(1.01, 0), jazzRoom.at(4.61, 0), 0.923, 2.5],
];
type Venue = typeof chipShop | typeof jazzRoom;

export function shopDaylight(camera: PerspectiveCamera, floor: number, room: Venue = chipShop) {
  const { x, y, z } = camera.position;
  const { x: pitch, y: yaw } = camera.rotation;
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const halfY = Math.tan(MathUtils.degToRad(camera.fov) / 2);
  const halfX = halfY * camera.aspect;
  let coverage = 0;
  for (const [a, b, sill, top] of room === jazzRoom ? jazzWindows : chipWindows) {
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
  let previous: Venue = chipShop;
  return (
    dt: number,
    view: PerspectiveCamera,
    floor: number | undefined,
    depth: number | undefined,
    night: number,
    rain: number,
    room: Venue = chipShop,
  ) => {
    let desired = 0;
    if (depth !== undefined && floor !== undefined) {
      if (previous !== room) stops = 0;
      previous = room;
      const jazz = room === jazzRoom;
      const light = shopDaylight(view, floor, room);
      const wall = 1 - MathUtils.smoothstep(light, jazz ? 0.06 : 0.18, jazz ? 0.38 : 0.64);
      // A third-person camera may still be in the street after its
      // subject has entered. Keep both sides of the threshold neutral.
      const distance = jazz ? Math.min(depth, -jazzRoom.local(view.position).d) : depth;
      const inside = jazz ? MathUtils.smoothstep(distance, 0.08, 2.1) : MathUtils.smoothstep(distance, -0.25, 1.47);
      const daylight = jazz ? 0.46 - 0.192 * rain : 0.26 - 0.106 * rain;
      desired = wall * inside * MathUtils.lerp(daylight, jazz ? -0.13 : -0.105, night);
    } else if (Math.abs(stops) < 0.0001 || !previous.nearby(view.position)) {
      stops = 0;
      return 1;
    }
    // Brightening a dark interior takes longer than protecting a
    // bright street on the way out. Ignore isolated lamps and signs.
    const rate =
      previous === jazzRoom ? (desired > stops ? 2.65 : 4.65) : Math.abs(desired) > Math.abs(stops) ? 3.2 : 5.8;
    stops = MathUtils.damp(stops, desired, rate, Math.min(dt, 1 / 30));
    return 2 ** stops;
  };
}
