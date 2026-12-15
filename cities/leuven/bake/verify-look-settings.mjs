import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-look'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  let storageState;
  for (const touch of [false, true]) {
    const viewport = touch ? { width: 390, height: 844 } : { width: 1060, height: 720 };
    const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, storageState });
    page.setDefaultTimeout(45000);
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
    });
    const load = async () => {
      await page.goto(base + '/?roam=95,73,0', { waitUntil: 'domcontentloaded' });
      await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
      await page.locator('.explore:enabled').waitFor();
      await page.keyboard.press('v');
      await page.evaluate(() => {
        const post = window.lb.e.post;
        const draw = post.render;
        post.render = function (scene, cam, ...args) {
          window.cam = cam;
          return draw.call(this, scene, cam, ...args);
        };
        window.motion = [];
        window.addEventListener('pointermove', (e) => {
          if (document.pointerLockElement) window.motion.push([e.movementX, e.movementY]);
        });
      });
      await page.waitForFunction(() => window.cam);
    };
    const read = () =>
      page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return [window.cam.rotation.y, window.cam.rotation.x];
      });
    const measure = async (label, scale, invert, move) => {
      const [x, y] = await read();
      const [dx, dy] = await move();
      const [a, b] = await read();
      const delta = [a - x, b - y];
      const expected = [-dx * 0.004 * scale, dy * 0.0036 * scale * (invert ? 1 : -1)];
      console.log(label, { delta, expected });
      assert.ok(Math.abs(dx) >= 10 && Math.abs(dy) >= 10);
      delta.forEach((v, i) => assert.ok(Math.abs(expected[i] - v) < 0.0001, label + ' axis ' + i));
    };
    const drag = async () => {
      await page.mouse.move(484, 320);
      await page.mouse.down();
      await page.mouse.move(544, 350, { steps: 4 });
      await page.mouse.up();
      return [60, 30];
    };
    const settings = page.locator('.roam-options > summary');
    const sensitivity = page.getByLabel('Look sensitivity', { exact: true });
    const invert = page.getByLabel('Invert vertical look', { exact: true });
    const open = async () => {
      await settings.click();
      if (!(await sensitivity.isVisible())) await page.locator('.look-settings summary').click();
    };
    await load();
    if (!touch) {
      await measure('default drag', 1, false, drag);
      await open();
      assert.equal(await sensitivity.inputValue(), '100');
      await sensitivity.press('Home');
      for (let i = 0; i < 5; i++) await sensitivity.press('ArrowRight');
      await settings.click();
      await measure('half speed', 0.5, false, drag);
      await open();
      await invert.check();
      await settings.click();
      await measure('inverted', 0.5, true, drag);
      await load();
      await open();
      assert.equal(await sensitivity.inputValue(), '50');
      assert.ok(await invert.isChecked());
      await page.screenshot({ path: join(out, 'desktop.png') });
      await settings.click();
      await page.mouse.dblclick(484, 320);
      await page.waitForFunction(() => document.pointerLockElement?.matches('.street-look'), null, { timeout: 5000 });
      await measure('pointer lock after reload', 0.5, true, async () => {
        await page.evaluate(() => (window.motion = []));
        await page.mouse.move(544, 350, { steps: 4 });
        return page.evaluate(() => window.motion.reduce(([x, y], [a, b]) => [x + a, y + b], [0, 0]));
      });
      await page.evaluate(() => document.exitPointerLock());
      storageState = await page.context().storageState();
    } else {
      await open();
      assert.equal(await sensitivity.inputValue(), '50');
      assert.ok(await invert.isChecked());
      await invert.scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(out, 'touch.png') });
      await settings.tap();
      const cdp = await page.context().newCDPSession(page);
      const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await measure('touch after switching device', 0.5, true, async () => {
        await send('touchStart', { x: 150, y: 390, id: 1 });
        await send('touchMove', { x: 180, y: 405, id: 1 });
        await send('touchMove', { x: 210, y: 420, id: 1 });
        await send('touchEnd');
        return [60, 30];
      });
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
