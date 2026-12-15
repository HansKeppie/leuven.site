import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { churchPoint } from '../../../shared/sintMichiel.ts';
import { doorstep, venues, nearVenue } from '../../../web/src/game/venues.ts';
import { churchStops } from '../tests/fixtures/churchStops.ts';
const [base = 'http://localhost:8787', out = '/tmp/leuven-touch-action'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  const touch = await page.context().newCDPSession(page);
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    window.clickLog = [];
    window.touchLog = [];
    for (const kind of ['pointerdown', 'pointerup', 'pointercancel'])
      window.addEventListener(
        kind,
        (e) => {
          if (e.pointerType === 'touch') window.touchLog.push({ kind, target: e.target.textContent.slice(0, 40) });
        },
        true,
      );
    window.addEventListener(
      'click',
      (e) => {
        if (!e.target.matches('.roam-action') || !e.detail) return;
        const name = e.target.textContent;
        setTimeout(() => window.clickLog.push({ name, prevented: e.defaultPrevented }), 0);
      },
      true,
    );
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const status = page.locator('.street-head');
  const arrive = async ({ x, z, yaw }) => {
    await page.goto(base + '/?roam=' + [x, z, yaw], { waitUntil: 'domcontentloaded' });
    await page.locator('.boot').waitFor({ state: 'detached' });
    await status.filter({ hasText: 'Free roam' }).waitFor();
  };
  async function press(name) {
    await button(name).waitFor();
    const box = await button(name).boundingBox();
    await page.evaluate(() => {
      window.clickLog = [];
      window.touchLog = [];
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await page.waitForFunction((t) => window.touchLog.some((e) => e.kind === 'pointerdown' && e.target === t), name, {
      timeout: 3000,
    });
  }
  async function release(name) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(out, name + '.jpg') });
    const clicks = await page.evaluate(() => window.clickLog);
    const pointers = await page.evaluate(() => window.touchLog);
    console.log(name, pointers, clicks);
    assert.ok(pointers.some((e) => e.kind === 'pointerup' || e.kind === 'pointercancel'));
    // Chrome can suppress the click itself when a new row under the
    // original action reflows the controls before the finger lifts.
    assert.ok(
      clicks.every((event) => event.prevented),
      name,
    );
    return clicks.length;
  }
  await arrive({ x: 1013, z: -142, yaw: -1.3 });
  await button('Explore').tap();
  const panel = page.locator('.bus-planner');
  await panel.locator('summary').tap();
  const line = panel.getByLabel('Line and direction');
  const option = await line.locator('option').filter({ hasText: churchStops[0].direction }).textContent();
  await line.selectOption({ label: option.replace(/ +/g, ' ') });
  await panel.getByLabel('Boarding stop').selectOption({ label: churchStops[0].from });
  await button('Board at this stop').tap();
  await status.filter({ hasText: churchStops[0].from }).waitFor();
  await press('Get off (E)');
  await page.keyboard.press('z');
  await status.filter({ hasText: 'At Sint-Michielskerk' }).waitFor();
  let blocked = await release('bus');
  assert.ok(await button('Get off (E)').isVisible());
  await button('Get off (E)').tap();
  await status.filter({ hasText: 'Free roam' }).waitFor();
  await arrive(doorstep(venues[0]));
  const enter = 'Enter ' + venues[0].name + ' (E)';
  await press(enter);
  await page.keyboard.press('e');
  await button('Back to street (E)').waitFor();
  blocked += await release('shop');
  const location = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  assert.ok(nearVenue(await location())?.inside);
  await button('Back to street (E)').tap();
  await button(enter).waitFor();
  await arrive(churchPoint(0, 4));
  await press('Enter church (E)');
  await page.keyboard.press('e');
  await button('Exit church (Z)').waitFor();
  blocked += await release('church');
  assert.ok(await button('Exit church (Z)').isVisible());
  await button('Exit church (Z)').tap();
  await button('Enter church (E)').waitFor();
  assert.ok(blocked > 0, 'Expected at least one retargeted click');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
