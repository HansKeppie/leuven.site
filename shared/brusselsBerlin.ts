import plan from './brusselsBerlin.json' with { type: 'json' };
import { street, coveredEntries } from './shopStreet.ts';

const line = street(plan);
export const berlinCentre = { ...line.point(plan.centre), grade: plan.grade };
export const berlinDisplays = plan.fronts.map(([name, trade, a, b, u, d]) =>
  line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
);
export const berlinPassages = coveredEntries(plan, berlinDisplays);
export const berlinStands = [
  ...plan.stands,
  ...plan.tables.flatMap(([u, d]) => [
    [5, u, d, 0.42, 0.89],
    [5, u - 0.575, d, 0.292, 0.89],
    [5, u + 0.575, d, 0.292, 0.89],
  ]),
];

// The tile carries one continuous upper wall from Bar Berlin through Illumina.
export function berlinUpper(x: number, z: number) {
  return (x === -546.34375 && z === -98.0625) || berlinDisplays.some((site) => site.x === x && site.z === z);
}
