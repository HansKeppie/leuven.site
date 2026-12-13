/** Exercise the real map, doorway and postcard collection, using normal player controls. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import {
  roofOpen,
  terraceView,
  terraceLaunch,
  frames,
  localGallery,
  museumArrival,
  mobile,
  plinth,
} from '../../../shared/kunsten.ts';

const [base = 'http://localhost:5173', out = 'shots/arts/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
let p,
  touch = false;
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const press = (key) => p.keyboard.press(key);
const click = (label) => (touch ? button(label).tap() : button(label).click());
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('leuven.exhibition') || '[]').map((o) => o.name));
const here = async () =>
  localGallery(
    await p.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    }),
  );
const preview = () => p.locator('.postcard-preview[open]').waitFor();
const angle = () => p.evaluate(() => window.review.getObjectByName('Zaal_Omloop').rotation.y);
const stats = () =>
  p.evaluate(() => ['T_Poort', 'M_Zuil', 'Zaal_Lijst'].map((n) => window.review.getObjectByName(n).count));
async function start() {
  p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1512, height: 928 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian/i.test(m.text())) errors.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) errors.push(r.url());
  });
  await p.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await p.goto(base + '/?roam=' + [museumArrival.x, museumArrival.z, museumArrival.yaw].join(','), {
    waitUntil: 'domcontentloaded',
  });
  await ready();
}
async function ready() {
  await button(/Enter M Leuven/).waitFor();
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.galleryView = cam;
      window.review = scene;
      return render.call(this, scene, cam, ...args);
    };
  });
  await p.waitForFunction(() => window.review?.getObjectByName('M_Zuil') && window.lb.e.city.pending === 0);
}
async function go(label) {
  await click('Explore');
  await click(label);
  await p.waitForFunction((name) => document.querySelector('.street-head strong').textContent === name, label);
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
}
async function snap(key) {
  await p.waitForTimeout(540);
  await p.screenshot({ path: join(out, key + '.jpg'), quality: 96 });
}
async function display(label) {
  await preview();
  assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of ' + label);
  const names = await saved();
  await click(names.length === frames.length ? 'Replace oldest at M' : 'Hang at M Leuven');
  assert.deepEqual(await saved(), [label, ...names].slice(0, frames.length));
}
async function checkWalls() {
  const { d } = await here();
  assert.ok(d < 0);
  await button(/Next print/).waitFor();
  assert.equal(await button('Ride board').isVisible(), false);
  for (let i = 0; i < frames.length; i++) {
    await p.waitForFunction((n) => document.querySelector('.street-head span').textContent.includes(n + ' / 5'), i + 1);
    const { u, d } = await here();
    assert.ok(Math.hypot(u, d - mobile) > plinth + 0.32);
    if (i === 0) {
      assert.ok(Math.abs((await p.evaluate(() => window.galleryView.rotation.x)) - 0.077) < 0.001);
      await snap(touch ? 'portrait-print' : 'my-print');
    }
    if (i === 2) await snap(touch ? 'portrait-side' : 'side');
    await click(/Next print/);
  }
}
try {
  await start();
  assert.deepEqual(await stats(), [5, 6, 5]);
  const initial = await angle();
  await snap('portico');
  assert.notEqual(await angle(), initial);
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.deepEqual(await stats(), [5, 6, 5]);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await press('v');
  await press('h');
  await snap('museum');
  await press('h');
  // Cross the threshold in both directions on foot and bump into the plinth.
  await p.keyboard.down('w');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x < 288.33);
  await p.waitForTimeout(510);
  await p.keyboard.up('w');
  const near = await here();
  assert.ok(near.d - mobile > plinth + 0.29 && near.d - mobile < plinth + 0.45);
  await press('b');
  await press('c');
  assert.equal(await button(/Exit M/).isVisible(), true);
  await p.keyboard.down('s');
  await p.waitForFunction(() => window.lb.U.uTorch.value.x > 294.54);
  await p.keyboard.up('s');
  console.log('Walked in, stopped at the sculpture and walked out', near, await here());
  await press('z');
  await button(/Back to M/).waitFor();
  await p.locator('.street-head strong:text("Dakterras")').waitFor();
  await snap('rooftop');
  await press('h');
  await snap('roof');
  await press('l');
  await press('l');
  await snap('roof-night');
  await press('l');
  await press('l');
  await press('h');
  await p.keyboard.down('Shift');
  await p.keyboard.down('w');
  await p.waitForFunction((x) => window.lb.U.uTorch.value.x > x + 6, terraceView.x);
  await p.waitForTimeout(1620);
  await p.keyboard.up('w');
  await p.keyboard.up('Shift');
  const edge = await here();
  assert.ok(roofOpen(edge.u, edge.d));
  await snap('rail');
  await press('p');
  await preview();
  assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of M Leuven · Dakterras');
  await click('Back to game');
  await press('z');
  await button(/Enter M/).waitFor();
  console.log('Walked the rooftop, took a postcard and returned', edge);
  await press('e');
  await button(/View prints/).waitFor();
  await press('h');
  await snap('salon');
  await press('l');
  await press('l');
  await snap('after-dark');
  await press('h');
  await press('f');
  await checkWalls();
  await press('e');
  await go('Stadsschouwburg');
  await press('h');
  await snap('theatre-night');
  await press('l');
  await press('l');
  await snap('theatre');
  await press('h');
  await press('p');
  await display('Stadsschouwburg');
  await click('Visit my print');
  await button('Take down').waitFor();
  await checkWalls();
  await press('e');
  await go('M Leuven');
  await p.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await press('e');
  await press('f');
  await button('Take down').waitFor();
  assert.deepEqual(await saved(), ['Stadsschouwburg']);
  await snap('persisted');
  await press('e');
  for (const site of ['Grote Markt', 'Ladeuzeplein', 'Kruidtuin', 'Oude Markt', 'Groot Begijnhof']) {
    await go(site);
    await p.waitForTimeout(325);
    await press('p');
    await display(site);
    if (site === 'Groot Begijnhof') await click('Visit my print');
    else await click('Back to game');
  }
  await button('Take down').waitFor();
  assert.deepEqual(await saved(), ['Groot Begijnhof', 'Oude Markt', 'Kruidtuin', 'Ladeuzeplein', 'Grote Markt']);
  await snap('full');
  await click('Take down');
  assert.equal((await saved()).length, 4);
  await press('e');
  await button(/Rooftop/).waitFor();
  await press('z');
  await button(/Back to M/).waitFor();
  await press('e');
  await p.locator('.glide-rate').waitFor();
  const takeOff = await p.evaluate(() => window.lb.U.uTorch.value.toArray());
  assert.ok(Math.hypot(takeOff[0] - terraceLaunch.x, takeOff[2] - terraceLaunch.z) < 11);
  await p.keyboard.down('Space');
  await snap('launch');
  await p.waitForFunction(() => window.lb.U.uTorch.value.y > 78);
  await p.keyboard.up('Space');
  await snap('flight');
  console.log('Climbed above 78m from M', takeOff);
  await click('Map');
  await p.waitForFunction(() => !window.lb.e.streetFrame && !location.search.includes('roam='));
  await p.close();
  touch = true;
  await start();
  const fixed = await angle();
  await snap('touch');
  await click(/Rooftop/);
  await snap('touch-roof');
  await click(/Back to M/);
  await click(/Enter M/);
  await snap('touch-salon');
  assert.equal(await angle(), fixed);
  await click(/View prints/);
  await checkWalls();
  await click(/Exit M/);
  await go('Stadsschouwburg');
  await snap('touch-theatre');
  await click('Explore');
  await click('Take a postcard here (P)');
  await preview();
  await snap('touch-preview');
  await display('Stadsschouwburg');
  await click('Visit my print');
  await button('Take down').waitFor();
  await snap('touch-photo');
  await p.setViewportSize({ width: 844, height: 390 });
  await click(/Next print/);
  await click(/Next print/);
  await snap('wide');
  await click(/Exit M/);
  await click(/Enter M/);
  await click(/View prints/);
  await click('Take down');
  assert.deepEqual(await saved(), []);
  await click(/Exit M/);
  await button(/Enter M/).waitFor();
  assert.deepEqual(errors, []);
  console.log('Gallery access, 5 works, hang, reload, replacement, removal, resolution, motion and touch passed.');
} catch (err) {
  if (p && !p.isClosed()) {
    console.log(
      await p
        .locator('.street-head')
        .innerText({ timeout: 1500 })
        .catch(() => ''),
      await here().catch(() => ({})),
    );
    await snap('failure');
  }
  console.error(errors.slice(0, 2));
  throw err;
} finally {
  await browser.close();
}
