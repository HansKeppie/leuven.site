import { Vector3 } from 'three';
import type { Practice } from './rowing.ts';
import type { Point } from '../../../shared/game.ts';
import { canalAngle, moorings, north, south, quay, waterline } from '../../../shared/vaartkom.ts';
import type { Vessel, Berth } from './mooring.ts';

// Aft seating planes, wheel centres and steps correspond to Jacht0–2 in haven.py.
export const styles = [
  { seat: new Vector3(0, 1.735, 4.57), steps: 3, speed: 0.87, rudder: 0.57, spread: 1.75, wash: 4.15 },
  { seat: new Vector3(0, 2.555, 4.46), steps: 5, speed: 0.74, rudder: 0.41, spread: 1.91, wash: 4.4 },
  { seat: new Vector3(0, 1.075, 4.32), steps: 1, speed: 0.65, rudder: 0.68, spread: 1.53, wash: 3.98 },
];
export type Yacht = (typeof styles)[number];

// Pick the quarter facing clear pavement at each slip. The opposite ends
// of several north-bank gangways would lead directly into planting tubs.
const quarters = [1, 1, 1, -1, 1, 1, 1, 1, -1, -1, -1, 1, -1, -1, 1, 1, 1, -1, -1, -1, 1, 1, 1];
// Quay elevations sampled from the packed Leuven terrain at each ramp.
const heights = [
  1.313, 1.342, 1.375, 1.379, 1.377, 1.289, 1.244, 1.19, 1.19, 1.214, 1.046, 1.126, 1.185, 1.306, 1.36, 1.349, 1.375,
  1.358, 1.305, 1.255, 1.239, 1.42, 1.171,
];
const names = [
  'Fons',
  'Lore',
  'Borre',
  'Marie',
  'Vic',
  'Martha',
  'Wittem',
  'Lou',
  'Jules',
  'Lieve',
  'Nel',
  'Max',
  'Iris',
  'Paul',
  'Emile',
  'Kato',
  'Noor',
  'Cies',
  'Mil',
  'Gust',
  'Lies',
];
const visitors = [
  { u: 272, d: north(272) + 4 },
  { u: 256, d: south(256) - 3.4 },
];
export const gangway = 4.33;
export const berths: Berth[] = [...moorings, ...visitors].map(({ u, d }, i) => {
  const northBank = d < 10;
  const heading = quarters[i] > 0 ? Math.PI : 0;
  const at = u + quarters[i] * gangway;
  const side = northBank ? north(at) - 1.4 : south(at) + 1.4;
  const approachU = Math.max(15.8, u);
  const approachD = (north(u) + south(u)) / 2;
  return {
    berth: { u, d, heading },
    approach: { u: approachU, d: approachD, heading, ...quay(approachU, approachD) },
    step: { ...quay(at, side), height: waterline + heights[i], yaw: -canalAngle - (northBank ? Math.PI : 0) },
  };
});

export class Marina {
  practice?: Practice;
  readonly fleet: Vessel[] = moorings.map((_, i) => ({
    ...berths[i],
    name: names[i],
    style: styles[[0, 2, 1, 0, 1, 2, 1][i % 7]],
    marina: this,
  }));
  readonly groups = styles.map((style) => this.fleet.filter((ship) => ship.style === style));
  readonly empty = new Set(berths.slice(moorings.length));

  board(p: Point) {
    if (p.x < 78 || p.x > 370 || p.z < -881 || p.z > -800) return;
    return this.fleet.find(({ step }) => Math.hypot(step.x - p.x, step.z - p.z) < 2.13);
  }

  move(ship: Vessel, destination: Berth) {
    if (destination.berth === ship.berth || !this.empty.delete(destination)) return;
    this.empty.add(berths.find((b) => b.berth === ship.berth)!);
    Object.assign(ship, destination);
  }
}
