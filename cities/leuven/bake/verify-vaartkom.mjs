/** Pilot through every gate with the keyboard. Use the same pier on a touch screen. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { landing, localQuay, slip } from '../../../shared/vaartkom.ts';
import { boatYaw, gates } from '../../../web/src/game/boating.ts';
const [base = 'http://localhost:5173', out = 'shots/port/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
let p,
  touch = false;
const issues = [];
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (name) => (touch ? button(name).tap() : button(name).click());
const press = (key) => p.keyboard.press(key);
const status = (label) => p.locator('.street-head span').filter({ hasText: label }).waitFor();
const snap = async (label) => {
  await p.waitForTimeout(360);
  await p.screenshot({ path: join(out, label + '.jpg'), quality: 95 });
};
async function position() {
  const { x, z, yaw, detail } = await p.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value,
      dir = window.lb.U.uTorchDir.value;
    return { x, z, yaw: Math.atan2(-dir.x, -dir.z), detail: document.querySelector('.street-head span').textContent };
  });
  return { ...localQuay(x, z), heading: boatYaw(0) - yaw, detail };
}
async function open() {
  p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1512, height: 928 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian/i.test(m.text())) issues.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) issues.push(r.url());
  });
  await p.addInitScript((mobile) => {
    localStorage.setItem('lb.quality', JSON.stringify(mobile ? 'mini' : 'medium'));
    sessionStorage.setItem('lb.force', '1');
  }, touch);
  await p.goto(base + '/?roam=' + (touch ? '401,104,-2.46' : [landing.x, landing.z, landing.yaw].join(',')), {
    waitUntil: 'domcontentloaded',
  });
  await status('Free roam');
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
}
async function resolution() {
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, ...args) {
      window.fleet = scene
        .getObjectByName('Vaartkom')
        .children.filter((m) => m.name.startsWith('Jacht'))
        .reduce((n, m) => n + m.count, 0);
      return render.call(this, scene, ...args);
    };
  });
  await p.waitForFunction(() => window.fleet === 21);
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.equal(await p.evaluate(() => window.fleet), 21);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h > 1200000);
  assert.equal(await p.evaluate(() => window.fleet), 21);
}
async function course() {
  await press('z');
  await status(/Gate 1/);
  await snap('start');
  assert.match((await position()).detail, /0\.0 s/);
  await p.keyboard.down('w');
  await p.keyboard.down('Shift');
  let held;
  const seen = new Set();
  const until = Date.now() + 140000;
  while (Date.now() < until) {
    const pose = await position(),
      { u, d, heading, detail } = pose;
    if (detail.includes('Finished')) break;
    const n = Number(detail.match(/Gate (\d+)/)?.[1]);
    assert.ok(n, JSON.stringify(pose));
    const aim = gates[n - 1];
    assert.ok(aim.u + 1 > u, JSON.stringify(pose));
    if (!seen.has(n)) {
      console.log('Gate', n, u, d);
      seen.add(n);
    }
    const error = Math.atan2(aim.d - d, Math.max(3, aim.u - u)) - heading;
    const next = error > 0.07 ? 'd' : error < -0.07 ? 'a' : undefined;
    if (next !== held) {
      if (held) await p.keyboard.up(held);
      if (next) await p.keyboard.down(next);
      held = next;
    }
    await p.waitForTimeout(36);
  }
  for (const key of [held, 'Shift', 'w']) if (key) await p.keyboard.up(key);
  assert.equal(seen.size, gates.length);
  await status(/Finished.*Best/);
  const best = await p.evaluate(() => Number(localStorage.getItem('leuven.vaartkom')));
  assert.ok(best > 23 && best < 33, 'Run took ' + best + 's');
  await snap('finish');
  console.log('Finished in', best);
  await click(/Race again/);
  await status(/Gate 1/);
  assert.ok(Math.abs((await position()).u - slip.u) < 0.01);
  await click(/End run/);
  await status(/Electric boat.*Best/);
}
async function cruise() {
  await p.keyboard.down('w');
  await p.keyboard.down('Shift');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x > 129);
  await click('Explore');
  const paused = await position();
  await p.waitForTimeout(350);
  assert.equal((await position()).u, paused.u);
  await p.keyboard.up('Shift');
  await p.keyboard.up('w');
  await press('Escape');
  await press('h');
  await p.keyboard.down('w');
  await p.keyboard.down('Shift');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x > 146);
  await snap('basin');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x > 205);
  await p.keyboard.up('Shift');
  await p.keyboard.up('w');
  await p.mouse.move(805, 395);
  await p.mouse.down();
  await p.mouse.move(495, 375);
  await p.mouse.up();
  await press('l');
  await snap('evening');
  await press('l');
  await snap('hungaria');
  await press('h');
  await press('p');
  await p.locator('.postcard-preview[open]').waitFor();
  assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of Vaartkom');
  await press('Escape');
  const before = await position();
  await p.keyboard.down('s');
  await p.waitForFunction(
    (x) => window.lb.U.uTorch.value.x < x - 3,
    await p.evaluate(() => window.lb.U.uTorch.value.x),
  );
  await p.keyboard.up('s');
  assert.ok((await position()).u < before.u);
  await click('Explore');
  await click('Paraglide');
  await p.locator('.glide-rate').waitFor();
  assert.equal(await button(/Return to quay/).isVisible(), false);
  await click('Explore');
  await click('Vaartkom');
  await button(/Pilot boat/).waitFor();
  await p.reload({ waitUntil: 'domcontentloaded' });
  await button(/Pilot boat/).waitFor();
  await press('e');
  await status(/Electric boat.*Best/);
  await press('e');
  await status('Free roam');
  assert.ok(Math.abs((await position()).d - localQuay(landing.x, landing.z).d) < 0.05);
  console.log('Reversed, switched to paraglider, reloaded best time and returned to the pier.');
}
async function mobile() {
  await click('Explore');
  await click('Pilot a boat at Vaartkom');
  await button(/Return to quay/).waitFor();
  await click('Horn');
  await click(/Buoy run/);
  await status(/Gate 1/);
  await snap('portrait');
  const pad = await p.locator('.street-pad').boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const drag = (type, dx = 0, dy = 0) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2 + dx, y: pad.y + pad.height / 2 + dy }],
    });
  await drag('touchStart');
  await drag('touchMove', 0, -44);
  await status(/Gate 2/);
  await drag('touchMove', 27, -28);
  await p.waitForFunction(() => window.lb.U.uTorchDir.value.z > 0.39);
  await drag('touchEnd');
  await p.setViewportSize({ width: 844, height: 390 });
  await click('First person');
  await snap('landscape');
  await click(/End run/);
  await click(/Return to quay/);
  await button(/Pilot boat/).waitFor();
  await click('Map');
  await p.waitForFunction(() => !window.lb.e.streetFrame && !location.search.includes('roam='));
  console.log('Touch launch, steering, first gate and disembarkation passed.');
}
try {
  await open();
  await button(/Pilot boat/).waitFor();
  await press('e');
  await button(/Return to quay/).waitFor();
  await resolution();
  await press('e');
  await button(/Pilot boat/).waitFor();
  await snap('quay');
  await click(/Pilot boat/);
  await press('v');
  await snap('helm');
  await press('v');
  await press('Space');
  await course();
  await cruise();
  await p.close();
  touch = true;
  await open();
  await mobile();
  assert.deepEqual(issues, []);
} catch (e) {
  console.error(issues, await position().catch(() => null));
  await snap('failure').catch(() => {});
  throw e;
} finally {
  await browser.close();
}
