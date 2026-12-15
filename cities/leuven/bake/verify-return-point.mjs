import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { doorstep, venues } from '../../../web/src/game/venues.ts';
import { canResume } from '../../../web/src/game/returnPoint.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const grid = playableGrid();
await streetWalk('return-point', async ({ page, arrive, position, shot }) => {
  page.setDefaultTimeout(75000);
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const guide = page.locator('.roam-guide');
  const free = page.locator('.street-head span:text("Free roam")');
  const closeTo = (p) =>
    page.waitForFunction(
      ({ x, z }) => {
        const t = window.lb.U.uTorch.value;
        return Math.hypot(x - t.x, z - t.z) < 0.02;
      },
      p,
      { timeout: 20000 },
    );
  const stored = () => page.evaluate(() => localStorage.getItem('leuven.return.v1'));
  const open = async (name) => {
    await button('Explore').click();
    await guide.getByRole('button', { name, exact: true }).click();
  };
  async function check(name) {
    await free.waitFor();
    await page.waitForFunction(() => {
      const t = window.lb.U.uTorch.value;
      return window.lb.e.city.groundLoaded(t.x, t.z);
    });
    await page.waitForTimeout(500);
    const p = await position();
    assert.ok(canResume(grid, p), JSON.stringify(p));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await free.waitFor();
    const saved = JSON.parse(await stored());
    assert.ok(Math.hypot(saved.x - p.x, saved.z - p.z) < 0.02, JSON.stringify({ p, saved }));
    await button('Explore').click();
    await shot(name + '-choice');
    await guide.getByRole('button', { name: 'Resume here', exact: true }).click();
    await closeTo(p);
    await shot(name + '-resumed');
    console.log(name, 'resumed', p);
  }
  const shop = venues[0];
  await arrive(doorstep(shop), shop, undefined, true);
  await page.keyboard.press('h');
  const enter = page.getByText('Enter ' + shop.name + ' (E)', { exact: true });
  await enter.waitFor();
  await page.keyboard.press('e');
  await closeTo(doorstep(shop, -1.11));
  await page.keyboard.press('e');
  await enter.waitFor();
  await check('shop');
  await open('Ride bus 1 from Leuven station');
  await page.locator('.street-head span:text("Next stop")').waitFor();
  await page.keyboard.press('z');
  await page.locator('.street-head').filter({ hasText: 'Bus 1 · At ' }).waitFor();
  await page.keyboard.press('e');
  await check('bus');
  await open('Paraglide');
  await page.locator('.street-head').filter({ hasText: 'Paraglide' }).waitFor();
  await page.keyboard.down('Shift');
  try {
    await free.waitFor({ timeout: 135000 });
  } finally {
    await page.keyboard.up('Shift');
  }
  await check('landing');
  const landing = await position();
  await button('Map').click();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await button('Resume here').waitFor();
  await page.locator('.boot').waitFor({ state: 'detached' });
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await shot('map');
  await button('Resume here').click();
  await free.waitFor();
  await closeTo(landing);
  await open('Clear saved position');
  await shot('cleared');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await free.waitFor();
  await button('Explore').click();
  await button('Remember position').waitFor();
  assert.equal(await button('Resume here').count(), 0);
  assert.equal(await stored(), 'off');
  console.log('resumed from aerial map and cleared across reload');
});
