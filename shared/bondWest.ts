import crossing from './bondCrossing.json' with { type: 'json' };
import theatre from './bondTheatre.json' with { type: 'json' };
import plan from './bondWest.json' with { type: 'json' };
import { street } from './shopStreet.ts';

function block(data: typeof plan | typeof theatre | typeof crossing) {
  const line = street(data);
  const displays = data.fronts.map(([name, trade, a, b, u, d]) =>
    line.display(name, trade, Number(a), Number(b), Number(u), Number(d)),
  );
  return { centre: line.point(data.centre), displays };
}
export const { centre: bondCentre, displays: bondDisplays } = block(plan);
export const { centre: theatreCentre, displays: theatreDisplays } = block(theatre);
export const { centre: crossingCentre, displays: crossingDisplays } = block(crossing);
export const theatreStands = theatre.stands;
export const crossingStands = crossing.stands;
export const allBondDisplays = [...bondDisplays, ...theatreDisplays, ...crossingDisplays];
