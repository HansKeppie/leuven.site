import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { launch } from '../../../shared/bibliotheek.ts';
import { zipHeading } from '../../../web/src/game/zipMotion.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-rings'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function trial(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 360, height: 740 } : { width: 1200, height: 720 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.on('pageerror', (err) => errors.push(err.message));
  const shot = (name) =>
    page.screenshot({ path: join(out, (touch ? 'touch-' : 'desktop-') + name + '.jpg'), quality: 86 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const hit = async (name) => (touch ? button(name).tap() : button(name).click());
  const status = page.locator('.street-head span').first();
  const best = () => page.evaluate(() => localStorage.getItem('leuven.ladeuzeFlight'));
  const position = () =>
    page.evaluate(() => {
      const { x, y, z } = window.lb.U.uTorch.value;
      return { x, y, z };
    });
  try {
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.ladeuzeFlight', '6');
      localStorage.setItem('leuven.flightTips.v1', 'seen');
      window.firstDocument = Math.random();
    });
    await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
    await page.locator('.explore:enabled').waitFor();
    const id = await page.evaluate(() => window.firstDocument);
    await hit('Explore');
    await hit('Glide through seven rings');
    await page.locator('.glide-rate').waitFor();
    const retry = button('Retry rings (Z)');
    if (touch) {
      const session = await page.context().newCDPSession(page);
      const b = await button('Lift').boundingBox();
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
      });
      await retry.waitFor({ timeout: 8000 });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.keyboard.down('Space');
      await retry.waitFor({ timeout: 8000 });
      await page.keyboard.up('Space');
    }
    await shot('miss');
    assert.match(await status.textContent(), /0 \/ 7 · Best 6/);
    if (touch) await retry.tap();
    else await page.keyboard.press('z');
    await retry.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await best(), '6');
    if (!touch) {
      // Two real drag gestures follow the bend, including the time taken
      // by the canopy to bank and turn into the new heading.
      async function steer(distance, dx) {
        await page.waitForFunction(
          ({ launch, angle, distance }) => {
            const { x, z } = window.lb.U.uTorch.value;
            return (launch.x - x) * Math.sin(angle) + (launch.z - z) * Math.cos(angle) >= distance;
          },
          { launch, angle: zipHeading, distance },
        );
        await page.mouse.move(555, 292);
        await page.mouse.down();
        await page.mouse.move(555 + dx, 292);
        await page.mouse.up();
      }
      await steer(16, 46);
      await steer(76, -122);
      await status.filter({ hasText: 'Finish' }).waitFor();
      console.log(await status.textContent());
      await shot('finish');
      assert.match(await status.textContent(), /Finish · 7 \/ 7 · Best 7/);
      assert.equal(await best(), '7');
      await page.keyboard.press('z');
      await status.filter({ hasText: '0 / 7 · Best 7' }).waitFor();
    }
    await status.filter({ hasText: '1 / 7' }).waitFor();
    const before = await position();
    if (touch) await hit('Free flight (F)');
    else await page.keyboard.press('f');
    await status.filter({ hasText: 'Paraglide' }).waitFor({ timeout: 3000 });
    const after = await position();
    const drift = Math.hypot(before.x - after.x, before.z - after.z);
    assert.ok(drift < 12);
    assert.equal(await retry.isVisible(), false);
    assert.equal(await button('Free flight (F)').isVisible(), false);
    assert.equal(await page.evaluate(() => window.firstDocument), id);
    assert.equal(await best(), touch ? '6' : '7');
    console.log({ touch, best: await best(), drift });
    await shot('free');
    await page.keyboard.press('e');
    await status.filter({ hasText: 'Free roam' }).waitFor({ timeout: 5000 });
  } catch (e) {
    await shot('failed').catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}
try {
  await trial(false);
  await trial(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
