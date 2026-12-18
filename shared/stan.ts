import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './stan.json' with { type: 'json' };

// GRB 2873465. The entrance faces across the cut corner, between both streets.
export const stan = { file: 'Stan', x: 151.28, z: 942.905, yaw: Math.atan2(2.25, 0.42) };
export const stanPlan = plan;
const [left, a, b, right] = plan.front;
export const stanGlazing = plan.front.slice(1).map(([x, z], i) => {
  const [u, d] = plan.front[i];
  const turn = Math.atan2(d - z, x - u);
  const mid = frontPoint(stan, (x + u) / 2, (d + z) / 2);
  return { ...mid, yaw: stan.yaw + turn, width: Math.hypot(x - u, z - d) / 2, depth: 0.76 };
});
// Signed perpendicular distance from the four side walls. Keep the two
// pavement triangles open and the opposite flats outside the visit.
export const stanSides = [
  [left, a],
  [b, right],
  [[left[0] + plan.taper, left[1] - 1], left],
  [right, [right[0] - plan.taper, right[1] - 1]],
].map(([[x, z], [u, d]]) => {
  const length = Math.hypot(u - x, d - z);
  const a = (z - d) / length,
    b = (u - x) / length;
  return { a, b, c: -(a * x + b * z) };
});
function sideDistance(u: number, d: number) {
  let edge = -Infinity;
  for (const { a, b, c } of stanSides) edge = Math.max(edge, a * u + b * Math.min(0, d) + c);
  return edge;
}
const seats = plan.tables.map(([x, z, yaw]) => ({ x, z, c: Math.cos(yaw), s: Math.sin(yaw) }));
export const stanRoom = publicRoom(stan, { ...plan, halfWidth: 6.57, sideDistance }, (u, d) => {
  if (d < plan.counter + 0.4 || (u > plan.shelf - 0.69 && u < plan.shelf + 1.19 && d < plan.counter + 2.28))
    return true;
  if (plan.stools.some((x) => Math.hypot(u - x, d - plan.counter - 0.53) < 0.54)) return true;
  return seats.some(({ x, z, c, s }) => {
    const dx = u - x,
      dz = d - z;
    return Math.abs(dx * c - dz * s) < 1.132 && Math.abs(dx * s + dz * c) < 0.691;
  });
});
export const stanSteps = doorSteps(stanRoom, stan.yaw, 0.24, 0.35, plan.floor, 1);
export function stanArrival(drop: RoamDrop) {
  const p = stanRoom.visit(drop);
  if (p?.inside && p.d < -0.46 && stanRoom.access(p.u, p.d)) return drop;
}
