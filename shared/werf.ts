import { doorSteps } from './doorSteps.ts';
import plan from './werf.json' with { type: 'json' };
import { werf } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';

const [start, end, front] = plan.counter;
export const cafePlan = {
  halfWidth: (plan.right - plan.left) / 2,
  centre: (plan.right + plan.left) / 2,
  floor: plan.floor,
  tables: plan.tables,
  depth: plan.depth,
  opening: .69,
};

// Keep a clear route between the chairs on both sides of each table.
// The counter and its return enclose the shelves behind the taps.
const room = publicRoom(werf, cafePlan, (u, d) => {
  if (u > start - .32 && u < end + .32 && d < front + .32) return true;
  return plan.tables.some(([x, z]) => Math.abs(u - x) < 1.15 && Math.abs(d - z) < .93);
});

// The first row of terrace furniture begins before the usual 4.2 m approach.
export const deWerf = { ...room, approach: room.point(0, 3.35) };

// These are the three exposed caps of Werf_Door in hogeschool_fronts.py.
export const cafeSteps = doorSteps(deWerf, werf.yaw, .276, .325, .166, 3);
export const cafePace = cafeSteps.pace;
