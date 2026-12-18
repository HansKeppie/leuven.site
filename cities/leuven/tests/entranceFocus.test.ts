import { emergencyRoom, spoed } from '../../../shared/spoed.ts';
import { jazzRoom, katerDoor } from '../../../shared/kater.ts';
import { travelCafe, viaDoor } from '../../../shared/via.ts';
import { stanRoom, stan } from '../../../shared/stan.ts';
import { glassRoom, zarzaDoor } from '../../../shared/zarza.ts';
import { musselRoom, valckDoor } from '../../../shared/valck.ts';
import { latticeRoom, trenteDoor } from '../../../shared/trente.ts';
import { salon, tasteDoor } from '../../../shared/taste.ts';
import { pizzaHall, otomatDoor } from '../../../shared/otomat.ts';
import { bagelBar, noshDoor } from '../../../shared/nosh.ts';
import { steelCafe, steelDoor } from '../../../shared/staal.ts';
import { trattoria, guzziDoor } from '../../../shared/guzzi.ts';
import { mokBar, mokDoor } from '../../../shared/mok.ts';
import { coffeeDoor, coffeeHouse } from '../../../shared/madmum.ts';
import { expect, it } from 'vitest';
import { comicShop, comicDoor } from '../../../shared/comics.ts';
import { chipShop, pepas } from '../../../shared/pepas.ts';
import { domusDoor, taproom } from '../../../shared/domus.ts';
import { baracca, pizzaDoor, pizzeria } from '../../../shared/baracca.ts';
import { bookshop, bookDoor } from '../../../shared/barboek.ts';
import { lunchDoor, lunchRoom } from '../../../shared/lukemieke.ts';
import { peacockRoom, raffat } from '../../../shared/raffat.ts';
import { deWerf } from '../../../shared/werf.ts';
import { werf } from '../../../shared/fittedFronts.ts';
import { entranceHall, marketWalls } from '../../../shared/groteMarkt.ts';
import { foyer, theatre } from '../../../shared/kunsten.ts';
import { entranceFocus } from '../../../web/src/game/entranceFocus.ts';

it('keeps the approach to each open door available until the visitor turns back towards the street', () => {
  const looking = entranceFocus();
  for (const [room, door] of [
    [chipShop, pepas],
    [comicShop, comicDoor],
    [coffeeHouse, coffeeDoor],
    [pizzaHall, otomatDoor],
    [stanRoom, stan],
    [travelCafe, viaDoor],
    [emergencyRoom, spoed],
    [jazzRoom, katerDoor],
    [glassRoom, zarzaDoor],
    [musselRoom, valckDoor],
    [salon, tasteDoor],
    [latticeRoom, trenteDoor],
    [bagelBar, noshDoor],
    [steelCafe, steelDoor],
    [trattoria, guzziDoor],
    [mokBar, mokDoor],
    [taproom, domusDoor],
    [pizzeria, pizzaDoor],
    [bookshop, bookDoor],
    [lunchRoom, lunchDoor],
    [peacockRoom, raffat],
    [deWerf, werf],
    [entranceHall, marketWalls.Onthaal],
    [foyer, theatre],
  ] as const) {
    const p = room.approach;
    expect(looking(p, door)).toBe(true);
    expect(looking({ ...p, yaw: p.yaw + Math.PI * 2 }, door)).toBe(true);
    for (const side of [-1, 1]) {
      expect(looking({ ...p, yaw: p.yaw + side * 1.52 }, door)).toBe(false);
      expect(looking({ ...p, yaw: p.yaw + side * Math.PI }, door)).toBe(false);
    }
    expect(looking(p)).toBe(false);
  }
});
it('aims at the actual door even beside a wide shop window', () => {
  const looking = entranceFocus();
  const p = pizzeria.point(1.13, 0.61);
  p.yaw = Math.atan2(p.x - pizzaDoor.x, p.z - pizzaDoor.z);
  expect(looking(p, pizzaDoor)).toBe(true);
  expect(looking(p, baracca)).toBe(false);
});
it('filters small changes of aim without carrying a selection to a different doorway', () => {
  const looking = entranceFocus();
  const p = chipShop.approach;
  const edge = { ...p, yaw: p.yaw + 0.88 };
  expect(looking(edge, pepas)).toBe(false);
  expect(looking(p, pepas)).toBe(true);
  for (const offset of [0.84, 0.86, 0.92, 0.89, 0.86]) expect(looking({ ...p, yaw: p.yaw + offset }, pepas)).toBe(true);
  expect(looking(edge, { ...pepas })).toBe(false);
  expect(looking(p, pepas)).toBe(true);
  expect(looking(p)).toBe(false);
  expect(looking(edge, pepas)).toBe(false);
});
