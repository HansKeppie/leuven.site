import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { localPos, nearVenue, venues } from '../../../web/src/game/venues.ts';

// Opposite pavements and the square, off the axis of each opening.
const starts = {
  Boekarest: [424.78, 108.42],
  'Gobelijn Strips': [426.16, 109.58],
  Bittersweet: [750.79, -93.86],
  Bellerose: [490.05, -13.13],
  'Panos City': [351.04, -68.24],
  Panos: [-30.43, 48.84],
  'Noir Coffeebar': [-5.63, 341.53],
};

await streetWalk('shop-markers', async ({ page, arrive, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const label = page.locator('.roam-marker');
  async function mark(v) {
    await page.locator('.explore').click();
    await page.getByLabel('How to explore').selectOption('mark');
    const shops = page.locator('.roam-shops');
    if (!(await shops.evaluate((el) => el.open))) await shops.locator('summary').click();
    await shops.getByRole('button', { name: v.name, exact: true }).click();
    await label.filter({ hasText: v.name }).filter({ hasText: 'on foot' }).waitFor();
  }
  for (const [i, v] of venues.entries()) {
    const [x, z] = starts[v.name];
    await arrive({ x, z }, v, undefined, true);
    await page.keyboard.press('h');
    await mark(v);
    const start = await position();
    assert.ok(Math.hypot(start.x - x, start.z - z) < 0.1);
    const { points, pin } = await page.evaluate(() => ({
      points: document.querySelector('.minimap-route').getAttribute('points'),
      pin: document.querySelector('.street-minimap circle[fill="#ffcf73"]').getAttribute('transform'),
    }));
    const absolute = (dx, dz) => ({ x: start.x + dx, z: start.z + dz });
    const bends = points.split(' ').slice(1).map((s) => absolute(...s.split(',').map(Number)));
    const target = absolute(...pin.slice(10, -1).split(' ').map(Number));
    for (const point of [target, bends.at(-1)]) {
      const { u, d } = localPos(v, point);
      assert.ok(Math.abs(u - v.door) < 0.01 && Math.abs(d) < 0.01, v.name + ' door');
    }
    await shot('across-' + i);
    for (const bend of bends.slice(0, -1)) await walk(bend);
    await page.getByText('Enter ' + v.name + ' (E)', { exact: true }).waitFor();
    await page.waitForTimeout(750);
    assert.ok(await label.isVisible(), 'Pin cleared too soon at ' + v.name);
    await shot('door-' + i);
    await walk(target);
    await label.waitFor({ state: 'hidden' });
    const inside = nearVenue(await position());
    assert.ok(inside?.inside && inside.v === v);
    await shot('inside-' + i);
    console.log(v.name, 'entered at', inside.u.toFixed(2), 'door offset', v.door, 'pin cleared');
    if (i === 0) {
      await page.keyboard.press('e');
      await page.getByText('Enter ' + v.name + ' (E)', { exact: true }).waitFor();
      await mark(v);
      await page.keyboard.press('e');
      await label.waitFor({ state: 'hidden' });
      assert.ok(nearVenue(await position())?.inside);
    }
  }
});
