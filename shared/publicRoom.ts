import type { Point, WalkGrid } from './game.ts';

// Walk through a real opening in a replacement façade. The outer pavement
// stays on the city grid, which still treats the building as solid.
export function publicRoom(
  site: Point & { yaw: number; y?: number },
  plan: { halfWidth: number; depth: number; floor: number; opening: number; counterStop?: number; pavement?: number; centre?: number; skew?: number; flare?: number; sideDistance?: (u: number, d: number) => number },
  blocked: (u: number, d: number) => boolean,
) {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
  const centre = plan.centre ?? 0;
  const skew = plan.skew ?? 0;
  const flare = plan.flare ?? 0;
  const stop = plan.counterStop ?? -Infinity;
  // A positive flare widens the room with every metre behind the door.
  const offset = (u: number, d: number) => {
    // A clipped corner can have two walls on either side of the door.
    if (plan.sideDistance) return plan.halfWidth + plan.sideDistance(u, d);
    const back = Math.min(0, d);
    return Math.abs(u - centre + skew * back) + flare * back;
  };
  const reach = Math.hypot(plan.halfWidth + Math.abs(centre) + (Math.abs(skew) + flare) * plan.depth, plan.depth) + 3;
  const nearby = (p: Point) => Math.abs(p.x - site.x) < reach && Math.abs(p.z - site.z) < reach;
  function point(u: number, d: number, turn = 0) {
    return { x: site.x + u * c + d * s, z: site.z - u * s + d * c, yaw: site.yaw + turn };
  }
  function local(p: Point) {
    const x = p.x - site.x, z = p.z - site.z;
    return { u: x * c - z * s, d: x * s + z * c };
  }
  function visit(p: Point) {
    if (!nearby(p)) return;
    const { u, d } = local(p);
    const inside = d < 0.46 && d > -plan.depth && offset(u, d) < plan.halfWidth;
    if (inside || (d >= 0.46 && d < 5.3 && Math.abs(u) < plan.opening + 1.2)) return { u, d, inside };
  }
  function access(u: number, d: number) {
    if (d > (plan.pavement ?? 1.25) || d < -plan.depth - 0.25 || offset(u, d) > plan.halfWidth + 0.25) return;
    if (d > 1.25 && Math.abs(u) >= plan.opening - 0.39) return;
    if (d > -1.32) return Math.abs(u) < plan.opening - 0.39;
    return d >= stop - 1e-8 && offset(u, d) < plan.halfWidth - 0.66 && d > -plan.depth + 0.71 && !blocked(u, d);
  }
  function walk(nav: WalkGrid, p: Point, dx: number, dz: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.07));
    const du = (dx * c - dz * s) / steps, dd = (dx * s + dz * c) / steps;
    let { u, d } = local(p);
    const open = (a: number, b: number) => access(a, b) ?? nav.positionOpen(point(a, b));
    for (let i = 0; i < steps; i++) {
      let across = du, depth = dd;
      if (dd < 0 && d + dd < stop && d >= stop - 1e-8 && offset(u, d) < plan.halfWidth) {
        // The aisle runs diagonally toward a straight counter. Clip the
        // part of the step beyond it, including the aisle's lateral drift.
        // Leave any extra strafe intact and never reverse its direction.
        depth = stop - d;
        across += skew * (dd - depth);
        if (across * du <= 0) across = 0;
      }
      if (open(u + across, d + depth)) {
        u += across;
        d += depth;
      } else if (Math.abs(across) > 1e-8 && open(u + across, d)) u += across;
      else if (open(u, d + depth)) d += depth;
    }
    const next = point(u, d);
    p.x = next.x;
    p.z = next.z;
  }
  return {
    nearby, visit, point, local, walk, access,
    y: (site.y ?? 0) + plan.floor,
    approach: point(0, 4.2),
    entry: point(0, -1.84),
    exit: point(0, 3.4, Math.PI),
  };
}
