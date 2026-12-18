import assert from 'node:assert/strict';
import { lunchRoom } from '../../../shared/lukemieke.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Choose lunch', async ({ page, shot, arrive, walk, look }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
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
  const at = lunchRoom.at;
  const till = at(0.45, -9.35, -Math.PI / 2);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const modal = page.locator('.lunch-game[open]');
  const key = (name) => page.keyboard.press(name);
  try {
    await arrive(lunchRoom.approach, lunchRoom.entry, () => window.scene.getObjectByName('Lukemieke_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await walk(lunchRoom.point(0, -2.16));
    await walk(at(0, -1.92));
    await walk(at(0.12, -5.24));
    assert.equal(await button('Choose lunch (F)').count(), 0);
    await walk(till);
    await look('lunch', at(1.938, -9.3), -0.29);
    await key('h');
    await button('Choose lunch (F)').waitFor();
    await key('f');
    await modal.waitFor();
    await shot('menu');
    await key('1');
    await button('Beetroot').waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.lunch-bowls canvas')].every(
        (c) => c.getContext('2d').getImageData(124, 124, 1, 1).data[3] > 0,
      ),
    );
    await shot('bowls');
    await key('4');
    await key('2');
    await modal.getByText('That dish is for another order.', { exact: false }).waitFor();
    assert.equal(await modal.locator('.served').count(), 1);
    await shot('miss');
    await key('Escape');
    await key('f');
    await key('2');
    assert.equal(await modal.locator('.served').count(), 0);
    for (const n of ['3', '1', '2']) await key(n);
    await modal.getByText('Lunch is ready!').waitFor();
    await key('4');
    assert.equal(await modal.locator('.served').count(), 3);
    await shot('full');
    await button('Choose another card').click();
    // Unshifted Belgian top row.
    await page.evaluate(() => {
      for (const [key, code] of [['&', 'Digit1'], ['é', 'Digit2']])
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }));
    });
    assert.equal(await modal.locator('.served').count(), 1);
    await button('Close').click();
    await key('e');
    await button('Enter Lukemieke (E)').waitFor();
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.28&light=dusk');
    await button('Choose lunch (F)').waitFor();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    async function tap(name) {
      const control = typeof name === 'string' ? button(name) : name;
      await control.waitFor({ timeout: 4000 });
      await control.scrollIntoViewIfNeeded();
      const b = await control.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= 375 && b.y >= 0 && b.y + b.height <= 760, name + ' ' + JSON.stringify(b));
      await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
      await drag('touchEnd');
      await page.waitForTimeout(160);
    }
    await tap('Kies je lunch (F)');
    await tap(modal.locator('.lunch-menu button').first());
    await shot('phone');
    await tap('Rode biet');
    await tap('Geroosterde pompoen');
    await tap('Komkommer');
    await modal.getByText('De lunch is klaar!').waitFor();
    await shot('phone-full');
    assert.ok(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth));
    await tap('Sluiten');
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log('Photos, incorrect dish, cancel, full plate, exit, Dutch touch and stamps passed');
  } catch (error) {
    await shot('failed');
    throw error;
  }
});
