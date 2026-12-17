import { expect, it } from 'vitest';
import { restaurantLight, restaurantWindow } from '../../../web/src/game/restaurantWindow.ts';
import { marketWindows } from '../../../web/src/game/marketWindows.ts';
import { frontPoint, filosofia } from '../../../shared/fittedFronts.ts';
import { playableGrid } from './playableGrid.ts';

it('lights the settings at dusk, dims over the last hour and switches off overnight', () => {
  expect(restaurantLight(14, 0)).toBe(0);
  expect(restaurantLight(16.2, 0.83)).toBeCloseTo(0.83);
  expect(restaurantLight(21, 1)).toBe(1);
  expect(restaurantLight(23, 1)).toBeCloseTo(0.5);
  expect(restaurantLight(23.5, 1)).toBe(0);
  expect(restaurantLight(0, 1)).toBe(0);
  expect(restaurantLight(6, 1)).toBe(0);
});

it('keeps the dining room local to the restaurant glass and both approaches open', () => {
  const ordinary = marketWindows(), restaurant = marketWindows();
  restaurantWindow(restaurant);
  expect(restaurant.customProgramCacheKey()).toBe('filosofia-tables');
  expect(ordinary.customProgramCacheKey()).toBe('market-windows');
  const grid = playableGrid();
  for (const u of [-3.3, -1.78, filosofia.door, 1.46, 3.08]) {
    expect(grid.positionOpen(frontPoint(filosofia, u, 2.2))).toBe(true);
  }
  restaurant.dispose();
  ordinary.dispose();
});
