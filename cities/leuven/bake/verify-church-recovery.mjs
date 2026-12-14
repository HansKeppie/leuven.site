import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { churchArrival } from '../../../shared/sintMichiel.ts';

const [origin = 'http://localhost:5173', out = 'shots/church-recovery'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const button = (page, name) => page.getByRole('button', { name, exact: true });
const position = (page) =>
  page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return { x, z };
  });
async function open(touch, atDoor) {
  const page = await browser.newPage({
    viewport: touch ? { width: 320, height: 680 } : { width: 1280, height: 800 },
    hasTouch: touch,
    isMobile: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  let calls = 0,
    release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(/\/game\/SintMichiel\.glb(?:\?|$)/, async (route) => {
    calls++;
    if (calls === 1) return route.fulfill({ status: 503, body: 'Temporary error' });
    if (calls === 2) await gate;
    return route.continue();
  });
  const { x, z, yaw } = churchArrival;
  await page.goto(origin + '/?roam=' + (atDoor ? [x, z, yaw].join(',') : '979,-127,2.04'), {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, ...args) {
      window.churchScene = scene;
      return render.call(this, scene, ...args);
    };
  });
  const click = async (name) => (touch ? button(page, name).tap() : button(page, name).click());
  async function organ(label = 'Play organ · Sint-Michielskerk') {
    await click('Explore');
    await page.getByRole('searchbox', { name: 'Search Leuven' }).fill('orgel');
    await click(label);
  }
  if (!atDoor) await organ();
  await page.getByText('Church download failed', { exact: true }).waitFor();
  const overlap = await page.evaluate(() => {
    const header = document.querySelector('.street-head').getBoundingClientRect();
    return [...document.querySelectorAll('.street-actions > *')].some((el) => {
      const b = el.getBoundingClientRect();
      return b.left < header.right && b.right > header.left && b.bottom > header.top && b.top < header.bottom;
    });
  });
  assert.equal(overlap, false, 'Street actions cover the download status');
  for (const name of ['Retry (E)', 'Return to street (Z)']) {
    const b = await button(page, name).boundingBox();
    assert.ok(
      b &&
        b.x >= 0 &&
        b.y >= 0 &&
        b.x + b.width <= page.viewportSize().width &&
        b.y + b.height <= page.viewportSize().height,
      name,
    );
  }
  assert.equal(calls, 1);
  return { page, release, click, organ, calls: () => calls };
}
async function stayedOutside({ page, calls }, point) {
  await page.waitForFunction(
    () => window.churchScene?.getObjectByName('Sint-Michielskerk')?.getObjectByName('Zuil')?.count === 8,
  );
  await page.waitForTimeout(500);
  const after = await position(page);
  assert.ok(Math.hypot(point.x - after.x, point.z - after.z) < 0.1);
  assert.equal(await page.locator('.organ-console[open]').count(), 0);
  assert.equal(
    await page
      .locator('.street-head span')
      .innerText()
      .then((s) => s.toLowerCase()),
    'free roam',
  );
  assert.equal(calls(), 2);
}
try {
  const walk = await open(false, true);
  const { page } = walk;
  await page.screenshot({ path: join(out, 'return.jpg') });
  await page.keyboard.press('z');
  await button(page, 'Enter church (E)').waitFor();
  const backAway = async () => {
    await page.keyboard.down('s');
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 3,
      churchArrival,
    );
    await page.keyboard.up('s');
  };
  await backAway();
  await walk.organ('Retry organ · Sint-Michielskerk');
  await button(page, 'Return to street (Z)').waitFor();
  await backAway();
  const point = await position(page);
  walk.release();
  await stayedOutside(walk, point);
  await walk.organ();
  await button(page, 'Leave organ').waitFor();
  assert.equal(walk.calls(), 2);
  await page.close();
  console.log('Return to street, walk away, retry in Explore and leave before delivery passed');

  const cancel = await open(false, false);
  await cancel.page.keyboard.press('e');
  await button(cancel.page, 'Opening church…').waitFor();
  await cancel.click('Return to street (Z)');
  const door = await position(cancel.page);
  cancel.release();
  await stayedOutside(cancel, door);
  await cancel.page.close();
  console.log('Cancelling a pending organ visit at the door passed');

  const phone = await open(true, false);
  await phone.page.screenshot({ path: join(out, 'phone.jpg') });
  await phone.click('Retry (E)');
  await button(phone.page, 'Opening church…').waitFor();
  phone.release();
  await button(phone.page, 'Leave organ').waitFor();
  assert.equal(phone.calls(), 2);
  await phone.click('Leave organ');
  await phone.click('Exit church (Z)');
  await button(phone.page, 'Enter church (E)').waitFor();
  await phone.page.close();
  assert.deepEqual(errors, []);
  console.log('Touch retry preserved the selected organ visit and street exit');
} finally {
  await browser.close();
}
