import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
for (const [kind, x, z, yaw] of [
  ['van', 840, -111.48, -1.318],
  ['car', 830, -108.95, -1.318],
  ['bicycle', -149.64, 439.84, 1.36],
]) {
  await streetWalk('Selected ride', async ({ page, shot }) => {
    if (new URL(origin).protocol === 'https:') {
      await page.route('**/*', (route) => {
        const request = route.request(),
          url = new URL(request.url());
        if (request.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream')
          return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', (socket) => socket.close());
    }
    await page.setViewportSize({ width: 375, height: 760 });
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
      localStorage.setItem('leuven.walkTips.v1', 'seen');
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await page.goto(origin + '/?roam=' + [x, z, yaw] + '&camera=third', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const label = 'Take ' + kind + ' (E)';
    const target = page.getByRole('button', { name: label, exact: true });
    await target.waitFor({ timeout: 26000 });
    const marker = await page.evaluate(() => {
      const pin = document.querySelector('.rider-pin'),
        hint = document.querySelector('.rider-hint');
      return { pin: !pin.hidden, position: pin.style.transform, hint: hint.hidden ? '' : hint.textContent };
    });
    if (marker.pin) {
      assert.equal(marker.hint, '');
      assert.match(marker.position, /translate\(/);
    } else assert.ok(marker.hint.toLowerCase().startsWith(kind + ' '), JSON.stringify(marker));
    const b = await target.boundingBox();
    assert.ok(b && b.x >= 0 && b.x + b.width <= 375);
    await shot(kind);
    // Keep a finger down while the vehicle leaves reach. Releasing
    // must not choose whatever now happens to occupy the same button.
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 4 }],
    });
    await page.keyboard.down('s');
    try {
      await target.waitFor({ state: 'hidden', timeout: 9000 });
    } finally {
      await page.keyboard.up('s');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await page.waitForTimeout(540);
    assert.ok(await page.locator('.street-head span:text("Free roam")').isVisible());
    assert.equal(await page.getByRole('button', { name: 'Cancel (E)', exact: true }).isVisible(), false);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(label, marker, 'walked away during a held touch');
  });
}
