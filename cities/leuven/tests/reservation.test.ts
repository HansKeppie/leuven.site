import { expect, it } from 'vitest';
import { peacockRoom, raffatPlan } from '../../../shared/raffat.ts';
import { besideTable, Reservation, reservations } from '../../../web/src/game/reservation.ts';

const local = (x: number, d: number) => peacockRoom.local(peacockRoom.at(x, d));
const door = local(0, -1.84);
const tables = [...raffatPlan.tables.map((z) => local(0.33, z)), local(-1.54, -5.18)];

it('distinguishes overlapping tables and ignores diners across the banister', () => {
  expect(tables.map(besideTable)).toEqual([0, 1, 2, 3]);
  for (const p of [
    door,
    local(-1.52, -7.42),
    local(-1.52, -9.82),
    local(-0.49, -5.0),
    local(0, -12.1),
    local(0, -6.27),
  ]) {
    expect(besideTable(p)).toBe(-1);
  }
  for (const { u, d } of tables) expect(peacockRoom.access(u, d)).toBe(true);
});

it('gives a fresh reservation on replay and keeps the right card after a miss', () => {
  const guest = new Reservation();
  expect(guest.action(door)).toBe('Find your table');
  expect(guest.action(tables[0])).toBe('');
  for (const card of reservations) {
    guest.book();
    expect(guest.current).toBe(card);
    expect(guest.action(door)).toBe('Reservation photo');
    expect(guest.check(door)).toBe('photo');
    const wrong = tables[(card.table + 1) % 4];
    expect(guest.action(wrong)).toBe('Check this table');
    expect(guest.check(wrong)).toBe('miss');
    expect(guest.hint).toBe(false);
    guest.hint = true;
    expect(guest.current).toBe(card);
    expect(guest.check(tables[card.table])).toBe('found');
  }
  guest.clear();
  expect(guest.hint).toBe(false);
  expect(guest.current).toBeUndefined();
  guest.book();
  expect(guest.current).toBe(reservations[0]);
});

it('photographs all four tables from their own floor and chair', () => {
  expect(new Set(reservations.map((r) => r.table)).size).toBe(4);
  for (const { table, lens, height } of reservations) {
    const { u, d } = peacockRoom.local(lens);
    const upper = table === 3;
    expect(height).toBeCloseTo((upper ? raffatPlan.gallery : raffatPlan.floor + 3 * raffatPlan.step) + 1.18);
    expect(Math.abs(d - tables[table].d)).toBeCloseTo(0.567, 2);
    expect(u + d * raffatPlan.skew).toBeCloseTo((upper ? 0.59 : 1.562) - 0.27);
    expect(lens.far).toBeLessThan(raffatPlan.depth);
  }
});
