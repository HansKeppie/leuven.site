/** A real walk from the square through the tunnel, then one complete revolution. */
import assert from 'node:assert/strict';
import { zipFinish } from '../../../web/src/game/zipMotion.ts';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { arrival, boarding, marketLocal, marketPoint, wheel, stalls, firs } from '../../../shared/kerstmarkt.ts';
const [base = 'http://localhost:5173', out = 'shots/markt/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
let p,
  touch = false;
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const press = (key) => p.keyboard.press(key);
const tap = async (name) => (touch ? button(name).tap() : button(name).click());
const explore = async (name) => {
  await tap('Explore');
  await tap(name);
};
const snap = async (key) => {
  await p.waitForTimeout(320);
  await p.screenshot({ path: join(out, key + '.jpg'), quality: 94 });
};
const pos = () => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
const coord = async () => {
  const [x, y, z] = await pos();
  return { ...marketLocal({ x, z }), y };
};
async function setup(link) {
  p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1480, height: 910 },
    isMobile: touch,
    hasTouch: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => issues.push(e.message));
  p.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*invalid/i.test(m.text()))
      issues.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) issues.push(r.url());
  });
  await p.goto(base + link, { waitUntil: 'domcontentloaded' });
  await p.locator('.street-head span:text("Free roam")').waitFor();
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, ...args) {
      window.marketScene = scene;
      return render.call(this, scene, ...args);
    };
  });
  await p.waitForFunction(() => window.marketScene && window.lb.e.city.pending === 0);
}
async function checkScene() {
  const result = await p.evaluate(() => {
    const world = window.marketScene,
      by = (n) => world.getObjectByName(n);
    return [
      by('Kraam').count + by('Feesttent').count,
      by('Spar').count,
      world.getObjectsByProperty('name', 'Gondel').length,
      by('Reuzenrad').children[0].geometry.attributes.position.count,
      by('Leuvense Kerstmarkt').children.find((o) => o.isPoints).geometry.attributes.position.count,
      !!by('Winterwandeling'),
    ];
  });
  assert.deepEqual(result.slice(0, 3), [stalls.length, firs.length, wheel.seats]);
  assert.ok(result[3] > 2000 && result[4] > 10000 && result[5]);
  return result;
}
async function clear() {
  await explore('Close Kerstmarkt');
  await p.waitForFunction(
    () =>
      !location.search.includes('kerstmarkt') &&
      !['Leuvense Kerstmarkt', 'Winterwandeling', 'Kerstmarktbezoeker'].some((n) =>
        window.marketScene.getObjectByName(n),
      ),
  );
  await p.locator('.street-head span:text("Free roam")').waitFor();
  // Closing removes the model immediately. The next frame refreshes the actions.
  await button(/Visit Kerstmarkt/).waitFor();
  assert.equal(await button(/Step off|Ride Ferris wheel|To Ferris wheel/).isVisible(), false);
  assert.equal(await p.getByLabel('Street lighting').inputValue(), 'day');
}
async function target(q) {
  await p.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.24,
    q,
  );
}
try {
  await setup('/?roam=401,104,-2.46');
  assert.equal(
    await p.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('Kerstmarkt.glb'))),
    false,
  );
  await button(/Visit Kerstmarkt/).waitFor();
  await explore('Leuvense Kerstmarkt · Ferris wheel');
  await button(/To Ferris wheel/).waitFor();
  await target(arrival);
  assert.equal(await p.getByLabel('Street lighting').inputValue(), 'night');
  assert.equal(new URL(p.url()).searchParams.get('kerstmarkt'), '1');
  await snap('entrance');
  const full = await checkScene();
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.deepEqual(await checkScene(), full);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await press('v');
  await p.keyboard.down('w');
  await target(marketPoint(20, 4));
  await p.keyboard.up('w');
  await snap('tunnel');
  await press('v');
  await p.keyboard.down('w');
  await button(/Ride Ferris wheel/).waitFor();
  await p.waitForTimeout(2700);
  await p.keyboard.up('w');
  const stop = await coord();
  assert.ok(stop.d > -16.97 && stop.d < -16.29, JSON.stringify(stop));
  await snap('platform');
  console.log('Walked the tunnel. Reached platform at', stop, 'with', full);
  await press('e');
  await button(/Pause ride/).waitFor();
  const low = await coord();
  assert.ok(low.y - stop.y < 2.1);
  await snap('seat');
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 8, low.y);
  await snap('halfway');
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 19.89, low.y);
  await press('z');
  await button(/Resume/).waitFor();
  await p.getByText(/Wensmolen .*Paused/).waitFor();
  const high = await coord();
  await snap('view');
  await press('h');
  await snap('library');
  await press('h');
  await press('p');
  await button('Save postcard').waitFor();
  await snap('postcard');
  await tap('Back to game');
  await press('v');
  await button('Face library').waitFor();
  await snap('reverse');
  assert.ok(Math.abs((await coord()).y - high.y) < 0.015);
  await press('v');
  await press('z');
  await button(/Pause ride/).waitFor();
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y < y + 0.42, low.y);
  console.log('Ride, pause, postcard, both directions, descent passed. Rise in metres', high.y - low.y);
  await press('e');
  await target(boarding);
  await press('c');
  await button('Dismount').waitFor();
  await press('c');
  await explore('Zipline');
  await button(/Back to square/).waitFor();
  await p.locator('.street-head span:text("Free roam")').waitFor();
  await target(zipFinish);
  await snap('landing');
  await explore('Back to Ferris wheel');
  await target(boarding);
  await clear();
  await snap('summer');
  await p.keyboard.down('w');
  await p.waitForFunction((z) => window.lb.U.uTorch.value.z > z + 3.4, boarding.z);
  await p.keyboard.up('w');
  assert.ok((await coord()).d < -20);
  await p.close();
  console.log('Step off, bicycle, zipline, close and original walking surface passed.');
  touch = true;
  await setup('/?kerstmarkt=1&roam=386.223156,138.11554,-2.285');
  await button(/To Ferris wheel/).waitFor();
  await snap('portrait');
  await tap(/To Ferris wheel/);
  await tap(/Ride Ferris wheel/);
  await button(/Resume/).waitFor();
  await p.waitForFunction(() => window.lb.U.uTorch.value.y > 53);
  const still = await pos();
  await snap('stationary');
  assert.deepEqual(await pos(), still);
  await tap(/Take postcard/);
  await button('Save postcard').waitFor();
  await tap('Back to game');
  await tap('Look back');
  await p.setViewportSize({ width: 844, height: 390 });
  await snap('landscape');
  await tap(/Resume/);
  await p.waitForFunction((y) => window.lb.U.uTorch.value.y < y - 1, still[1]);
  await tap(/Pause ride/);
  await tap(/Step off/);
  await target(boarding);
  await tap(/Ride Ferris wheel/);
  await button(/Resume/).waitFor();
  await clear();
  await target(boarding);
  await tap(/Visit Kerstmarkt/);
  await button(/To Ferris wheel/).waitFor();
  await checkScene();
  await tap('Map');
  await p.waitForFunction(
    () => !window.lb.e.streetFrame && !location.search.includes('roam=') && !location.search.includes('kerstmarkt'),
  );
  assert.deepEqual(issues, []);
  console.log('Direct link, reduced motion, portrait, landscape, touch ride, cleanup and re-entry passed.');
} catch (e) {
  console.log(
    issues,
    await coord().catch(() => null),
    await p
      .locator('.street-ui')
      .innerText({ timeout: 1100 })
      .catch(() => null),
  );
  await snap('failure').catch(() => {});
  throw e;
} finally {
  await browser.close();
}
