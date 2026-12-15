import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-touch-layout'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.on('pageerror', (err) => errors.push(err.message));
  page.setDefaultTimeout(45000);
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  const event = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const center = async (selector) => {
    const r = await page.locator(selector).boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const load = async () => {
    await page.goto(base + '/?roam=979,-127,2.04', { waitUntil: 'domcontentloaded' });
    await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
    await page.locator('.explore:enabled').waitFor();
  };
  const mode = async (enabled) => {
    const summary = page.locator('.roam-options > summary');
    await summary.tap();
    await page.getByLabel('Left-handed controls').tap();
    await summary.tap();
    assert.equal((await center('.street-pad')).x > page.viewportSize().width / 2, enabled);
  };
  const check = async (kind, portrait) => {
    const { width, height } = portrait ? { width: 390, height: 844 } : { width: 844, height: 390 };
    const insets = portrait ? { top: 44, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 21, left: 44, right: 44 };
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, kind + '-' + width + '.png') });
    const boxes = await page
      .locator(
        '.street-pad:visible, .roam-jump:visible, .glide-controls:visible, .glide-rate:visible, .street-minimap:visible, .roam-interact button:visible, .street-actions:visible',
      )
      .evaluateAll((elements) =>
        elements.map((el) => ({
          name: el.className,
          text: el.innerText.slice(0, 20),
          ...el.getBoundingClientRect().toJSON(),
        })),
      );
    for (const [i, a] of boxes.entries()) {
      assert.ok(
        a.x >= insets.left &&
          a.y >= insets.top &&
          a.right <= width - insets.right &&
          a.bottom <= height - insets.bottom,
        JSON.stringify(a),
      );
      for (const b of boxes.slice(i + 1)) {
        assert.ok(
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          JSON.stringify({ a, b }),
        );
      }
    }
    const pad = await center('.street-pad');
    const action = await center(kind === 'flight' ? '.glide-controls button:first-child' : '.roam-jump');
    assert.ok(pad.x > width * 0.66 && action.x < width * 0.34);
    const pos = () => page.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
    const [x, y, z] = await pos();
    if (kind === 'flight') {
      await event('touchStart', { ...action, id: 1 });
      await event('touchStart', { ...action, id: 1 }, { ...pad, x: pad.x + 19, id: 2 });
      await page.waitForFunction((origin) => window.lb.U.uTorch.value.y > origin + 5, y);
    } else {
      await event('touchStart', { ...pad, id: 1 });
      await event('touchMove', { ...pad, y: pad.y - 23, id: 1 });
      await page.waitForFunction(
        ([x, z]) => {
          const p = window.lb.U.uTorch.value;
          return Math.hypot(p.x - x, p.z - z) > 1.3;
        },
        [x, z],
      );
      if (kind === 'cycle') {
        await event('touchMove', { ...pad, y: pad.y + 33, id: 1 });
        await page.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
      }
    }
    await event('touchEnd');
    if (kind !== 'flight') await button(kind === 'cycle' ? 'Bell' : 'Jump').tap();
    console.log(kind, width, 'clear', await pos());
  };
  await load();
  await mode(true);
  await load();
  assert.ok((await center('.street-pad')).x > 250);
  for (const kind of ['walk', 'cycle', 'flight']) {
    if (kind !== 'walk') {
      await page.locator('.explore').tap();
      await button(kind === 'cycle' ? 'Ride a bike here' : 'Paraglide').tap();
      await button(kind === 'cycle' ? 'Bell' : 'Lift').waitFor();
    }
    await check(kind, true);
    await check(kind, false);
    if (kind === 'cycle') await button('Dismount').tap();
  }
  await mode(false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
