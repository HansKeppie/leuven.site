import { expect, it } from 'vitest';
import { cafeChairs, marketSpot as at, vismarktLocal } from '../../../shared/vismarkt.ts';
import { OptimistVisit, visitAt } from '../../../web/src/game/optimistVisit.ts';
import { playableGrid } from './playableGrid.ts';

const seats = cafeChairs().filter((s) => s.optimistGuest !== undefined);
const player = at(-37.1, 10.43);

it('keeps the player chair clear across morning, summer sun, winter dusk and summer evening', () => {
  const pattern = (hour: number, lamps: number) => seats.map((s) => visitAt(s.optimistGuest!, hour, lamps));
  const chairs = cafeChairs();
  expect(chairs[3]).toMatchObject({ reserved: true, occupied: false, optimistGuest: undefined });
  expect(chairs.filter((s) => s.occupied && s.optimistGuest === undefined)).toHaveLength(5);
  expect(chairs.filter((s) => s.reserved)).toHaveLength(3);
  expect(chairs.every((s) => s.reserved !== s.occupied)).toBe(true);
  expect(seats.every((s) => s.occupied)).toBe(true);
  expect(pattern(10, 0)).toEqual(['walking', 'seated', 'waiting', 'walking']);
  expect(pattern(14.25, 0)).toEqual(['walking', 'waiting', 'waiting', 'walking']);
  expect(pattern(16.5, 0.83)).toEqual(['seated', 'seated', 'seated', 'waiting']);
  expect(pattern(21.5, 0.83)).toEqual(pattern(16.5, 0.83));
});

it('stays on the pavement, clear of the tables and the bakery handoff, even on a mid-stride reversal', () => {
  const nav = playableGrid();
  for (const seat of seats) {
    const visit = new OptimistVisit(seat, seat.optimistGuest!, 14, 0);
    let last = visit.update(0, player, 14, 0);
    for (let frame = 0; frame < 2400; frame++) {
      const hour = frame < 900 || (frame >= 1000 && frame < 1090) || frame >= 1850 ? 14 : 19;
      const p = visit.update(1 / 30, player, hour, 0);
      const { u, d } = vismarktLocal(p);
      if (d >= 4.5 && !nav.positionOpen(p)) throw new Error('Blocked at ' + [u, d]);
      if (Math.hypot(u + 37.1, d - 4.264) < 1.4 || d > 5.36) throw new Error('Entered bakery delivery space');
      for (let i = 0; i < 6; i++)
        if (Math.hypot(u + 41.72 - i * 1.817, d - 3.269) < 0.63) throw new Error('Struck a table');
      if (Math.abs(p.yaw - last.yaw) > 0.144 || Math.hypot(p.x - last.x, p.z - last.z) > 0.044)
        throw new Error('Discontinuous visit');
      if (frame === 1849) expect(visit.seated).toBe(seat.optimistGuest !== 3);
      last = p;
    }
    expect(visit.seated).toBe(false);
  }
});

it('waits for the player to leave the approach to a chair', () => {
  const visit = new OptimistVisit(seats[1], 1, 14, 0);
  for (let i = 0; i < 65; i++) visit.update(0.1, seats[1], 19, 0);
  expect(visit.seated).toBe(false);
  for (let i = 0; i < 15; i++) visit.update(0.1, player, 19, 0);
  expect(visit.seated).toBe(true);
});
