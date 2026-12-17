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
// The last rise meets a sloping pavement, so sample its actual height.
export const cafeSteps = { first: .276, run: .325, rise: .166, count: 3 };
export function cafeTread(i: number, ground: number, floor: number) {
  return i >= cafeSteps.count ? ground : Math.max(ground, floor - Math.max(0, i) * cafeSteps.rise);
}

export function cafePace(p: { x: number; z: number }, sprint: boolean) {
  const { u, d } = deWerf.local(p);
  if (Math.abs(u) > .54 || d < -.3 || d > 1.8) return 1;
  const t = Math.min(1, (d + .3) / .56, (1.8 - d) / .54, (.54 - Math.abs(u)) / .22);
  const pace = cafeSteps.run * (sprint ? 5 / 6.8 : 3 / 2.45);
  return 1 + (pace - 1) * t * t * (3 - 2 * t);
}
