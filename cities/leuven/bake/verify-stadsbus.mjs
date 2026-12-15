import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-stadsbus'] = process.argv.slice(2);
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
  await page.goto(origin + '/?roam=1013,-142,-1.34' + (touch ? '' : '&bus=1'), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
    window.vehicle = () => window.scene?.getObjectByName('Passengers')?.parent;
  });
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
async function inspect(p, inside = true) {
  await button(p, inside ? 'Outside view' : 'Window seat').waitFor();
  await p.waitForFunction(() => window.vehicle()?.getObjectByName('Chauffeur')?.children.length);
  const a = await p.evaluate(() => {
    const vehicle = window.vehicle();
    return {
      riders: vehicle.getObjectsByProperty('name', 'Reiziger').length,
      local: vehicle.worldToLocal(window.camera.position.clone()).toArray(),
      display: vehicle.getObjectByName('Volgende halte').material.map.version,
      exterior: vehicle.getObjectByName('Carrosserie')?.visible,
    };
  });
  assert.equal(a.riders, 5);
  assert.ok(a.display > 0 && a.exterior);
  if (inside) {
    assert.ok(
      Math.abs(a.local[0]) < 0.001 && a.local[1] > 1.65 && a.local[1] < 2.1 && a.local[2] < -1.85 && a.local[2] > -3.1,
      JSON.stringify(a),
    );
  } else assert.ok(a.local[2] > 6);
}
async function doors(p) {
  await p.waitForFunction(() => {
    const b = window.vehicle();
    return b && b.getObjectByName('DoorBack').position.z > 0.59 && b.getObjectByName('DoorFront').position.z < -0.59;
  });
}
async function services(p, touch) {
  const activate = (el) => (touch ? el.tap() : el.click());
  await activate(p.locator('.explore'));
  const panel = p.locator('.bus-planner');
  if (!(await p.locator('.bus-planner[open]').count())) await activate(panel.locator('summary'));
  const line = panel.getByLabel('Line and direction');
  const stop = panel.getByLabel('Boarding stop');
  assert.equal(await line.locator('option').count(), 10);
  await line.selectOption({ index: 3 });
  await stop.selectOption({ label: 'Station perron 9' });
  assert.match(await panel.locator('p').textContent(), /OPEK.*Engels Plein/);
  await panel.evaluate((s) => s.scrollIntoView({ block: 'center' }));
  await shot(p, touch ? 'mobile-routes' : 'routes');
  await activate(panel.getByRole('button', { name: 'Board at this stop' }));
  await doors(p);
  await inspect(p);
}
try {
  const p = await setup();
  await p.locator('.street-head span').filter({ hasText: 'Next stop J.Stasstraat' }).waitFor();
  const start = await position(p);
  await inspect(p);
  await shot(p, 'bus-1');
  await p.waitForTimeout(1450);
  assert.ok(distance(start, await position(p)) > 3);
  await p.mouse.move(600, 384);
  await p.mouse.down();
  await p.mouse.move(966, 384, { steps: 6 });
  await p.mouse.up();
  await shot(p, 'plein');
  await p.keyboard.press('v');
  await p.keyboard.press('z');
  await doors(p);
  await inspect(p, false);
  await shot(p, 'bondgenotenlaan');
  assert.match(await p.locator('.street-head').innerText(), /J.STASSTRAAT/i);
  await p.keyboard.press('v');
  await inspect(p);
  await shot(p, 'in-service');
  // Wait for the doors to close and verify the same bus pulls away.
  await p.waitForFunction(() => window.vehicle().getObjectByName('DoorFront').position.z === 0);
  await p.locator('.street-head span').filter({ hasText: 'Next stop Rector' }).waitFor();
  await p.keyboard.press('z');
  await doors(p);
  const rector = await position(p);
  await p.keyboard.press('f');
  await p.locator('.roam-marker').filter({ hasText: 'Grote Markt' }).waitFor();
  assert.ok(distance(rector, await position(p)) > 1.8);
  await shot(p, 'walk');
  await button(p, 'Board bus 1 (E)').waitFor();
  await p.keyboard.press('e');
  await inspect(p);
  await p.keyboard.press('e');
  await services(p, false);
  await p.keyboard.press('z');
  await doors(p);
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await shot(p, 'opek');
  await p.keyboard.press('z');
  await doors(p);
  await p.locator('.street-head span').filter({ hasText: 'Terminus Engels Plein' }).waitFor();
  assert.equal(await button(p, 'Next stop (Z)').count(), 0);
  const end = await position(p);
  await p.keyboard.press('z');
  await shot(p, 'terminus');
  assert.ok(distance(end, await position(p)) < 0.01);
  await p.keyboard.press('e');
  await p.waitForFunction(() => !window.vehicle());
  await p.close();

  const mobile = await setup(true);
  await mobile.locator('.street-head span').filter({ hasText: 'Free roam' }).waitFor();
  await services(mobile, true);
  await button(mobile, 'Next stop (Z)').tap();
  await doors(mobile);
  await shot(mobile, 'mobile-opek');
  await button(mobile, 'Outside view').tap();
  await inspect(mobile, false);
  await button(mobile, 'Window seat').tap();
  await inspect(mobile);
  await button(mobile, 'Walk to Vaartkom (F)').tap();
  await mobile.locator('.roam-marker').filter({ hasText: 'Vaartkom' }).waitFor();
  await shot(mobile, 'mobile-quay');
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.locator('.explore').tap();
  await button(mobile, 'Ride bus 1 from Leuven station').tap();
  await inspect(mobile);
  await shot(mobile, 'mobile-cabin');
  await button(mobile, 'Get off (E)').tap();
  await mobile.waitForFunction(() => !window.vehicle());
  await mobile.close();
  assert.deepEqual(issues, []);
  console.log('Station ride, cabin, doors, walking markers, reboarding, terminus and touch controls passed.');
} finally {
  await browser.close();
}
