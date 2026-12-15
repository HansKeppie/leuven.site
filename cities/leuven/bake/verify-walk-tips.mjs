import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { churchPoint } from '../../../shared/sintMichiel.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-walk-tips'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  for (const [width, height, touch] of [
    [1160, 740, false],
    [390, 844, true],
    [844, 390, true],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(30000);
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const press = (locator) => (touch ? locator.tap() : locator.click());
    const tip = page.locator('.walk-tips');
    const step = (name) => tip.locator('strong').filter({ hasText: name }).waitFor();
    const capture = (name) => page.screenshot({ path: join(out, width + '-' + name + '.png') });
    const { x, z, yaw } = churchPoint(0, 9.2);
    await page.goto(base + '/?roam=' + [x, z, yaw], { waitUntil: 'domcontentloaded' });
    await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
    await step('Move');
    assert.match(await tip.innerText(), touch ? /stick/ : /W A S D/);
    await capture('move');
    const cdp = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    if (touch) {
      const up = await page.locator('.stick-direction.up').boundingBox();
      await send('touchStart', { x: up.x + up.width / 2, y: up.y + up.height / 2, id: 1 });
    } else await page.keyboard.down('w');
    await step('Look around');
    if (touch) await send('touchEnd');
    else await page.keyboard.up('w');
    assert.match(await tip.innerText(), touch ? /Swipe/ : /arrows/);
    await capture('look');
    if (touch) {
      const start = { x: Math.round(width * 0.52), y: Math.round(height * 0.52), id: 2 };
      await send('touchStart', start);
      for (const dx of [20, 60, 100, 140]) await send('touchMove', { ...start, x: start.x - dx });
      await send('touchEnd');
    } else await page.keyboard.down('ArrowRight');
    await step('Try an activity');
    if (!touch) await page.keyboard.up('ArrowRight');
    await tip.locator('p').filter({ hasText: 'Enter church (E)' }).waitFor();
    await capture('activity');
    if (touch) await press(button('Enter church (E)'));
    else await page.keyboard.press('e');
    await button('Exit church (Z)').waitFor();
    assert.equal(await tip.isVisible(), false);
    await press(button('Exit church (Z)'));
    await button('Enter church (E)').waitFor();
    const replay = async () => {
      await press(page.locator('.roam-options > summary'));
      await press(button('Replay walking tips'));
      await step('Move');
    };
    await replay();
    await press(tip.getByText('Next'));
    await step('Look around');
    await press(button('Dismiss walking tips'));
    await tip.waitFor({ state: 'hidden' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await button('Enter church (E)').waitFor({ timeout: 60000 });
    assert.equal(await tip.isVisible(), false);
    await replay();
    await press(tip.getByText('Next'));
    await step('Look around');
    await press(tip.getByText('Next'));
    await step('Try an activity');
    await press(tip.getByText('Done'));
    await tip.waitFor({ state: 'hidden' });
    console.log(width, height, 'moved, turned, entered and left church, replayed, dismissed, reloaded and completed');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
