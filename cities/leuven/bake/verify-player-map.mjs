import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-player-map'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const shot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 94 });
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function enter(drop, touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: touch,
  });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(
    () => Number(document.querySelector('.roam-presence')?.dataset.player) > 0 && window.lb.e.city.pending === 0,
  );
  return [page, await page.locator('.roam-presence').getAttribute('data-player')];
}
try {
  const [[a, me], [b, friend]] = await Promise.all([
    enter('40.459,83.932,1.39452', true),
    enter('33.568,82.705,-1.7471'),
  ]);
  const mini = '.minimap-player[data-player="' + friend + '"]',
    city = '.city-player[data-player="' + friend + '"]';
  await a.locator(mini + '[data-kind="dot"]').waitFor();
  assert.equal(await a.locator('.minimap-player[data-player="' + me + '"]').count(), 0);
  await shot(a, 'nearby');
  await button(b, 'Explore').click();
  await b.getByRole('searchbox', { name: 'Search Leuven' }).fill('DCLA');
  await button(b, 'Gaston Roelants').click();
  await a.locator(mini + '[data-kind="arrow"]').waitFor();
  await b.locator('.street-head strong').filter({ hasText: 'Gaston Roelants' }).waitFor();
  await b.waitForFunction(() => window.lb.e.city.pending === 0);
  await shot(a, 'distant');
  await shot(b, 'reverse');
  const direction = await a.locator(mini).evaluate((el) => el.getAttribute('transform'));
  const [x, y, angle] = direction.match(/-?[\d.]+/g).map(Number);
  assert.ok(Math.abs(Math.hypot(x, y) - 53) < 0.1 && angle < -12 && angle > -17, direction);
  console.log('Grote Markt to Kessel-Lo', direction);
  await button(a, 'Map').tap();
  await a.locator(city).waitFor();
  assert.equal(await a.locator('.city-player[data-player="' + me + '"]').count(), 0);
  await a.locator('.boot').waitFor({ state: 'detached' });
  const orient = async (az) => {
    await a.evaluate((az) => window.lb.e.rig.snap({ x: 40, z: 83, az, tilt: 35, dist: 420 }), az);
    await a.waitForTimeout(500);
    await a.locator(city + '[data-kind="arrow"]').waitFor();
    return a.locator(city).boundingBox();
  };
  const east = await orient(0);
  assert.ok(east.x > 290 && east.x + east.width <= 390, JSON.stringify(east));
  await shot(a, 'edge');
  const west = await orient(180);
  assert.ok(west.x >= 0 && west.x < 65, JSON.stringify(west));
  await shot(a, 'rotated');
  const behind = await orient(270);
  assert.ok(behind.y > 640 && behind.y + behind.height < 844, JSON.stringify(behind));
  await shot(a, 'behind');
  await a.locator(city).tap();
  await a.locator(city + '[data-kind="dot"]').waitFor();
  await a.waitForFunction(() => Math.abs(window.lb.e.rig.pose.x - 2206.6) < 1 && window.lb.e.city.pending === 0);
  await shot(a, 'found');
  await a.setViewportSize({ width: 1280, height: 800 });
  await a.waitForTimeout(500);
  await shot(a, 'desktop');
  await a.mouse.move(930, 360);
  await a.mouse.down();
  await a.mouse.move(28, 360, { steps: 10 });
  await a.mouse.up();
  await a.locator(city + '[data-kind="arrow"]').waitFor();
  await shot(a, 'pan');
  await b.close();
  await a.locator(city).waitFor({ state: 'detached' });
  assert.deepEqual(errors, []);
  console.log('Two-way minimap, edge arrows, rotation, behind-camera bearing, tap to centre, pan and departure passed');
} finally {
  await browser.close();
}
