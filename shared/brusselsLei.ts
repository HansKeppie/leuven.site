import plan from './brusselsLei.json' with { type: 'json' };
import { street, coveredEntries } from './shopStreet.ts';

const line = street(plan);
export const leiCentre = { ...line.point(plan.centre), grade: plan.grade };
export const leiDisplays = plan.fronts.map(([name, trade, a, b, u, d]) =>
  line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
);
export const leiPassages = coveredEntries(plan, leiDisplays);
export const leiStands = plan.stands;
export function leiUpper(x: number, z: number) {
  return leiDisplays.some((site) => site.x === x && site.z === z);
}
