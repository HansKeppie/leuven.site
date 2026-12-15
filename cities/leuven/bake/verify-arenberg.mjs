import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { castleArrival, boardingLawn, localCastle } from '../../../shared/arenberg.ts';
import { views } from '../../../web/src/game/balloon.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-arenberg'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup(touch = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text()))
      issues.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? boardingLawn : castleArrival;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
    window.basket = () => window.scene?.getObjectByName('Luchtballon');
  });
  await page.waitForFunction(
    () => window.basket()?.visible && window.scene?.getObjectByName('Arenbergkasteel')?.visible,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function cross(p, key, forward, limit) {
  await p.keyboard.down('Shift');
  await p.keyboard.down(key);
  await p.waitForFunction(
    ({ forward, limit }) => (forward ? window.lb.U.uTorch.value.x < limit : window.lb.U.uTorch.value.x > limit),
    { forward, limit },
    { timeout: 20000 },
  );
  await p.keyboard.up(key);
  await p.keyboard.up('Shift');
  const [x, , z] = await position(p);
  assert.ok(Math.abs(localCastle({ x, z }).u - 7.2) < 0.3, 'Lost alignment with the arch');
}
async function aboard(p, inside) {
  await button(p, inside ? 'Outside view' : 'Basket view').waitFor();
  await p.waitForFunction((inside) => {
    const basket = window.basket();
    const d = basket.position.distanceTo(window.camera.position);
    return basket.visible && (inside ? d < 2.6 : d > 29);
  }, inside);
}
async function release(p, touch = false) {
  const before = await position(p);
  if (touch) await button(p, 'Paraglide (E)').tap();
  else await p.keyboard.press('e');
  await p.locator('.street-head span').filter({ hasText: 'Paraglide' }).waitFor();
  const after = await position(p);
  assert.ok(distance(before, after) < 16 && Math.abs(after[1] - before[1]) < 4, 'Paraglider must launch at the basket');
  await shot(p, touch ? 'touch-glider' : 'glider');
  if (!touch) {
    await p.keyboard.down('Space');
    await p.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 8, after[1]);
    await p.keyboard.up('Space');
  }
}
try {
  const p = await setup();
  await button(p, 'Castle bridge (E)').waitFor();
  await shot(p, 'castle');
  await p.keyboard.press('e');
  await button(p, 'Watermill (Z)').waitFor();
  await shot(p, 'bridge');
  await cross(p, 'w', true, -1198);
  await shot(p, 'gate');
  await cross(p, 'w', true, -1218);
  await shot(p, 'court');
  await cross(p, 's', false, -1184);
  await p.keyboard.press('z');
  await p.keyboard.press('v');
  await button(p, 'Castle (E)').waitFor();
  const wheels = () =>
    p.evaluate(() => window.scene.getObjectsByProperty('name', 'Arenberg · Waterrad').map((w) => w.rotation.x));
  const angles = await wheels();
  await shot(p, 'mill');
  assert.equal(angles.length, 2);
  assert.ok((await wheels()).every((v, i) => v < angles[i]));
  await p.keyboard.press('z');
  await button(p, 'Fly balloon (E)').waitFor();
  await p.keyboard.press('v');
  await shot(p, 'lawn');
  await p.keyboard.press('e');
  await aboard(p, false);
  await p.keyboard.press('e');
  await button(p, 'Fly balloon (E)').waitFor();
  await p.keyboard.press('m');
  assert.equal(await p.getByLabel('Search Leuven').inputValue(), '');
  await button(p, 'Balloon flight · Arenberg').click();
  await button(p, 'Fly balloon (E)').click();
  await aboard(p, false);
  await p.waitForFunction(() => window.lb.U.uTorch.value.y > 57);
  await p.keyboard.press('f');
  await button(p, 'Resume (F)').waitFor();
  await shot(p, 'flight');
  await p.keyboard.down('Space');
  await p.waitForFunction(() => window.lb.U.uTorch.value.y > 72);
  await p.keyboard.up('Space');
  await p.keyboard.press('v');
  await aboard(p, true);
  await shot(p, 'basket');
  await p.keyboard.press('z');
  await p.waitForFunction(() => document.querySelector('.street-head strong').textContent.includes('Groot Begijnhof'));
  await shot(p, 'begijnhof');
  assert.equal(await p.evaluate(() => window.lb.e.city.sea.visible), false, 'Open ocean obscures the inland city');
  await p.keyboard.press('v');
  await aboard(p, false);
  for (const view of views.slice(2)) {
    await p.keyboard.press('z');
    await p.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.1,
      view,
    );
    await shot(p, view.name.replaceAll(' ', '-'));
  }
  await p.keyboard.press('p');
  await p.locator('dialog.postcard-preview[open]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.postcard-preview').waitFor({ state: 'hidden' });
  await p.keyboard.press('f');
  await button(p, 'Hover (F)').waitFor();
  const end = await position(p);
  await p.waitForFunction(
    ([x, , z]) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 11,
    end,
  );
  await release(p);
  await p.close();
  const m = await setup(true);
  await button(m, 'Fly balloon (E)').tap();
  await aboard(m, false);
  await button(m, 'Hover (F)').tap();
  await button(m, 'Next view (Z)').tap();
  await button(m, 'Paraglide (E)').waitFor();
  await shot(m, 'touch');
  await button(m, 'Basket view').tap();
  await aboard(m, true);
  const cdp = await m.context().newCDPSession(m);
  async function hold(name, up) {
    const box = await button(m, name).boundingBox();
    assert.ok(box);
    const y = (await position(m))[1];
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await m.waitForFunction(({ up, y }) => (window.lb.U.uTorch.value.y - y) * (up ? 1 : -1) > 9, { up, y });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await hold('Lift', true);
  await m.setViewportSize({ width: 844, height: 390 });
  await hold('Descend', false);
  await shot(m, 'touch-basket');
  await release(m, true);
  await m.close();
  assert.deepEqual(issues, []);
  console.log('Passed both gate crossings, rotating wheels, flight, postcards, touch controls and two glider launches');
} finally {
  await browser.close();
}
