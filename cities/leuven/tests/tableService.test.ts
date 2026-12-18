import { expect, it } from 'vitest';
import { taproom, domusPlan } from '../../../shared/domus.ts';
import { settings, TableService, tableAt } from '../../../web/src/game/tableService.ts';
import { playableGrid } from './playableGrid.ts';

const place = (x: number, d: number) => taproom.local(taproom.at(x, d));
const counter = place(0, -9.6);
it('reaches all three empty places from the bar, reserving only one plate at a time', () => {
  const nav = playableGrid(),
    p = { ...taproom.approach };
  function go(x: number, d: number) {
    const goal = taproom.at(x, d);
    taproom.walk(nav, p, goal.x - p.x, goal.z - p.z);
    expect(Math.hypot(p.x - goal.x, p.z - goal.z)).toBeLessThan(0.001);
  }
  const game = new TableService();
  expect(game.action(place(0, -3))).toBe('');
  go(domusPlan.door, -2);
  for (const [i, target] of settings.entries()) {
    go(0, -9.6);
    expect(game.action(taproom.local(p))).toBe(i === 0 ? 'Set the tables' : 'Next plate');
    expect(game.collect(taproom.local(p))).toBe(true);
    expect(game.collect(counter)).toBe(false);
    expect(game.setting).toBe(target);
    expect(game.action(counter)).toBe('Table card');
    go(0, target.d);
    go(Math.sign(target.x) * 0.56, target.d);
    const spot = taproom.local(p);
    expect(tableAt(spot)).toBe(target.table);
    expect(game.action(spot)).toBe('Lay the plate');
    expect(game.place(spot, -target.side)).toBe('seat');
    expect(game.setting).toBe(target);
    expect(game.place(spot, target.side)).toBe(i === settings.length - 1 ? 'done' : 'placed');
    expect(game.setting).toBeUndefined();
    expect(game.served).toBe(i + 1);
    go(0, target.d);
  }
  expect(game.collect(counter)).toBe(false);
});
it('keeps the card at a similar table and restores the room on cancellation or exit', () => {
  const game = new TableService();
  expect(game.collect(place(-0.42, -4.65))).toBe(false);
  game.collect(counter);
  expect(game.place(place(0.48, -4.65), -1)).toBe('table');
  expect(game.place(place(-0.48, -2.16), -1)).toBe('table');
  expect(game.setting).toBe(settings[0]);
  game.reset();
  expect(game.setting).toBeUndefined();
  expect(game.served).toBe(0);
  expect(game.action(counter)).toBe('Set the tables');
});
