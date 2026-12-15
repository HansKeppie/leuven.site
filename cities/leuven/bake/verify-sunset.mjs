import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { sunsetViews } from '../../../web/src/game/sunset.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/sunset'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1032, height: 652 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const panel = page.locator('.sunset-view[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 81 });
const state = () => page.evaluate(() => ({
  person: window.lb.U.uTorch.value.toArray().slice(0, 3),
  light: document.querySelector('[aria-label="Street lighting"]').value,
  progress: Object.fromEntries(['visited', 'stamps', 'postcards', 'postcards.v1', 'dijle.v1', 'exhibition',
    'vaartkom', 'ladeuzeFlight'].map(k => [k, localStorage.getItem('leuven.' + k)])),
  marker: document.querySelector('.roam-marker').textContent,
}));
async function view(i) {
  const stop = sunsetViews[i];
  await page.waitForFunction(({ x, z }) => {
    const { cam, lb } = window;
    return Math.hypot(cam.position.x - x, cam.position.z - z) < .01 && lb.U.uLamps.value === .83 && !lb.e.city.pending;
  }, stop);
  await page.waitForTimeout(800);
  assert.ok((await panel.locator('strong').innerText()).includes(stop.name));
  console.log(stop.name, await page.evaluate(() => window.cam.position.toArray()));
  await shot('view-' + i);
}
async function open() {
  await button('Explore').click();
  await page.getByRole('searchbox').fill('sunset');
  await button('Sunset views').click();
  await panel.waitFor();
}
try {
  await page.clock.setFixedTime(new Date('2026-08-03T08:30:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.postcards.v1', '["kerk"]');
    localStorage.setItem('leuven.dijle.v1', '["brusselsestraat"]');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  await page.goto(origin + '/?roam=-264.4,821.9,2.96&light=night', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, cam, ...args) {
      window.cam = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await button('Explore').click();
  await page.getByLabel('How to explore').selectOption('mark');
  await button('Grote Markt').click();
  await page.locator('.roam-marker').filter({ hasText: /Grote Markt.*on foot/ }).waitFor();
  const before = await state();
  await open();
  await view(0);
  await button('Original lighting').click();
  await page.waitForFunction(() => window.lb.U.uNight.value > .9);
  await page.keyboard.press('l');
  await page.waitForFunction(() => window.lb.U.uLamps.value === .83);
  const yaw = () => page.evaluate(() => window.cam.rotation.y);
  const initial = await yaw();
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(480, 300, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(start => Math.abs(window.cam.rotation.y - start) > .15, initial);
  await button('Next view').click();
  await view(1);
  await page.keyboard.press('p');
  const preview = page.locator('.postcard-preview[open]');
  assert.equal(await preview.locator('canvas').getAttribute('aria-label'), 'View of M Leuven');
  assert.equal(await preview.locator('footer button:visible').count(), 1);
  const download = page.waitForEvent('download');
  await button('Save postcard').click();
  const file = await download;
  assert.equal(file.suggestedFilename(), 'leuven-m-leuven.jpg');
  const path = join(out, file.suggestedFilename());
  await file.saveAs(path);
  const bytes = await readFile(path);
  assert.ok(bytes.length > 20000 && bytes.readUInt16BE() === 0xffd8);
  console.log('JPEG', bytes.length);
  await button('Back to outing').click();
  await button('Next view').click();
  await view(2);
  await button('End outing').click();
  await page.waitForFunction(() => window.lb.U.uNight.value > .9);
  assert.deepEqual(await state(), before);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press('h');
  await page.keyboard.press('m');
  await button('Sunset views').tap();
  await panel.waitFor();
  await page.waitForFunction(() => window.lb.U.uLamps.value === .83);
  const start = await yaw();
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 440 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 250, y: 440 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.detach();
  await page.waitForFunction(yaw => Math.abs(window.cam.rotation.y - yaw) > .3, start);
  await panel.getByRole('button', { name: 'Next view' }).tap();
  await panel.getByRole('button', { name: 'Take postcard (P)' }).tap();
  await button('Back to outing').tap();
  await shot('phone');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.lb.U.uNight.value > .9);
  assert.deepEqual(await state(), before);
  await page.keyboard.press('h');
  await button(/Take postcard/).tap();
  assert.equal(await preview.locator('canvas').getAttribute('aria-label'), 'View of Kleine Dijle');
  await button('Hang at M Leuven').waitFor();
  await button('Back to game').tap();
  assert.deepEqual(errors, []);
  console.log('Both exits restored midnight, position, walking marker and progress', before);
} catch (error) {
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
