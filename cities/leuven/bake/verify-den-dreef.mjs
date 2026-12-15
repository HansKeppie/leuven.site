import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { forecourt, penaltySpot, tunnel, localPitch } from '../../../shared/denDreef.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-den-dreef'] = process.argv.slice(2);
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
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text())) {
      console.log(m.text().slice(0, 480));
      issues.push(m.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = forecourt;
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
    () => window.scene?.getObjectByName('Den Dreef')?.getObjectByName('Lichtmast')?.count === 4,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function near(p, point) {
  await p.waitForFunction(({ x, z }) => {
    const loc = window.lb.U.uTorch.value;
    return Math.hypot(x - loc.x, z - loc.z) < 0.15;
  }, point);
}

async function key(p, k, label) {
  if (label) await button(p, label).waitFor();
  await p.keyboard.press(k);
  await p.waitForTimeout(170);
}
async function drag(p, dx, dy) {
  await p.mouse.move(712, 390);
  await p.mouse.down();
  await p.mouse.move(712 + dx, 390 + dy, { steps: 5 });
  await p.mouse.up();
}
const status = (p, re) => p.locator('.street-head span').filter({ hasText: re }).waitFor();
async function penalty(p, i, dx, dy, result) {
  await status(p, new RegExp('penalty ' + i, 'i'));
  if (dx || dy) await drag(p, dx, dy);
  if (i === 2) await shot(p, 'aim');
  await key(p, 'e', 'Kick (E)');
  await status(p, result);
}
try {
  const p = await setup();
  await near(p, forecourt);
  const objects = await p.evaluate(() =>
    ['Doel', 'Balkons0', 'Balkons1', 'Zitje', 'Trui0', 'Trui1'].map((id) =>
      window.scene.getObjectsByProperty('name', id).reduce((n, m) => n + m.count, 0),
    ),
  );
  console.log('goals, balconies, seats and fans', objects);
  // The twentieth floor is recessed into the roof, with no full-width balcony.
  assert.deepEqual(objects.slice(0, 3), [2, 10, 9]);
  assert.ok(objects[3] > 6000 && objects[4] + objects[5] > 1500);
  await p.waitForFunction(() => window.scene.getObjectsByProperty('name', 'walking').length >= 6);
  await shot(p, 'gate');
  const [, streetY] = await position(p);
  await p.keyboard.down('w');
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 0.59, streetY);
  await p.keyboard.up('w');
  await key(p, 'e', 'Enter stadium (E)');
  await near(p, tunnel);
  await p.waitForFunction(() => window.scene.getObjectByName('Voetbal').visible);
  await shot(p, 'tunnel');
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await p.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 24,
    tunnel,
  );
  await p.keyboard.up('w');
  await p.keyboard.up('Shift');
  const [x, , z] = await position(p);
  assert.ok(localPitch({ x, z }).d < 35.5);
  await shot(p, 'field');
  await drag(p, 386, 27);
  await shot(p, 'stands');
  await key(p, 'e', 'Kick (E)');
  await button(p, 'Call ball (E)').waitFor();
  await shot(p, 'free');
  await key(p, 'e', 'Call ball (E)');
  await button(p, 'Kick (E)').waitFor();
  await key(p, 'f', 'Five penalties (F)');
  await near(p, penaltySpot);
  await shot(p, 'penalty');
  await penalty(p, 1, 0, 0, /saved/i);
  await shot(p, 'save');
  await penalty(p, 2, 81, -33, /goal .*1 \/ 5/i);
  await shot(p, 'goal');
  await key(p, 'l');
  await key(p, 'l');
  await p.waitForFunction(() => window.lb.U.uHour.value === 0);
  await shot(p, 'night');
  await penalty(p, 3, -82, -36, /goal .*2 \/ 5/i);
  await penalty(p, 4, 104, 0, /wide/i);
  await penalty(p, 5, 0, -70, /over/i);
  await button(p, 'Play again (E)').waitFor();
  await status(p, /best 2 \/ 5/i);
  await shot(p, 'fulltime');
  assert.equal(await p.evaluate(() => localStorage.getItem('leuven.denDreef')), '2');
  await key(p, 'e', 'Play again (E)');
  await status(p, /penalty 1/i);
  await key(p, 'f', 'Free play (F)');
  await status(p, /free play/i);
  await near(p, penaltySpot);
  await key(p, 'z', 'Exit stadium (Z)');
  await near(p, forecourt);
  await key(p, 'l');
  await key(p, 'l');
  await key(p, 'f', 'Riverside glide (F)');
  await p.locator('.glide-rate').waitFor();
  await shot(p, 'riverside');
  await p.waitForFunction(
    () =>
      document.querySelector('.glide-rate').classList.contains('rising') &&
      document.querySelector('.glide-rate span').textContent.endsWith('Thermal'),
  );
  const [, low] = await position(p);
  await p.waitForFunction((h) => window.lb.U.uTorch.value.y > h + 3, low);
  await shot(p, 'thermal');
  await p.keyboard.down('Space');
  await p.waitForFunction((h) => window.lb.U.uTorch.value.y > h + 24, low);
  await p.keyboard.up('Space');
  await shot(p, 'lift');
  await key(p, 'e', 'Back to stadium (E)');
  await near(p, forecourt);
  await button(p, 'Enter stadium (E)').waitFor();
  await p.goto(origin + '/?roam=0,0,0', { waitUntil: 'domcontentloaded' });
  await p.locator('.explore').click();
  await button(p, 'Football · Den Dreef').click();
  await near(p, penaltySpot);
  await status(p, /penalty 1/i);
  assert.equal(await p.evaluate(() => localStorage.getItem('leuven.denDreef')), '2');
  await p.close();
  const mobile = await setup(true);
  for (const width of [320, 390]) {
    await mobile.setViewportSize({ width, height: 844 });
    const glide = button(mobile, 'Riverside glide (F)');
    await glide.waitFor();
    const [jumpBox, glideBox] = await Promise.all([mobile.locator('.roam-jump').boundingBox(), glide.boundingBox()]);
    assert.ok(jumpBox.y + jumpBox.height <= glideBox.y);
  }
  await shot(mobile, 'entrance');
  await button(mobile, 'Five penalties (Z)').tap();
  await near(mobile, penaltySpot);
  await shot(mobile, 'portrait');
  const c = await mobile.context().newCDPSession(mobile);
  const touch = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x: 169, y: 387 }]);
  await touch('touchMove', [{ x: 250, y: 354 }]);
  await touch('touchEnd', []);
  await button(mobile, 'Kick (E)').tap();
  await status(mobile, /goal .*1 \/ 5/i);
  await shot(mobile, 'touch-goal');
  await mobile.setViewportSize({ width: 844, height: 390 });
  await status(mobile, /penalty 2/i);
  await shot(mobile, 'landscape');
  await button(mobile, 'Exit stadium (Z)').tap();
  await near(mobile, forecourt);
  await mobile.close();
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
