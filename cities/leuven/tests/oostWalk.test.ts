import { expect, it } from 'vitest';
import * as T from 'three';
import { campusPoint, clinicCrossing } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { estate, hinge, passenger } from '../../../web/src/game/estate.ts';
import {
  visitorEstate,
  oostStart,
  oostStops,
  nearHandle,
  blocksVisitor,
  compass,
} from '../../../web/src/game/oostWalk.ts';
import { walkingDirections } from '../../../web/src/game/walkingRoute.ts';
import { transferDrive } from '../../../web/src/game/spoedTrip.ts';
import { playableGrid } from './playableGrid.ts';

it.each([false, true])('can walk the whole return with the bike shelter detour %s', (scenic) => {
  const grid = playableGrid(),
    route = walkingDirections();
  const start = { x: oostStart.x, z: oostStart.z };
  let metres = 0;
  const stops = oostStops(scenic);
  expect(stops.some((p) => Math.hypot(p.x - clinicCrossing[0].x, p.z - clinicCrossing[0].z) < 0.1)).toBe(scenic);
  for (const target of stops) {
    let leg;
    for (let n = 0; n < 100 && !leg; n++) leg = route(grid, start, target);
    expect(leg, target.name).toBeDefined();
    metres += leg!.metres;
    for (const p of leg!.path.slice(1)) {
      const dx = p.x - start.x,
        dz = p.z - start.z,
        n = Math.ceil(Math.hypot(dx, dz) / 0.16);
      for (let i = 0; i < n; i++) {
        grid.move(start, dx / n, dz / n);
        if (blocksVisitor(start, false)) throw Error('Approach ran into the estate');
        if (metres < 55) {
          for (let j = 0; j <= 54; j++) {
            const van = transferDrive((j * 13.45) / 54);
            const mid = emergencyRoom.at(van.u, van.d);
            if (Math.hypot(start.x - mid.x, start.z - mid.z) < 3.8) throw Error('Crossed the reversing ambulance');
          }
        }
      }
      expect(Math.hypot(p.x - start.x, p.z - start.z)).toBeLessThan(0.02);
    }
  }
  expect(metres).toBeGreaterThan(scenic ? 560 : 465);
  expect(metres).toBeLessThan(scenic ? 610 : 520);
  expect(nearHandle(start)).toBe(true);
  expect(blocksVisitor(start, true)).toBe(false);
});
it('keeps walkers out of the body and opening, with room behind the handle', () => {
  const grid = playableGrid();
  for (const [u, d] of [
    [0, 0],
    [1.9, -0.9],
    [-1.9, 0.9],
    [0.16, 1.56],
  ]) {
    const p = campusPoint(visitorEstate, u, d);
    expect(grid.positionOpen(p)).toBe(true);
    expect(blocksVisitor(p, true)).toBe(true);
    expect(nearHandle(p)).toBe(false);
  }
  expect(nearHandle(campusPoint(visitorEstate, -1, -1.7))).toBe(false);
  expect(
    [0, 1, 2, 3].map((i) =>
      compass(
        { x: 0, z: 0 },
        [
          { x: 0, z: -1 },
          { x: 2, z: 0 },
          { x: 0, z: 2 },
          { x: -2, z: 0 },
        ][i],
      ),
    ),
  ).toEqual(['North', 'East', 'South', 'West']);
});
it('opens the passenger window and right panel around one hinge without changing the player car', () => {
  const visitor = estate(() => 0, passenger),
    player = estate(() => 0);
  try {
    const door = visitor.door;
    expect(door.name).toBe('Passenger door');
    expect(door.position.toArray()).toEqual([hinge.x, 0, -hinge.z]);
    expect(player.door.position.toArray()).toEqual(hinge.toArray());
    expect(door.getObjectByName('Passenger window')?.parent).toBe(door);
    expect(door.children.length).toBe(2);
    visitor.controls(1, 0);
    expect(door.localToWorld(new T.Vector3(-1, 0, 0)).z).toBeGreaterThan(1.65);
    expect(player.door.rotation.y).toBe(0);
  } finally {
    visitor.dispose();
    player.dispose();
  }
});
