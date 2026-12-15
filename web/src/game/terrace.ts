import type { DiningTable } from '../../../shared/muntstraat.ts';
import type * as T from 'three';
import type { Point, RoamDrop } from '../../../shared/game.ts';
import { U } from '../engine/env.ts';
import { OptimistVisit } from './optimistVisit.ts';
import { pedestrian } from './pedestrian.ts';

export type CafeSeat = RoamDrop & {
  occupied: boolean;
  bench?: boolean;
  reserved?: boolean;
  optimistGuest?: number;
  table?: DiningTable;
  side?: number;
};

export function terrace(scene: T.Scene, seats: CafeSeat[], floor: (x: number, z: number) => number) {
  const guests = new Map<CafeSeat, ReturnType<typeof pedestrian>>();
  const visits = new Map<CafeSeat, OptimistVisit>();
  // Reserve a view along the length of Oude Markt. Local +Z points towards
  // the table, whereas the player's eye looks down -Z.
  const favourite = seats.find((s) => Math.hypot(s.x + 83.718, s.z - 180.558) < 1 && Math.cos(s.yaw) < -0.5);
  for (const [i, s] of seats.entries()) {
    if (s.occupied || s.reserved || s === favourite || Math.hypot(s.x + 83.718, s.z - 180.558) < 1) continue;
    s.occupied = (Math.floor(i / 2) * 7) % 11 < 6 || i % 5 === 2;
  }
  function nearby(p: Point) {
    let best: CafeSeat | undefined,
      radius = 2.1;
    for (const s of seats) {
      if (s.occupied) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < radius) {
        best = s;
        radius = d;
      }
    }
    return best;
  }
  let lastX = Infinity,
    lastZ = Infinity;
  function refresh(p: Point) {
    lastX = p.x;
    lastZ = p.z;
    // Keep occupied tables together and favour nearby guests. Hysteresis
    // prevents churn when crossing between two terraces.
    const candidates = seats
      .map((s, i) => ({ s, i, range: Math.hypot(s.x - p.x, s.z - p.z) - (guests.has(s) ? 6 : 0) }))
      .filter(({ s, range }) => s.occupied && range < 50)
      .sort((a, b) => a.range - b.range)
      .slice(0, 22);
    const keep = new Set(candidates.map(({ s }) => s));
    for (const [seat, guest] of guests)
      if (!keep.has(seat)) {
        guest.dispose();
        guests.delete(seat);
        visits.delete(seat);
      }
    for (const { s, i } of candidates) {
      if (guests.has(s)) continue;
      const guest = pedestrian(i + 71, 'diner');
      guest.root.name = 'Terrace guest';
      guest.root.rotation.y = s.yaw;
      const index = s.optimistGuest;
      if (index !== undefined) {
        visits.set(s, new OptimistVisit(s, index, U.uHour.value, U.uLamps.value));
        guest.root.name = 'De Optimist · ' + (index + 1);
      }
      guests.set(s, guest);
      scene.add(guest.root);
    }
  }
  function update(p: Point, dt: number, casters: T.Object3D[]) {
    if (Math.hypot(lastX - p.x, lastZ - p.z) > 3) refresh(p);
    for (const [s, guest] of guests) {
      const visit = visits.get(s);
      const q = visit?.update(dt, p, U.uHour.value, U.uLamps.value);
      const { x, z, yaw } = q ?? s;
      guest.root.position.set(x, floor(x, z), z);
      guest.root.rotation.y = yaw;
      guest.update(dt, q?.speed ?? 0, false, !visit || visit.seated ? 'seated' : undefined);
      if (Math.hypot(x - p.x, z - p.z) < 24) casters.push(guest.root);
    }
  }
  return {
    *diners() {
      for (const [seat, guest] of guests)
        if (!seat.bench && visits.get(seat)?.seated !== false && guest.root.visible && guest.root.children.length)
          yield guest.root.position;
    },
    favourite,
    nearby,
    update,
    dispose() {
      for (const guest of guests.values()) guest.dispose();
      guests.clear();
      visits.clear();
    },
  };
}
