import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { waferPickup, WaferDelivery } from '../../../web/src/game/waferDelivery.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const grid = playableGrid();
const journey = new WaferDelivery();
journey.collect();
const cone = journey.pin;
await streetWalk('Wafer delivery', async ({ page, arrive, walk, aim, shot, position, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const button = name => page.getByRole('button', { name, exact: true });
  const marker = page.locator('.roam-marker');
  async function pickUp() {
    await button('Explore').click();
    await page.getByRole('searchbox').fill('wafer');
    await button('Deliver wafers to Ice Monki').click();
    await button('Pick up wafers').click();
    await marker.filter({ hasText: /Wafers for Ice Monki.*m on foot/ }).waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await syncAim();
  }
  // Take ordinary on-foot inputs, routing again after a short detour.
  async function follow(goal, returning) {
    const route = walkingRoute(grid, await position(), goal);
    let next = route.next();
    while (!next.done) next = route.next();
    assert.ok(next.value);
    let approach = goal;
    await page.keyboard.down('Shift');
    try {
      for (const point of next.value.slice(1)) {
        // The last waypoint can already be in reach. Aim along the
        // surveyed path instead of cutting through the grass strip.
        if (Math.hypot(point.x - goal.x, point.z - goal.z) < (returning ? 4 : 2)) {
          approach = point;
          break;
        }
        await walk(point);
      }
    } finally {
      await page.keyboard.up('Shift');
    }
    await aim(approach);
    await page.keyboard.down('w');
    try {
      if (returning) await button('Deliver again').waitFor({ timeout: 15000 });
      else await marker.filter({ hasText: 'Wafers delivered' }).waitFor({ timeout: 15000 });
    } finally {
      await page.keyboard.up('w');
    }
  }
  try {
    await arrive(waferPickup, cone);
    await page.keyboard.press('h');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await pickUp();
    await shot('pickup');
    await button('End delivery').click();
    await marker.waitFor({ state: 'hidden' });
    await pickUp();
    await button('Explore').click();
    await page.getByRole('searchbox').fill('bus');
    await button('Ride bus 1 from Leuven station').click();
    await button('End delivery').waitFor({ state: 'hidden' });
    await shot('bus');
    await pickUp();
    await walk({ x: 1010, z: -146 });
    await shot('detour');
    await follow(cone, false);
    await shot('handoff');
    await follow(waferPickup, true);
    await shot('complete');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 375, height: 760 });
    if (process.argv.includes('--receipt')) {
      const receipt = page.locator('.wafer-receipt');
      const [outward, inward, total] = (await receipt.locator('dd').allTextContents()).map(s => parseInt(s, 10));
      assert.ok(outward > 700 && outward < 760);
      assert.ok(inward > 650 && inward < 740);
      assert.equal(outward + inward, total);
      const bounds = await receipt.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 375 && bounds.y + bounds.height < 760);
      console.log('Metres walked', { outward, inward, total });
      await shot('phone-receipt');
    }
    await button('Deliver again').click();
    await button('End delivery').waitFor();
    async function tap(name) {
      const item = button(name);
      await item.scrollIntoViewIfNeeded();
      const { x, y, width, height } = await item.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await tap('End delivery');
    await tap('Explore');
    await page.getByRole('searchbox').fill('wafer');
    await tap('Deliver wafers to Ice Monki');
    assert.equal(await page.locator('.wafer-receipt:visible').count(), 0);
    await tap('Pick up wafers');
    await marker.filter({ hasText: /Wafers for Ice Monki.*m on foot/ }).waitFor();
    assert.equal(await page.locator('.street-tips:visible').count(), 0);
    await shot('phone');
    await tap('End delivery');
    await marker.waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]),
      ['["Boekarest"]', '["acco"]']);
    console.log('Station, bus, detour, handoff, return, restart and touch cancel passed');
  } catch (error) {
    await shot('error');
    throw error;
  }
});
