import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:8787');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname));
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: process.env.LEUVEN_VULKAN ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan'] : ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
    localStorage.setItem('leuven.postcards.v1', '["kerk"]');
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await page.goto(new URL('/?roam=95,73,2.22', origin).href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.locator('.explore:enabled').waitFor();
  assert.ok(await page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return Math.hypot(x - 95, z - 73) < 3;
  }));
  await page.keyboard.press('v');
  await page.getByRole('button', { name: 'Third person', exact: true }).waitFor();
  await page.keyboard.press('v');
  await page.getByRole('button', { name: 'First person', exact: true }).waitFor();
  // Exercise native click delivery before the long-press check intercepts it.
  await page.evaluate(() => {
    window.addEventListener('click', event => {
      if (event.target.closest('.street-actions > button, .street-actions > details > summary, .roam-jump'))
        window.taps.push(event.target.closest('button, summary').textContent.trim());
    }, true);
  });
  for (const [width, height] of [[320, 640], [640, 320]]) {
    await page.setViewportSize({ width, height });
    const camera = page.locator('.street-actions > button').nth(2);
    const settings = page.locator('.street-actions > details > summary');
    const before = await page.evaluate(() => {
      window.taps = [];
      return [visualViewport.scale, visualViewport.offsetLeft, visualViewport.offsetTop];
    });
    for (const [el, edge] of [[camera, false], [camera, false], [settings, true], [camera, true], [settings, true], [camera, true]]) {
      const r = await el.boundingBox();
      await page.touchscreen.tap(r.x + (edge ? 4 : r.width / 2), r.y + r.height / 2);
    }
    await page.waitForFunction(() => window.taps.length >= 6, null, { timeout: 5000 });
    assert.deepEqual(await page.evaluate(() => window.taps),
      ['First person', 'Third person', 'Settings', 'First person', 'Settings', 'Third person']);
    assert.deepEqual(await page.evaluate(() => [visualViewport.scale, visualViewport.offsetLeft, visualViewport.offsetTop]), before);
    assert.ok(['manipulation', 'none'].includes(await camera.evaluate(el => getComputedStyle(el).touchAction)));
  }
  await page.evaluate(() => {
    window.releases = 0;
    window.menus = 0;
    window.addEventListener('contextmenu', event => { if (!event.defaultPrevented) window.menus++; });
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => window.releases++);
    // Keep the map and menu buttons on screen while testing their hit areas.
    window.addEventListener('click', event => {
      if (event.target.closest('.street-actions, .roam-jump')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  });
  let count = 0;
  for (const [width, height] of [[320, 640], [640, 320]]) {
    await page.setViewportSize({ width, height });
    const controls = page.locator('.street-actions > button:visible, .street-actions > details > summary:visible, .roam-jump:visible');
    assert.ok(await controls.count() >= 5);
    for (const control of await controls.all()) {
      const { x, y, label } = await control.evaluate(el => {
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        if (!el.contains(document.elementFromPoint(x, y)) || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight)
          throw Error('Obscured control ' + el.textContent);
        return { x, y, label: el.getAttribute('aria-label') || el.textContent.trim() };
      });
      assert.ok(label);
      await touch('touchStart', { x, y, id: 1 });
      await page.waitForTimeout(600);
      const pressed = await control.evaluate(el => getComputedStyle(el).filter);
      await touch('touchMove', { x: x + 12, y, id: 1 });
      await touch('touchEnd');
      await page.waitForFunction(n => window.releases >= n, count + 1, { timeout: 3000 });
      assert.notEqual(pressed, 'none', label + ' has no press feedback');
      assert.equal(await control.evaluate(el => getComputedStyle(el).filter), 'none');
      assert.deepEqual(await page.evaluate(() => [window.releases, window.menus, getSelection().toString()]), [++count, 0, '']);
      console.log(width, label);
    }
  }
  assert.equal(await page.evaluate(() => localStorage.getItem('leuven.postcards.v1')), '["kerk"]');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
