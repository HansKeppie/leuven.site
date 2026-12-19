import { bikeShelters, campusPoint } from '../../../shared/gasthuisberg.ts';
import type { Point, WalkGrid } from '../../../shared/game.ts';
import { canRemount, cycleMotion, parkBike, type Cycle } from './cycling.ts';

export const rackRoof = { half: 3.98, depth: 1.48, bottom: 2.51, thickness: 0.14 };
export const rackSpacing = 0.595;
export const residentBikes = [-4, -3, 0, 2, 4];
const key = 'leuven.bikeRack.v1';
type Floor = (x: number, z: number) => number;

// The slab at West crosses a diagonal break in the hillside.
export function slabRise(west: boolean, u: number, d: number) {
  return west ? Math.max(0.018 * u + 0.107 * d, -0.05 * u + 0.164 * d - 0.093) : -0.006 * u - 0.017 * d;
}

function spaces(floor: Floor) {
  return bikeShelters.flatMap((site, i) => {
    const west = i === 1;
    const c = Math.cos(site.yaw),
      s = Math.sin(site.yaw);
    const surface = (x: number, z: number) => {
      const dx = x - site.x,
        dz = z - site.z;
      return floor(site.x, site.z) + 0.044 + slabRise(west, dx * c - dz * s, dx * s + dz * c);
    };
    const slots = [];
    for (let n = -5; n <= 5; n++) {
      if (residentBikes.includes(n)) continue;
      // Leave both tyres on the path when pulling the bike out again.
      const entry = campusPoint(site, n * rackSpacing, 2.18);
      const side = west ? 'West' : 'Oost';
      slots.push({
        key: i + '/' + n,
        side,
        entry,
        surface,
        frame: campusPoint(site, n * rackSpacing, 0),
        marker: { ...entry, name: 'Your bike · ' + side, radius: 1.35 },
        yaw: site.yaw,
      });
    }
    return slots;
  });
}
type Rack = ReturnType<typeof spaces>[number];
export type ParkedBike = ReturnType<typeof parkBike> & { rack?: Rack };

function dock(rack: Rack, cycle = cycleMotion(rack.yaw)): ParkedBike {
  const parked = parkBike(rack.entry, cycle);
  parked.bike.yaw = rack.yaw + Math.PI;
  return { ...parked, rack };
}

export function bikeRacks(floor: Floor) {
  const slots = spaces(floor);
  return {
    restore() {
      try {
        const id = localStorage.getItem(key);
        const rack = slots.find((r) => r.key === id);
        if (rack) return dock(rack);
      } catch {
        /* Storage can be disabled. */
      }
    },
    remember(rack?: Rack) {
      try {
        if (rack) localStorage.setItem(key, rack.key);
        else localStorage.removeItem(key);
      } catch {
        /* The bike stays available for this visit. */
      }
    },
    nearest(nav: Pick<WalkGrid, 'positionOpen'>, p: Point, stop: Point, bike: Cycle) {
      if (bike.taken || bike.engine || bike.round || bike.circuit) return;
      let best: ParkedBike | undefined,
        distance = 1.38;
      for (const slot of slots) {
        const d = Math.hypot(p.x - slot.entry.x, p.z - slot.entry.z);
        if (d >= distance) continue;
        const parked = dock(slot, bike);
        if (!canRemount(nav, floor, stop, parked)) continue;
        distance = d;
        best = parked;
      }
      return best;
    },
  };
}
