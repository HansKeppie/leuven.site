import type { Point, WalkGrid } from '../../../shared/game.ts';
import { BusTrip } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';

// Check a real, continuous way out. Six metres puts the walker half a
// bus length from the drop. Keep the vehicle in place during the walk.
function escapePlatform(nav: WalkGrid, bus: BusTrip, start: Point) {
  const size = 24;
  const stride = 2 * size + 1;
  const seen = new Uint8Array(stride * stride);
  const queue = [{ x: 0, z: 0 }];
  const clear = (x: number, z: number) => {
    const p = { x: start.x + x / 4, z: start.z + z / 4 };
    return !bus.covers(p) && nav.positionOpen(p);
  };
  if (!clear(0, 0)) return;
  seen[size * stride + size] = 1;
  for (let i = 0; i < queue.length; i++) {
    const { x, z } = queue[i];
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const u = x + dx,
        v = z + dz,
        k = (v + size) * stride + u + size;
      if (seen[k] || !clear(u, v) || !clear(x + 0.5 * dx, z + 0.5 * dz)) continue;
      if (u * u + v * v >= size * size) return { x: start.x + u / 4, z: start.z + v / 4 };
      seen[k] = 1;
      queue.push({ x: u, z: v });
    }
  }
}

export function inspectCalls(routes: BusRoute[], nav: WalkGrid) {
  return routes.flatMap((route) => {
    const bus = new BusTrip(route, new Path(route.points), 0);
    return route.stops.map(([, name], index) => {
      bus.arrive(index);
      const { x, z, heading: h } = bus.position;
      const out = bus.exit((p) => nav.positionOpen(p));
      const sin = Math.sin(h),
        cos = Math.cos(h);
      const f = (out.x - x) * sin + (out.z - z) * cos;
      const side = -(out.x - x) * cos + (out.z - z) * sin;
      // Use both actual doorway centres in stadsbus.py, independently
      // of the stepping distances used by the game.
      const door = Math.abs(f - 4.49) < 0.05 ? 'front' : Math.abs(f + 0.47) < 0.05 ? 'middle' : undefined;
      const gap = side - 1.236;
      const issues: string[] = [];
      if (!door) issues.push('not aligned to a door');
      if (side <= 1.9) issues.push('insufficient clearance');
      const steps = Math.ceil(Math.abs(gap) / 0.05);
      for (let j = 0; j <= steps; j++) {
        const d = 1.236 + (gap * j) / steps;
        if (!nav.positionOpen({ x: x + f * sin - d * cos, z: z + f * cos + d * sin })) {
          issues.push('blocked door to landing');
          break;
        }
      }
      const end = escapePlatform(nav, bus, out);
      if (!end) issues.push('no connected walk');
      return { line: route.line, direction: route.destination, name, index, door, gap, out, end, issues };
    });
  });
}
