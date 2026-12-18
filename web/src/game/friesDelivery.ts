import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { chipShop } from '../../../shared/pepas.ts';
import { deWerf } from '../../../shared/werf.ts';
import { cafeCover, visibleRain } from '../engine/rainCover.ts';
import type { Marker } from './guide.ts';

// The pavement under the end of the canopy leaves the steps and door clear.
export const noor = { ...deWerf.point(2, 1.42), name: 'Fries for Noor', radius: 0 };

export function underRoof(p: Point) {
  if (chipShop.visit(p)?.inside) return true;
  const { u, d } = deWerf.local(p);
  return u > cafeCover.left && u < cafeCover.right && d > cafeCover.back && d < cafeCover.front;
}

export class FriesDelivery {
  pin?: Marker;
  heat = 1;
  timed = true;
  wet = false;

  collect(timed: boolean) {
    this.pin = noor;
    this.timed = timed;
    this.heat = 1;
    this.wet = false;
  }

  advance(
    nav: Pick<WalkGrid, 'positionOpen'>,
    person: Point,
    walking: boolean,
    marker: Marker | undefined,
    dt: number,
    shower: number,
  ) {
    if (!this.pin) return;
    if (!walking || marker !== this.pin) {
      this.pin = undefined;
      return 'cancelled';
    }
    this.wet = this.timed && shower > visibleRain && !underRoof(person);
    // Ninety seconds on a dry walk. Integrate the actual shower intensity
    // through weather transitions, pausing with the rest of the simulation.
    if (this.timed) this.heat = Math.max(0, this.heat - (dt * (1 + (this.wet ? 0.7 * shower : 0))) / 90);
    if (Math.hypot(person.x - noor.x, person.z - noor.z) > 2 || !clearPath(nav, person, noor)) return;
    this.pin = undefined;
    return !this.timed ? 'delivered' : this.heat > 0.5 ? 'hot' : this.heat > 0 ? 'warm' : 'cold';
  }
}
