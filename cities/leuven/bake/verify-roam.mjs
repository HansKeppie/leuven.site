import assert from 'node:assert/strict';
import { zipFinish } from '../../../web/src/game/zipMotion.ts';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-roam'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
async function setup(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: touch,
    isMobile: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable|could not load pedestrian/i.test(m.text())) errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) errors.push(r.url());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached' });
  const play = page.getByRole('button', { name: 'Free roam', exact: true });
  if (touch) await play.tap();
  else await play.click();
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.roamTest = { scene, cam };
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(() => window.roamTest?.scene.getObjectByName('walking')?.children.length);
  return page;
}
const position = (page) => page.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
const travel = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
async function shot(page, name) {
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(600);
  console.log(name, await position(page), await page.evaluate(() => window.lb.e.diag()));
  await page.screenshot({ path: join(output, name + '.jpg'), quality: 92 });
}
async function explore(page, name, touch = false) {
  const buttons = [page.locator('.explore'), page.locator('.roam-guide').getByRole('button', { name, exact: true })];
  for (const button of buttons)
    if (touch) await button.tap();
    else await button.click();
  await page.waitForTimeout(440);
}
try {
  const p = await setup(false);
  await shot(p, 'grote-markt');
  const start = await position(p);
  await p.keyboard.down('w');
  await p.waitForTimeout(1250);
  await p.keyboard.up('w');
  assert.ok(travel(await position(p), start) > 1);
  await p.keyboard.press('v');
  await p.keyboard.press('Space');
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 0.38, (await position(p))[1]);
  await p.keyboard.press('b');
  await p.getByText('Dismount', { exact: true }).waitFor();
  await p.keyboard.press('b');
  await p.keyboard.press('v');
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000 && window.lb.e.city.quality === 1);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.keyboard.press('l');
  await p.keyboard.press('r');
  await p.waitForFunction(() => window.lb.U.uShower.value > 0.1);
  await explore(p, 'Oude Markt');
  await shot(p, 'oude-markt');
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.lb.U.uHour.value === 0);
  await shot(p, 'midnight');
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.keyboard.press('r');
  await p.keyboard.press('r');
  await p.keyboard.press('r');
  await explore(p, 'Sit on the Oude Markt terrace');
  await p.waitForSelector('.street-head span:text("Café terrace")');
  await p.waitForFunction(() => window.roamTest.scene.getObjectByName('Terrace guest')?.children.length);
  const seat = await position(p);
  await p.keyboard.down('w');
  await shot(p, 'cafe');
  await p.keyboard.up('w');
  assert.ok(travel(seat, await position(p)) < 0.01);
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  assert.ok(travel(seat, await position(p)) > 0.35);
  await explore(p, 'Diestsestraat');
  // The fitted shopfronts replace generic shop signs along this block.
  await p.waitForFunction(() => window.roamTest.scene.getObjectByName('DiestArcade_Frame')?.visible);
  await shot(p, 'diestsestraat');
  await explore(p, 'Bondgenotenlaan');
  await p.waitForFunction(() =>
    ['driving', 'cycling', 'walking'].every((k) => window.roamTest.scene.getObjectByName(k)),
  );
  await shot(p, 'bondgenotenlaan');
  await explore(p, 'Ride bus 1 from Leuven station');
  await p.waitForSelector('.street-head span:text("Next stop")');
  const station = await position(p);
  await shot(p, 'bus');
  await p.waitForTimeout(2000);
  assert.ok(travel(station, await position(p)) > 3);
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  await explore(p, 'Lookout');
  await shot(p, 'lookout');
  await p.keyboard.press('z');
  await p.waitForSelector('.street-head span:text("Zipline")');
  await p.waitForTimeout(1800);
  await shot(p, 'zipline');
  await p.waitForSelector('.street-head span:text("Free roam")');
  assert.ok(travel(await position(p), [zipFinish.x, 0, zipFinish.z]) < 2);
  await explore(p, 'Paraglide');
  await p.waitForTimeout(1400);
  await shot(p, 'paraglide');
  await p.keyboard.down('d');
  await p.waitForTimeout(350);
  await p.keyboard.up('d');
  await p.keyboard.down('Shift');
  await p.waitForSelector('.street-head span:text("Free roam")', { timeout: 95000 });
  await p.keyboard.up('Shift');
  await shot(p, 'landing');
  await explore(p, 'Glide through seven rings');
  await p.waitForFunction(() => Number(localStorage.getItem('leuven.ladeuzeFlight')) > 0);
  await shot(p, 'rings');
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  const atLibrary = await position(p);
  await p.locator('.explore').click();
  await p.getByLabel('How to explore').selectOption('mark');
  await p.locator('.roam-guide').getByRole('button', { name: 'Kessel-Lo', exact: true }).click();
  await p.waitForSelector('.roam-marker:text("Kessel-Lo")');
  assert.ok(travel(atLibrary, await position(p)) < 0.1);
  // Visit every destination in the unfiltered list. Search-only vehicle
  // pickups reuse their square and have no visit stamp of their own.
  const stops = await p
    .locator('.roam-places>button:not([hidden])')
    .evaluateAll((nodes) => nodes.map((b) => b.getAttribute('aria-label')));
  assert.ok(stops.length >= 34);
  assert.ok(stops.includes('Sportkot'));
  assert.ok(stops.includes('Gaston Roelants'));
  assert.ok(stops.includes('Sint-Michielskerk'));
  assert.ok(stops.includes('Den Dreef'));
  assert.ok(stops.includes('Station Heverlee'));
  assert.ok(stops.includes('Vismarkt'));
  for (const name of stops) {
    await explore(p, name);
    // Outside market hours the Kessel-Lo stop shows the square's name.
    const labels = name === 'Kessel-Lo' ? [name, 'De Becker Remyplein'] : [name];
    await p.waitForFunction((expected) => expected.includes(document.querySelector('.street-head strong').textContent), labels);
    console.log('Visited', name);
  }
  assert.equal(await p.locator('.roam-marker').isVisible(), false);
  const visited = await p.evaluate(() => JSON.parse(localStorage.getItem('leuven.visited')));
  assert.deepEqual(visited.sort(), stops.sort());
  await p.getByRole('button', { name: 'Map', exact: true }).click();
  await p.waitForFunction(() => !window.lb.e.streetFrame && !location.search.includes('roam='));
  await p.close();
  const mobile = await setup(true);
  await shot(mobile, 'touch');
  const stick = await mobile.locator('.street-pad').boundingBox();
  const before = await position(mobile);
  const cdp = await mobile.context().newCDPSession(mobile);
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2;
  for (const [type, touchPoints] of [
    ['touchStart', [{ x, y }]],
    ['touchMove', [{ x, y: y - 36 }]],
  ])
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await mobile.waitForTimeout(1100);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(travel(before, await position(mobile)) > 1);
  await explore(mobile, 'Lookout', true);
  await shot(mobile, 'touch-lookout');
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.getByRole('button', { name: 'Zipline', exact: true }).tap();
  await shot(mobile, 'landscape');
  await mobile.getByRole('button', { name: /Back to square/ }).tap();
  await mobile.waitForSelector('.street-head span:text("Free roam")');
  await mobile.close();
  assert.deepEqual(errors, []);
  console.log('Free roam passed on desktop and emulated touch.');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
