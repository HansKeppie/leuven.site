import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { marketEntrance, tempoView } from '../../../shared/beckerRemy.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-woensdag'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? marketEntrance : tempoView;
  await page.clock.setFixedTime(new Date('2026-07-08T14:00:00Z')); // Wednesday at 16:00 in Leuven
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.scene?.getObjectByName('De Becker Remyplein')?.visible &&
      window.scene.getObjectByName('District trees')?.count > 0 &&
      window.scene.getObjectByName('Bloemen')?.visible,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

const make = 'Make bouquet (E)',
  give = 'Give flowers (F)';
const press = (p, key) => p.keyboard.press(key);
const stems = (p, n) =>
  p.waitForFunction(
    (n) =>
      window.scene.getObjectByName('Florist table')?.children.filter((c) => c.name.startsWith('Stem')).length === n,
    n,
  );
const carried = (p) => p.waitForFunction(() => window.scene.getObjectByName('My bouquet')?.visible);
const gifted = (p) =>
  p.waitForFunction(
    () => window.scene.getObjectByName('Gift bouquet')?.visible && !window.scene.getObjectByName('My bouquet'),
  );
const panel = (p) => p.getByRole('dialog', { name: 'Make a bouquet' });
async function checkControls(p) {
  const measures = await panel(p).evaluate((d) =>
    [...d.querySelectorAll('button')].map((b) => {
      const r = b.getBoundingClientRect();
      return [
        b.textContent,
        r.width,
        r.height,
        r.left >= 0 &&
          r.right <= innerWidth + 0.5 &&
          r.top >= 0 &&
          r.bottom <= innerHeight + 0.5 &&
          b.scrollWidth <= b.clientWidth + 1,
      ];
    }),
  );
  for (const [name, w, h, visible] of measures)
    assert.ok(visible && w > 35 && h > 34, 'Unusable control ' + name + ' ' + w + ' ' + h);
}
try {
  const p = await setup();
  await press(p, 'v');
  await shot(p, 'tempo');
  await button(p, 'Memorijs (Z)').click();
  await shot(p, 'memorijs');
  await press(p, 'm');
  await button(p, 'Flower market · Kessel-Lo').click();
  await button(p, make).waitFor();
  await p.waitForFunction(
    () =>
      window.scene.getObjectByName('De Becker Remyplein').children.filter((o) => o.name === 'Marktkramer').length ===
      16,
  );
  const pos = () => p.evaluate(() => window.scene.getObjectByName('Market walk').position.toArray());
  const visitor = await pos();
  await shot(p, 'market');
  const now = await pos();
  assert.ok(Math.hypot(now[0] - visitor[0], now[2] - visitor[2]) > 0.25);
  await press(p, 'v');
  await press(p, 'e');
  await panel(p).waitFor();
  await checkControls(p);
  assert.ok(await button(p, 'Wrap bouquet').isDisabled());
  await press(p, '1');
  await press(p, '3');
  await press(p, '4');
  await stems(p, 3);
  await press(p, 'Backspace');
  await stems(p, 2);
  assert.ok(await button(p, 'Wrap bouquet').isDisabled());
  for (const key of ['2', '4', '5', '1', '3', '2']) await press(p, key);
  await stems(p, 7);
  assert.ok(await button(p, 'Tulip').isDisabled());
  await shot(p, 'bouquet');
  await press(p, 'Enter');
  await carried(p);
  await button(p, give).waitFor();
  await shot(p, 'carry');
  await press(p, 'v');
  await shot(p, 'first-person');
  await press(p, 'f');
  await gifted(p);
  await shot(p, 'gift');
  assert.equal(await p.locator('.street-head span').textContent(), 'Dank je wel!');
  await press(p, 'e');
  for (const k of ['2', '2', '3', '1']) await press(p, k);
  await button(p, 'Wrap bouquet').click();
  await carried(p);
  await press(p, 'e');
  await button(p, 'Sunflower').click();
  await press(p, 'Escape');
  await panel(p).waitFor({ state: 'hidden' });
  await carried(p);
  assert.equal(await p.evaluate(() => window.scene.getObjectByName('My bouquet').children.length), 5);
  await press(p, 'm');
  await p.locator('.roam-places').getByRole('button', { name: 'Grote Markt', exact: true }).click();
  await p.waitForFunction(() => !window.scene.getObjectByName('De Becker Remyplein').visible);
  await carried(p);
  await shot(p, 'in-town');
  await button(p, 'Map').click();
  await p.waitForFunction(() => !window.lb.e.streetFrame);
  await p.close();
  const touch = await setup(true);
  await button(touch, make).tap();
  for (const n of ['Sunflower', 'Daisy', 'Cosmos', 'Tulip', 'Cornflower']) await button(touch, n).tap();
  await checkControls(touch);
  await shot(touch, 'portrait');
  await button(touch, 'Undo').tap();
  await stems(touch, 4);
  await touch.setViewportSize({ width: 844, height: 390 });
  await button(touch, 'Tulip').tap();
  await stems(touch, 5);
  await checkControls(touch);
  await shot(touch, 'landscape');
  await button(touch, 'Wrap bouquet').tap();
  await carried(touch);
  await touch.setViewportSize({ width: 390, height: 844 });
  await button(touch, give).waitFor();
  await shot(touch, 'touch-carry');
  await button(touch, give).tap();
  await gifted(touch);
  await shot(touch, 'touch-gift');
  await button(touch, 'Café Tempo (Z)').tap();
  await button(touch, 'Memorijs (Z)').tap();
  await button(touch, 'Flower market (E)').tap();
  await button(touch, make).waitFor();
  console.log(
    'Market, handoffs, re-entry and both touch orientations passed.',
    await touch.evaluate(() => window.lb.e.diag()),
  );
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
