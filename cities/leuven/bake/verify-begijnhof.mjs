import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { photoWalk } from '../../../web/src/game/postcards.ts';

const [base = 'http://localhost:5173', out = 'shots/hof/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
const button = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const pos = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function open(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 875 },
    hasTouch: touch,
    isMobile: touch,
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
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await p.goto(base + '/?roam=-258.7,899.32,0.09', { waitUntil: 'domcontentloaded' });
  await ready(p);
  return p;
}
async function ready(p) {
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.hofTest = scene;
      return render.call(this, scene, cam, ...args);
    };
  });
  await p.waitForFunction(() => window.hofTest?.getObjectByName('Begijnhof · Leuning')?.count === 28);
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
}
async function snap(p, id) {
  await p.waitForTimeout(620);
  await p.screenshot({ path: join(out, id + '.jpg'), quality: 95 });
}
async function pick(p, label, touch = false) {
  for (const name of ['Explore', label])
    if (touch) await button(p, name).tap();
    else await button(p, name).click();
}
const waitPhoto = async (p) => p.locator('.postcard-preview[open]').waitFor();
async function capture(p, i) {
  const site = photoWalk[i];
  await button(p, /Take postcard/).waitFor();
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(650);
  const [x, , z] = await pos(p);
  console.log(site.name, x, z, await p.evaluate(() => window.lb.e.diag()));
  assert.ok(Math.hypot(site.x - x, site.z - z) < 0.15);
  await p.keyboard.press('p');
  await waitPhoto(p);
  const card = p.locator('.postcard-preview');
  assert.match(await card.locator('p').innerText(), new RegExp(i + 1 + ' / 5'));
  assert.equal(await card.locator('canvas').getAttribute('aria-label'), 'View of ' + site.name);
  const dl = p.waitForEvent('download');
  await button(p, 'Save postcard').click();
  const file = await dl;
  const name = join(out, 'card' + i + '.jpg');
  await file.saveAs(name);
  const data = await readFile(name);
  assert.ok(data.byteLength > 70000);
  assert.equal(data.readUInt16BE(), 0xffd8);
  if (i === 2) await snap(p, 'preview');
}
let p;
try {
  p = await open(false);
  await snap(p, 'arrival');
  const models = () =>
    p.evaluate(() => window.hofTest.getObjectByName('Groot Begijnhof').children.map((m) => [m.name, m.count ?? 1]));
  const before = await models();
  assert.ok(before.some(([name]) => name.endsWith('Sint_Jan')));
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.deepEqual(await models(), before);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await pick(p, 'Begijnhof photo walk');
  for (let i = 0; i < photoWalk.length; i++) {
    await capture(p, i);
    if (i === 0) {
      await button(p, 'Walk to next').click();
      await p.waitForSelector('.roam-marker:text("Sint-Jan-de-Doperkerk")');
      await p.keyboard.down('w');
      await p.waitForFunction(() => window.lb.U.uTorch.value.x < -197.65, undefined, { timeout: 8500 });
      await p.keyboard.up('w');
      await button(p, /Take postcard/).waitFor();
      await pick(p, 'Begijnhof photo walk');
    } else if (i === 1) {
      await p.reload({ waitUntil: 'domcontentloaded' });
      await ready(p);
      await pick(p, 'Begijnhof photo walk');
    } else if (i < photoWalk.length - 1) await button(p, 'Next view').click();
  }
  assert.ok(await p.getByText('Photo walk complete', { exact: false }).isVisible());
  await p.keyboard.press('Escape');
  await p.locator('.postcard-preview').waitFor({ state: 'hidden' });
  await p.keyboard.press('l');
  await snap(p, 'sunset');
  await p.keyboard.press('l');
  await snap(p, 'night');
  await p.keyboard.press('l');
  // Replay the route with regular movement. Only the initial jump is allowed.
  await pick(p, 'Begijnhof photo walk');
  for (const [index, site] of photoWalk.entries()) {
    if (index) {
      await button(p, 'Walk to next').click();
      await p.keyboard.down('Shift');
      await p.keyboard.down('w');
      await p.waitForFunction(
        ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.31,
        site,
        { timeout: 30000 },
      );
      await p.keyboard.up('w');
      await p.keyboard.up('Shift');
      const [x, , z] = await pos(p);
      console.log('Walked to', site.name, x, z);
    }
    await button(p, /Take postcard/).click();
    await waitPhoto(p);
    assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of ' + site.name);
  }
  await button(p, 'Back to game').click();
  await pick(p, 'Paraglide');
  await p.locator('.glide-rate').waitFor();
  await p.keyboard.down('Space');
  await p.waitForFunction(() => window.lb.U.uTorch.value.y > 112);
  await p.keyboard.up('Space');
  await p.keyboard.press('p');
  await waitPhoto(p);
  assert.equal(await button(p, 'Next view').isVisible(), false);
  await snap(p, 'flight');
  await p.close();
  p = await open(true);
  await button(p, /Take postcard/).tap();
  await waitPhoto(p);
  await snap(p, 'touch');
  await p.setViewportSize({ width: 844, height: 390 });
  await snap(p, 'touch-wide');
  await button(p, 'Back to game').tap();
  await pick(p, 'Grote Markt', true);
  await p.waitForSelector('.street-head strong:text("Grote Markt")');
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await pick(p, 'Take a postcard here (P)', true);
  await waitPhoto(p);
  assert.equal(await p.locator('.postcard-preview canvas').getAttribute('aria-label'), 'View of Grote Markt');
  assert.equal(await button(p, 'Next view').isVisible(), false);
  await snap(p, 'markt');
  assert.deepEqual(errors, []);
  console.log('Five viewpoints, walking, resume, JPEGs, resolution, citywide capture and touch controls passed.');
} catch (err) {
  if (p && !p.isClosed()) await snap(p, 'failure');
  console.error(errors.slice(0, 4));
  throw err;
} finally {
  await browser.close();
}
