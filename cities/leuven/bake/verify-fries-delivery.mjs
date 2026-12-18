import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { playableGrid } from '../tests/playableGrid.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { noor } from '../../../web/src/game/friesDelivery.ts';
import { chipShop } from '../../../shared/pepas.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const grid = playableGrid();

await streetWalk('Fries delivery', async ({ page, arrive, walk, aim, shot, position, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  const button = (name) => page.getByRole('button', { name, exact: true });
  const badge = page.locator('.fries-heat');
  const marker = page.locator('.roam-marker');
  const menu = page.locator('#fries-title');
  const weather = page.getByLabel('Weather', { exact: true });
  const take = button('Deliver fries (G)');
  const steam = () => page.locator('.fries-steam').evaluate((e) => +e.style.opacity);
  const cdp = await page.context().newCDPSession(page);
  async function tap(name) {
    const item = button(name);
    await item.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await item.boundingBox();
    assert.ok(x >= 0 && x + width <= 375 && y >= 0 && y + height <= 760, name);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async function collect() {
    await take.waitFor();
    await page.keyboard.press('g');
    await button('Pick up fries').click();
    await badge.waitFor();
    await marker.filter({ hasText: 'Fries for Noor' }).waitFor();
  }
  try {
    await arrive(chipShop.approach, chipShop.entry, undefined, true);
    await page.keyboard.press('h');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await weather.selectOption('rain', { force: true });
    await button('Enter Pepas (E)').waitFor();
    await page.keyboard.press('e');
    await collect();
    await shot('counter');
    await button('End delivery').click();
    await badge.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !window.scene.getObjectByName('Noor'));
    await collect();
    await page.keyboard.press('e');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await badge.filter({ hasText: 'Heat in rain' }).waitFor();
    await syncAim();
    const full = await steam();
    await walk({ x: 1, z: 306 });
    const wet = await steam();
    assert.ok(wet < full && wet > 0);
    await shot('wet-detour');
    await button('End delivery').click();
    await marker.waitFor({ state: 'hidden' });
    await walk(chipShop.approach);
    await weather.selectOption('clear', { force: true });
    await page.keyboard.press('e');
    await collect();
    await page.keyboard.press('e');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await syncAim();
    const route = walkingRoute(grid, await position(), noor);
    let next = route.next();
    while (!next.done) next = route.next();
    assert.ok(next.value);
    await page.keyboard.down('Shift');
    try {
      for (const point of next.value.slice(1)) {
        if (Math.hypot(point.x - noor.x, point.z - noor.z) < 2) break;
        await walk(point);
      }
    } finally {
      await page.keyboard.up('Shift');
    }
    await aim(noor, -0.055);
    await page.waitForFunction(() => window.scene.getObjectByName('Noor')?.visible);
    assert.match(await badge.textContent(), /^Heat [0-9]+%$/);
    const dry = await steam();
    assert.ok(dry < 0.9 && dry > 0.5);
    await shot('friend');
    await page.keyboard.down('w');
    try {
      await menu.filter({ hasText: 'Still piping hot!' }).waitFor({ timeout: 15000 });
    } finally {
      await page.keyboard.up('w');
    }
    await shot('arrival');
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.setViewportSize({ width: 375, height: 760 });
    await tap('Back to Pepas');
    await tap('Enter Pepas (E)');
    await take.waitFor();
    const pad = await page.locator('.street-pad').boundingBox();
    const actions = await page.locator('.roam-interact').boundingBox();
    assert.ok(pad.y + pad.height < actions.y);
    await shot('phone-counter');
    await tap('Deliver fries (G)');
    await shot('phone-ticket');
    await tap('No timer');
    await tap('Back to Naamsestraat (E)');
    await marker.filter({ hasText: /m on foot/ }).waitFor();
    await badge.filter({ hasText: 'No timer' }).waitFor();
    await shot('phone');
    assert.equal(await steam(), 1);
    await tap('End delivery');
    await marker.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !window.scene.getObjectByName('Noor'));
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]), [
      '["Boekarest"]',
      '["acco"]',
    ]);
    console.log('Rain detour, cancel, hot delivery and untimed touch retry passed', { full, wet, dry });
  } catch (error) {
    await shot('error');
    throw error;
  }
});
