import { peacockRoom, raffatPlan, raffatLevel } from '../../../shared/raffat.ts';

type Spot = { u: number; d: number };
const downstairs = raffatPlan.floor + 3 * raffatPlan.step;
const [first, middle, last] = raffatPlan.tables;
const landing = -5.179;

// Each crop ends inside the restaurant. Keep the model on the street
// layer too, but omit the street behind the walls from the seat photos.
export const reservationLayer = 7;

// Put the lens above the centre of an actual leather chair. Aim from
// that chair across the table at a different landmark for each booking.
function view(table: number, x: number, z: number, side: number, toward: number[], pitch: number, hint: string) {
  const seat = peacockRoom.at(x - 0.27, z + side * 0.567);
  const target = peacockRoom.at(toward[0], toward[1]);
  return {
    table,
    hint,
    lens: {
      ...seat,
      yaw: Math.atan2(seat.x - target.x, seat.z - target.z),
      pitch,
      halfHeight: 0.56,
      far: 13,
      layer: reservationLayer,
    },
    height: (table === 3 ? raffatPlan.gallery : downstairs) + 1.18,
  };
}

export const reservations = [
  view(0, 1.562, first, 1, [2.4, -5.86], -0.07, 'Look for the peacock above the first table on the right.'),
  view(
    3,
    0.59,
    landing,
    -1,
    [0.98, -3.72],
    -0.08,
    'Pass the bar, turn left twice and climb to the table by the hanging plants.',
  ),
  view(2, 1.562, last, 1, [0.26, -13.6], -0.08, 'Find the last table before the bar, facing the bottles.'),
  view(
    1,
    1.562,
    middle,
    1,
    [-1.32, -9.49],
    -0.07,
    'Stand by the middle table downstairs, across from the brass stair rail.',
  ),
];

export function besideTable(p: Spot) {
  const x = p.u + Math.min(p.d, 0) * raffatPlan.skew;
  if (x < raffatPlan.rail) return raffatLevel(p) === raffatPlan.gallery && Math.abs(landing - p.d) < 0.94 ? 3 : -1;
  if (x < -0.39) return -1;
  return raffatPlan.tables.findIndex((z) => Math.abs(z - p.d) < 0.95);
}

export class Reservation {
  private cursor = 0;
  current?: (typeof reservations)[number];
  hint = false;

  action(p: Spot) {
    if (!this.current) return p.d > -3.1 ? 'Find your table' : '';
    return besideTable(p) < 0 ? 'Reservation photo' : 'Check this table';
  }

  book() {
    this.current = reservations[this.cursor];
    this.cursor = (this.cursor + 1) % reservations.length;
    this.hint = false;
  }

  check(p: Spot) {
    if (!this.current || besideTable(p) < 0) return 'photo';
    return besideTable(p) === this.current.table ? 'found' : 'miss';
  }

  clear() {
    this.current = undefined;
    this.hint = false;
  }
}
