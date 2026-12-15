import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8797', out = 'shots/location-link'] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];

async function open(url, copy = false) {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((copy) => {
    window.clean = localStorage.length === 0;
    localStorage.setItem('leuven.multiplayer', 'off');
    if (!copy) return;
    localStorage.setItem('test-name', 'private');
    // Keep this check's clipboard inside this one isolated browser context.
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(text) {
        if (window.deny) throw new DOMException('Denied', 'NotAllowedError');
        window.copied = text;
      },
    } });
  }, copy);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, cam, ...args) {
      window.camera = cam;
      window.gallery = scene.getObjectByName('Brusselsestraat · gallery');
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(() => window.gallery?.visible && !window.lb.e.city.pending);
  return page;
}

async function pose(page, name) {
  await page.waitForFunction(() => Math.abs(window.camera.fov - 68) < 0.03 &&
    document.querySelector('[aria-label="Street lighting"]').value === 'dusk' && window.lb.U.uLamps.value > 0.8);
  const state = await page.evaluate(() => ({
    eye: window.camera.position.toArray(),
    yaw: window.camera.rotation.y,
    pitch: window.camera.rotation.x,
    torch: window.lb.U.uTorch.value.w,
    sun: window.lb.U.uSunDir.value.toArray(),
    revision: window.lb.revision,
  }));
  await page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
  return state;
}

try {
  const page = await open(origin + '/?roam=-16.135,53.757,1.2308&name=private&build=old#private', true);
  await page.keyboard.press('v');
  await page.keyboard.press('l');
  await page.keyboard.press('t');
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.lb.U.uTorch.value.x < -17);
  await page.keyboard.up('w');
  await page.mouse.move(450, 260);
  await page.mouse.down();
  await page.mouse.move(462, 321);
  await page.mouse.up();
  const before = await pose(page, 'wall');
  await page.locator('.roam-options > summary').click();
  const button = page.getByRole('button', { name: 'Copy location', exact: true });
  await button.click();
  await page.getByText('Location copied', { exact: true }).waitFor();
  const url = new URL(await page.evaluate(() => window.copied));
  assert.equal(url.origin, new URL(origin).origin);
  assert.equal(url.pathname, '/');
  assert.equal(url.hash, '');
  assert.match(before.revision, /^[a-f0-9]{40}$/);
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    roam: [before.eye[0], before.eye[2], before.yaw].join(','),
    pitch: String(before.pitch), light: 'dusk', camera: 'first', torch: 'off', build: before.revision,
  });
  await page.evaluate(() => { window.deny = true; });
  await button.click();
  const field = page.getByRole('textbox', { name: 'Location link' });
  await field.waitFor();
  assert.equal(await field.inputValue(), url.href);
  assert.equal(await field.evaluate((el) => el.selectionEnd - el.selectionStart), url.href.length);
  await page.screenshot({ path: join(out, 'manual.jpg'), quality: 90 });
  await page.close();

  const clean = await open(url.href);
  assert.ok(await clean.evaluate(() => window.clean && !localStorage.getItem('test-name')));
  const after = await pose(clean, 'reopened');
  assert.deepEqual(after, before);
  await clean.getByRole('button', { name: 'Map', exact: true }).click();
  assert.equal(new URL(clean.url()).search, '');
  assert.deepEqual(errors, []);
  console.log('Reopened the same arcade view with fresh browser storage', before);
} finally {
  await browser.close();
}
