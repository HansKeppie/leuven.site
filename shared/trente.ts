import { doorSteps } from './doorSteps.ts';
import { frontPoint, trente } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './trente.json' with { type: 'json' };

// The existing wing follows Grasmushof, not the longer axis of the street tile.
// Place the origin in the real doorway. Positive u runs towards Kapucijnenvoer.
const corner = frontPoint(trente, trente.left, 0.0295);
export const trenteDoor = {
  x: corner.x - trente.door * Math.cos(trente.sideYaw),
  z: corner.z + trente.door * Math.sin(trente.sideYaw),
  yaw: trente.sideYaw,
};
export { trente };
export const trentePlan = plan;
const frame = publicRoom(trenteDoor, plan, (u, d) => {
  if (u < plan.glass + 0.54 || u > 2.91 || d < -6.43) return true;
  if (u > -2.104 && d < plan.counter + 0.56) return true;
  if (u < -3.89 && u > plan.screen - 0.47 && d > -3.91) return true;
  if (u <= plan.screen + 0.48 && d > -0.91) return true;
  for (const [x, z] of plan.tables) {
    if (Math.abs(x - u) < 1.17 && Math.abs(z - d) < 0.954) return true;
  }
  return false;
});
export const latticeRoom = {
  ...frame,
  entry: frame.point(0, -2.205),
};
export const trenteSteps = doorSteps(latticeRoom, trenteDoor.yaw, 0.426, 0.207, 0.157, 4);
export function trenteArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
