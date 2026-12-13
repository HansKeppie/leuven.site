import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { venues, localPos } from '../../../web/src/game/venues.ts';
const [origin = 'http://localhost:5173', output = 'shots/inside/visit'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('leuven.stamps') || '[]'));
const position = async (p, v) =>
  localPos(
    v,
    await p.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    }),
  );
const atCounter = async (p, v) =>
  p.waitForFunction(
    ({ name, item }) =>
      document.querySelector('.street-head strong').textContent === name &&
      document.querySelector('.roam-action').textContent.includes('Collect ' + item.toLowerCase()),
    v,
    { timeout: 8500 },
  );
async function setup(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  p.setDefaultTimeout(25000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable|could not load pedestrian/i.test(m.text())) errors.push(m.text());
  });
  p.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.includes('/game/')) errors.push(r.url());
  });
  await p.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await p.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.shopTest = { scene, cam };
      return render.call(this, scene, cam, ...args);
    };
  });
  return p;
}
async function shot(p, n) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(510);
  await p.screenshot({ path: join(output, n + '.jpg'), quality: 93 });
}
async function openTrail(p, touch = false) {
  const activate = (button) => (touch ? button.tap() : button.click());
  await activate(p.locator('.explore'));
  if (!(await p.locator('.roam-shops[open]').count())) await activate(p.locator('.roam-shops summary'));
}
async function travel(p, v, touch = false) {
  await openTrail(p, touch);
  const button = p.locator('.roam-shops').getByRole('button', { name: v.name, exact: true });
  if (touch) await button.tap();
  else await button.click();
  await p.getByText('Enter ' + v.name + ' (E)', { exact: true }).waitFor();
  const { u, d } = await position(p, v);
  assert.ok(Math.abs(u - v.door) < 0.04 && Math.abs(d - 3.45) < 0.04, v.name + ' arrival');
  await p.waitForFunction(
    (name) => window.shopTest?.scene.getObjectByName('Walk-in · ' + name)?.children.some((c) => c.isInstancedMesh),
    v.name,
  );
}
let p;
try {
  p = await setup(false);
  await openTrail(p);
  await shot(p, 'trail');
  await p.getByLabel('How to explore').selectOption('mark');
  await p.locator('.roam-shops button').first().click();
  await p
    .locator('.roam-marker')
    .getByText(/Boekarest/)
    .waitFor();
  for (const [i, v] of venues.entries()) {
    await travel(p, v);
    if (i === 6) {
      await p.locator('.roam-options>summary').click();
      await p.getByLabel('Street lighting').selectOption('night');
      await p.getByLabel('Weather', { exact: true }).selectOption('rain');
      await p.locator('.roam-options>summary').click();
      await p.waitForFunction(() => window.lb.U.uShower.value > 0.12);
    }
    await shot(p, 'door' + i);
    await p.keyboard.down('w');
    try {
      await atCounter(p, v);
    } finally {
      await p.keyboard.up('w');
    }
    const { u, d } = await position(p, v);
    console.log(v.name, u.toFixed(2), d.toFixed(2));
    assert.ok(d < -2.25 && d >= -3.82 && Math.abs(u - v.door) < 0.09, v.name + ' walk');
    await p.keyboard.press('b');
    assert.equal(await p.getByText('Ride board', { exact: true }).isVisible(), false);
    assert.equal(await p.evaluate(() => window.lb.U.uTorch.value.w), 0);
    await p.keyboard.press('e');
    await p.getByText('Back to street (E)', { exact: true }).waitFor();
    assert.deepEqual(
      await saved(p),
      venues.slice(0, i + 1).map((s) => s.name),
    );
    await shot(p, 'till' + i);
    if (i === 0) {
      await p.mouse.move(588, 470);
      await p.mouse.down();
      await p.mouse.move(900, 566, { steps: 10 });
      await p.mouse.up();
      await shot(p, 'books');
      await p.keyboard.press('e');
    } else if (i === 6) {
      await p.keyboard.down('ArrowLeft');
      await p.waitForFunction((yaw) => Math.cos(window.shopTest.cam.rotation.y - yaw) < -0.997, v.yaw);
      await p.keyboard.up('ArrowLeft');
      await shot(p, 'rain');
      await p.keyboard.press('e');
    } else {
      await p.keyboard.down('s');
      try {
        await p.waitForFunction(
          (v) => {
            const { x, z } = window.lb.U.uTorch.value;
            return (x - v.x) * v.s + (z - v.z) * v.c > 2.1;
          },
          v,
          { timeout: 7000 },
        );
      } finally {
        await p.keyboard.up('s');
      }
    }
    await p.waitForSelector('.street-head span:text("Free roam")');
    assert.ok((await position(p, v)).d > 2, v.name + ' exit');
  }
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.street-head span:text("Free roam")');
  await openTrail(p);
  assert.equal(await p.locator('.roam-shops .stamped').count(), venues.length);
  await shot(p, 'complete');
  await p.locator('.roam-guide header button').click();
  await p.getByRole('button', { name: 'Map', exact: true }).click();
  await p.waitForFunction(() => !window.lb.e.streetFrame && window.lb.U.uRoomCount.value === 0);
  await p.close();
  p = await setup(true);
  const v = venues[1];
  await travel(p, v, true);
  const prompt = p.locator('.roam-action').first();
  await prompt.tap();
  await p.getByText('Back to street (E)', { exact: true }).waitFor();
  assert.ok((await position(p, v)).d < -1);
  const stick = await p.locator('.street-pad').boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 36 }] });
  try {
    await atCounter(p, v);
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await prompt.tap();
  await p.getByText('Back to street (E)', { exact: true }).waitFor();
  assert.deepEqual(await saved(p), [v.name]);
  await shot(p, 'mobile');
  await prompt.tap();
  await p.waitForSelector('.street-head span:text("Free roam")');
  assert.ok((await position(p, v)).d > 2);
  assert.deepEqual(errors, []);
  console.log('Seven counters, street exits, saved trail and touch controls passed.');
} catch (err) {
  if (p && !p.isClosed()) {
    await p.screenshot({ path: join(output, 'fail.jpg') });
    console.log(
      await p.locator('.street-head').textContent(),
      await p.evaluate(() => window.lb?.U.uTorch.value.toArray()),
    );
  }
  throw err;
} finally {
  if (errors.length) console.log(errors.slice(0, 3));
  await browser.close();
}
