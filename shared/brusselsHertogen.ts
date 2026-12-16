import plan from './brusselsHertogen.json' with { type: 'json' };
import { street, coveredEntries } from './shopStreet.ts';

const line = street(plan);
export const hertogenCentre = { ...line.point(plan.centre), grade: plan.grade };
export const hertogenDisplays = plan.fronts.map(([name, trade, a, b, u, d]) =>
  line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
);
export const hertogenPassages = coveredEntries(plan, hertogenDisplays);
export const hertogenStands = plan.stands;
export function hertogenUpper(x: number, z: number) {
  return hertogenDisplays.some((site) => site.x === x && site.z === z);
}
