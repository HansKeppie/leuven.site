import { squareDisplays } from './bondWest.ts';
import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './zarza.json' with { type: 'json' };

// The stone lintel and upper lights are part of the continuous Bondgenotenlaan
// elevation. Use those exact endpoints to keep the narrow doorway aligned.
export const zarza = { ...squareDisplays[16], file: 'Zarza' };
export const zarzaPlan = plan;
export const zarzaDoor = { ...frontPoint(zarza, plan.door, 0), yaw: zarza.yaw };
export const zarzaOpening = { ...zarza, width: plan.halfWidth, depth: plan.garden };
const frame = publicRoom(zarzaDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  if (d < -17.68) return true;
  if (d < plan.stair - 1.15) {
    if (Math.abs(x) > 1.07) return true;
    return plan.rounds.some((z) => Math.abs(z - d) < 0.99 && Math.abs(x) > 0.568);
  }
  if (d < plan.stair + 0.68) return Math.abs(x) > 0.58;
  if (d < -4.01 && x < -0.49) return true;
  if (d < -2.29 && x < -1.52) return true;
  if (x > 0.597 && plan.tables.some((z) => Math.abs(z - d) < 0.94)) return true;
  return x > 1.246;
});
export const glassRoom = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn),
};
export const zarzaSteps = doorSteps(frame, zarza.yaw, 0.354, 0.304, 0.152, 3);

// Two more risers connect the bar to the raised conservatory. Match the
// continuous body path used at the entrance and keep both landings flat.
export function zarzaLevel(d: number) {
  return plan.floor + plan.rise * Math.max(0, Math.min(2, (plan.stair - d) / plan.run));
}
export function zarzaArrival(drop: RoamDrop) {
  const pos = frame.visit(drop);
  if (pos?.inside && pos.d < -0.46 && frame.access(pos.u, pos.d)) return drop;
}
