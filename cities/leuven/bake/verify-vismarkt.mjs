import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { vismarktView, terraceView } from '../../../shared/vismarkt.ts';
import { deliveries } from '../../../web/src/game/deliveries.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-vismarkt'] = process.argv.slice(2);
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
    localStorage.setItem('lb.quality', '"medium"');
  });
  const { x, z, yaw } = touch ? vismarktView : terraceView;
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
  });
  await page.waitForFunction(
    () =>
      window.scene?.getObjectByName('Vismarkt')?.visible &&
      window.scene.getObjectByName('District trees')?.count > 0 &&
      window.scene.getObjectByName('Vismarkt · Bakfiets')?.visible,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

const follow = 'Follow route (Z)',
  deliver = 'Deliver bread (E)',
  start = 'Start bread run (E)';
const orderState = (p, index) =>
  p.waitForFunction((index) => {
    const bike = window.scene.getObjectByName('Vismarkt · Bakfiets');
    return (
      bike.children.filter((o) => o.name === 'Broodzak' && o.visible).length === 3 - index &&
      [1, 2, 3].every(
        (n) =>
          window.scene.getObjectByName('Vismarkt · Customer ' + n)?.visible &&
          window.scene.getObjectByName('Bread order ' + n).visible === n <= index,
      ) &&
      !window.scene.getObjectByName('Leuven · city bike')?.visible
    );
  }, index);
const press = (p, key) => p.keyboard.press(key);
async function paused(p, index) {
  await button(p, follow).waitFor();
  await orderState(p, index);
  const remaining = ['3 bags left', '2 bags left', '1 bag left', 'All delivered'][index];
  assert.equal(await p.locator('.street-head span').textContent(), 'Assist paused · ' + remaining);
  const pin = await p.locator('.roam-marker').textContent();
  assert.ok(pin.startsWith((index === 3 ? 'Return bike · ' : 'Next · ') + deliveries[index].target.name), pin);
}
try {
  const p = await setup();
  await press(p, 'v');
  await shot(p, 'terrace');
  await press(p, 'm');
  await button(p, 'Bakery delivery · Vismarkt').click();
  await button(p, start).waitFor();
  await shot(p, 'bakery');
  await press(p, 'v');
  await press(p, 'e');
  await button(p, follow).waitFor();
  await orderState(p, 0);
  await shot(p, 'bike');
  const [x, , z] = await position(p);
  await p.keyboard.down('w');
  await p.waitForFunction(
    ([x, z]) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 2.7,
    [x, z],
  );
  await p.keyboard.up('w');
  assert.ok(
    await p.evaluate(
      () => window.scene.getObjectByName('Vismarkt · Bakfiets').getObjectByName('Voorwiel').rotation.x > 0,
    ),
  );
  for (const [i, name] of ['De Optimist', 'Vissersstraat', 'School gate', 'ZOUT Bakery'].entries()) {
    await button(p, follow).waitFor();
    assert.ok((await p.locator('.roam-marker').textContent()).includes(name));
    await press(p, 'z');
    await button(p, 'Pause ride (Z)').waitFor();
    if (!i) {
      await p.waitForTimeout(3050);
      await shot(p, 'delivery');
    }
    if (i < 2) {
      // Take over by pedalling, then by pausing explicitly on the second leg.
      if (!i) await p.keyboard.down('w');
      else await press(p, 'z');
      await paused(p, i);
      if (!i) await p.keyboard.up('w');
      await press(p, 'z');
      await button(p, 'Pause ride (Z)').waitFor();
      await button(p, deliver).waitFor();
      await button(p, 'Pause ride (Z)').waitFor({ state: 'hidden' });
      await shot(p, 'stop-' + i);
    } else {
      // Finish the final customer and bakery approaches by pedalling.
      await p.waitForFunction(({ target, distance }) => {
        const q = window.lb.U.uTorch.value;
        return Math.hypot(target.x - q.x, target.z - q.z) < distance;
      }, { target: deliveries[i].target, distance: i === 2 ? 17 : 10 });
      await press(p, 'z');
      await paused(p, i);
      await shot(p, 'paused-' + i);
      await p.keyboard.down('w');
      await button(p, i === 2 ? deliver : 'Return bike (E)').waitFor();
      await p.keyboard.up('w');
      await orderState(p, i);
    }
    await press(p, 'e');
    if (i < 3) await orderState(p, i + 1);
  }
  await button(p, 'Ride again (Z)').waitFor();
  assert.equal(await p.locator('.street-head span').textContent(), 'All 3 orders delivered!');
  await shot(p, 'finish');
  await press(p, 'z');
  await orderState(p, 0);
  await press(p, 'z');
  await button(p, 'Pause ride (Z)').waitFor();
  await p.keyboard.down('ArrowLeft');
  await button(p, follow).waitFor();
  await p.keyboard.up('ArrowLeft');
  await press(p, 'c');
  await button(p, start).waitFor();
  await p.waitForFunction(
    () =>
      !window.scene.getObjectByName('Bread delivery').visible &&
      !window.scene.getObjectByName('Vismarkt · Customer 1').visible,
  );
  await press(p, 'm');
  await p.locator('.roam-places').getByRole('button', { name: 'Grote Markt', exact: true }).click();
  await p.waitForFunction(() => !window.scene.getObjectByName('Vismarkt').visible);
  console.log('Desktop', await p.evaluate(() => window.lb.e.diag()));
  await p.close();
  const touch = await setup(true);
  await button(touch, start).tap();
  await orderState(touch, 0);
  await shot(touch, 'touch');
  await button(touch, follow).tap();
  await button(touch, deliver).waitFor();
  await button(touch, 'Pause ride (Z)').waitFor({ state: 'hidden' });
  await shot(touch, 'handoff');
  await button(touch, deliver).tap();
  await orderState(touch, 1);
  await touch.setViewportSize({ width: 844, height: 390 });
  await button(touch, follow).tap();
  await button(touch, 'Pause ride (Z)').tap();
  await paused(touch, 1);
  await shot(touch, 'landscape');
  await button(touch, 'Dismount').tap();
  await touch.waitForFunction(() => !window.scene.getObjectByName('Bread delivery').visible);
  console.log('Touch', await touch.evaluate(() => window.lb.e.diag()));
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
