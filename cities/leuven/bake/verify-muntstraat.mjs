import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const [base = 'http://localhost:5173', out = 'shots/munt/play'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
const pos = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
const mealKeys = ['Burger', 'Maki', 'Pizza', 'Mosselen', 'Wafel'];
const establishments = ['Burger Folie', 'Wabi Sabi', 'Quo Vadis', 'De Kansel', 'Mykene'];
const served = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('leuven.dinner') || '[]'));
const button = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });
async function snap(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(665);
  await p.screenshot({ path: join(out, name + '.jpg'), quality: 93 });
}
async function ready(p) {
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.testScene = scene;
      return render.call(this, scene, cam, ...args);
    };
  });
  await p.waitForFunction(() => window.testScene?.getObjectByName('Muntstraat · Bestek')?.count > 50);
}
async function open(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 875 },
    hasTouch: touch,
    isMobile: touch,
  });
  p.setDefaultTimeout(45000);
  p.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian/i.test(m.text())) errors.push(m.text());
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) errors.push(r.url());
  });
  await p.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await p.goto(base + '/?roam=137.65,182.99,-1.84', { waitUntil: 'domcontentloaded' });
  await ready(p);
  return p;
}
async function waitForMeal(p, id) {
  await p.waitForFunction((key) => {
    const mesh = window.testScene.getObjectByName('Muntstraat · ' + key);
    return mesh?.visible && mesh.parent.visible && mesh.parent.position.distanceTo(window.lb.U.uTorch.value) < 1;
  }, id);
}
let p;
try {
  p = await open(false);
  await snap(p, 'day');
  const models = () =>
    p.evaluate(() => {
      const lane = window.testScene.getObjectByName('Muntstraat · terraces');
      const parts = [];
      lane.traverseVisible((mesh) => {
        if (!mesh.geometry || mesh.name.includes('diners')) return;
        parts.push([mesh.name, mesh.geometry.attributes.position.count, mesh.count ?? 1]);
      });
      return parts;
    });
  const scene = await models();
  assert.ok(scene.some(([name, , count]) => name.endsWith('Rotan') && count === 126));
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000 && window.lb.e.city.quality === 1);
  assert.deepEqual(await models(), scene);
  console.log(scene.length, 'Muntstraat meshes retained at 0.6 MP');
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  await p.locator('.street-look').focus();
  const start = await pos(p);
  await p.keyboard.down('w');
  await p.waitForFunction((x) => window.lb.U.uTorch.value.x > x + 13, start[0]);
  await p.keyboard.up('w');
  await button(p, /Dine at/).waitFor({ timeout: 3000 });
  await p.keyboard.press('v');
  await snap(p, 'bend');
  await p.keyboard.press('l');
  await snap(p, 'dusk');
  const before = await pos(p);
  await p.keyboard.press('e');
  await button(p, /Order /).waitFor();
  await snap(p, 'walk-in');
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  const after = await pos(p);
  assert.ok(Math.hypot(before[0] - after[0], before[2] - after[2]) < 0.45);
  await p.keyboard.press('l');
  await snap(p, 'night');
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.keyboard.press('m');
  await button(p, 'Taste Muntstraat').click();
  for (let i = 0; i < mealKeys.length; i++) {
    await p.waitForFunction(
      (name) => document.querySelector('.street-head strong').textContent === name,
      establishments[i],
    );
    await button(p, /Order /).waitFor();
    if (i === 0) await snap(p, 'table');
    await p.keyboard.press('f');
    await waitForMeal(p, mealKeys[i]);
    await snap(p, mealKeys[i]);
    assert.deepEqual(await served(p), mealKeys.slice(0, i + 1));
    if (i === 0) {
      await p.keyboard.press('e');
      await p.waitForSelector('.roam-marker:text("Wabi Sabi")');
      await snap(p, 'wayfinding');
      const from = await pos(p);
      await p.keyboard.down('w');
      await p.waitForFunction((x) => window.lb.U.uTorch.value.x > x + 9, from[0], { timeout: 10000 });
      await p.keyboard.up('w');
      await p.keyboard.press('m');
      await button(p, 'Taste Muntstraat').click();
    } else if (i === 1) {
      await p.reload({ waitUntil: 'domcontentloaded' });
      await ready(p);
      await p.keyboard.press('m');
      await button(p, 'Taste Muntstraat').click();
    } else if (i < mealKeys.length - 1) await p.keyboard.press('f');
    console.log(establishments[i], mealKeys[i], 'served');
  }
  await p.locator('.street-head').getByText('Tasting complete · 5 / 5', { exact: true }).waitFor();
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  assert.equal(await p.evaluate(() => window.testScene.getObjectByName('Muntstraat · Wafel').parent.visible), false);
  await p.keyboard.press('c');
  await p.waitForSelector('.street-head span:text("Cycling")');
  await p.close();
  p = await open(true);
  await snap(p, 'touch');
  await button(p, 'Explore').tap();
  await button(p, 'Taste Muntstraat').tap();
  await button(p, /Order /).tap();
  await waitForMeal(p, 'Burger');
  await snap(p, 'touch-burger');
  await button(p, 'Next table (F)').tap();
  await p.setViewportSize({ width: 844, height: 390 });
  await button(p, /Order /).tap();
  await waitForMeal(p, 'Maki');
  await snap(p, 'touch-maki');
  await button(p, 'Stand up (E)').tap();
  await p.waitForSelector('.street-head span:text("Free roam")');
  await button(p, 'Explore').tap();
  await button(p, 'Grote Markt').tap();
  await p.waitForSelector('.street-head strong:text("Grote Markt")');
  assert.deepEqual(await served(p), ['Burger', 'Maki']);
  assert.deepEqual(errors, []);
  console.log('Walk-in seating, five courses, saved progress, cycling and touch controls passed.');
} catch (err) {
  if (p && !p.isClosed()) {
    console.log(
      await p
        .locator('.street-head')
        .textContent({ timeout: 2000 })
        .catch(() => ''),
      await pos(p).catch(() => []),
    );
    await p.screenshot({ path: join(out, 'failure.jpg') });
  }
  console.log(errors.slice(0, 3));
  throw err;
} finally {
  await browser.close();
}
