import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './baracca.json' with { type: 'json' };

// The Tiensestraat entrance is at the far left of the awning. The
// restaurant also has a street-facing terrace around the corner.
export const baracca = { file: 'Baracca', x: 211.92, z: 193.5, yaw: ((180 - 73.05) * Math.PI) / 180 };
export const baraccaPlan = plan;
export const pizzaDoor = { ...frontPoint(baracca, plan.door, 0), yaw: baracca.yaw };
const frame = publicRoom(pizzaDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  // Leave the forecourt open between the entrance and both aisles.
  if (d < plan.crossbar + 1.1 && x < plan.counter + 1.12) return true;
  const stool = plan.screen - plan.stoolInset;
  if (d < -3.28 && x > stool - plan.stoolRadius - 0.31 && x < plan.screen + 0.43) return true;
  return x > 2.86;
});
export const pizzeria = {
  ...frame,
  // Face the short leg of the counter on entering from Explore.
  entry: frame.point(0, -1.95, -0.96),
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn),
};
export function pizzaArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
