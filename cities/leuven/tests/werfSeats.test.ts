import { werf } from '../../../shared/fittedFronts.ts';
import { it, expect } from 'vitest';
import type { Roster, Pose } from '../../../shared/presence.ts';
import { deWerf } from '../../../shared/werf.ts';
import { aislePoint, cafeArrival, seatTaken, windowSeat, windowSeats } from '../../../shared/werfSeats.ts';

const aisle = deWerf.point(-0.61, -1.67, Math.PI / 2);
const chair = windowSeat(aisle)!;
const pose = (position: { x: number; z: number }, mode: Pose['mode'] = 'walk'): Pose => ({
  ...position,
  mode,
  yaw: 0,
  speed: 0,
  y: 34.82,
  jacket: 0,
});

it('offers a window chair from its aisle, never across a table or directly inside the door', () => {
  expect(windowSeats).toHaveLength(8);
  expect(windowSeat(deWerf.entry)).toBeUndefined();
  expect(windowSeat({ ...aisle, yaw: aisle.yaw + Math.PI })).toBeUndefined();
  const byDoor = deWerf.point(-0.57, -2.48);
  byDoor.yaw = Math.atan2(byDoor.x - werf.x, byDoor.z - werf.z);
  expect(windowSeat(byDoor)).toBeUndefined();
  expect(chair).toBe(windowSeats[5]);
  for (const seat of windowSeats) {
    const { u, d } = deWerf.local(seat);
    expect(deWerf.access(u, d)).toBe(false);
    const start = u > 0 ? deWerf.point(u + seat.side * 0.74, d) : deWerf.point(u, -2.59);
    start.yaw = Math.atan2(start.x - seat.x, start.z - seat.z);
    const approach = deWerf.local(start);
    expect(deWerf.access(approach.u, approach.d)).toBe(true);
    expect(windowSeat(start)).toBe(seat);
    const target = deWerf.local({ x: seat.x - Math.sin(seat.look) * 2, z: seat.z - Math.cos(seat.look) * 2 });
    expect(target.d).toBeGreaterThan(0);
  }
});

it('keeps the standing point free from nearby players and never crosses furniture', () => {
  const roster: Roster = new Map();
  expect(aislePoint(aisle, roster)).toEqual(aisle);
  roster.set(1, pose(aisle));
  const next = aislePoint(aisle, roster)!;
  expect(Math.hypot(next.x - aisle.x, next.z - aisle.z)).toBeGreaterThan(0.54);
  const { u, d } = deWerf.local(next);
  expect(deWerf.access(u, d)).toBe(true);
  for (let i = 2; i <= 18; i++) {
    const point = aislePoint(aisle, roster);
    if (!point) break;
    roster.set(i, pose(point));
  }
  expect(aislePoint(aisle, roster)).toBeUndefined();
  roster.delete(1);
  expect(aislePoint(aisle, roster)).toEqual(aisle);
});

it('resolves simultaneous claims by player number and releases the chair after standing', () => {
  const others: Roster = new Map([[3, pose(chair, 'seated')]]);
  expect(seatTaken(chair, others)).toBe(true);
  expect(seatTaken(chair, others, 2)).toBe(false);
  expect(seatTaken(chair, others, 4)).toBe(true);
  expect(seatTaken(windowSeats[4], others)).toBe(false);
  others.set(3, pose(aisle));
  expect(seatTaken(chair, others)).toBe(false);
});

it('reopens links to all eight chairs in the aisle without crossing walls or reserving a seat', () => {
  expect(cafeArrival(aisle)).toBe(aisle);
  expect(cafeArrival(deWerf.approach)).toBeUndefined();
  expect(cafeArrival(deWerf.point(-1.96, -1.34))).toBeUndefined();
  for (const seat of windowSeats) {
    const near = cafeArrival({ ...seat, x: seat.x + 0.003 })!;
    expect(windowSeat(near)).toBe(seat);
    const { u, d } = deWerf.local(near);
    expect(deWerf.access(u, d)).toBe(true);
  }
});
