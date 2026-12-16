import theatre from './bondTheatre.json' with { type: 'json' };
import plan from './bondWest.json' with { type: 'json' };
import { street } from './shopStreet.ts';

const line = street(plan);
export const bondCentre = line.point(plan.centre);
export const bondDisplays = plan.fronts.map(([name, trade, a, b, u, d]) =>
  line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
);

const row = street(theatre);
export const theatreCentre = row.point(theatre.centre);
export const theatreDisplays = theatre.fronts.map(([name, trade, a, b, u, d]) =>
  row.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
);
export const theatreStands = theatre.stands;
export const allBondDisplays = [...bondDisplays, ...theatreDisplays];
