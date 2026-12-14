import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { stops, stationDoor, heverleeDoor, localRail } from '../../../shared/spoorlijn.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-spoorlijn'] = process.argv.slice(2);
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
  const { x, z, yaw } = touch ? heverleeDoor : stationDoor;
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
    () => window.scene?.getObjectByName('Leuven – Heverlee')?.getObjectByName('Gewelf')?.count === 25,
  );
  return page;
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
const position = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
async function shot(p, name) {
  await p.waitForTimeout(475);
  console.log(name, await position(p), await p.locator('.street-head').innerText());
  await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 });
}

async function near(p, point) {
  await p.waitForFunction(({ x, z }) => {
    const loc = window.lb.U.uTorch.value;
    return Math.hypot(x - loc.x, z - loc.z) < 0.15;
  }, point);
}

const full = process.argv.includes('--full');
async function key(p, k, label) {
  if (label) await button(p, label).waitFor();
  await p.keyboard.press(k);
  await p.waitForTimeout(170);
}
async function drag(p, dx, dy) {
  await p.mouse.move(712, 384);
  await p.mouse.down();
  await p.mouse.move(712 + dx, 384 + dy, { steps: 5 });
  await p.mouse.up();
}
try {
  const p = await setup();
  await shot(p, 'hall');
  await key(p, 'e', 'Platform 1 (E)');
  await shot(p, 'platform');
  const hourHand = () =>
    p.evaluate(() => window.scene.getObjectByName('Leuven · station').getObjectByName('Uurwijzer').rotation.z);
  const day = await hourHand();
  await key(p, 'l');
  await key(p, 'l');
  await p.waitForFunction(() => window.lb.U.uHour.value === 0);
  await shot(p, 'night');
  assert.notEqual(await hourHand(), day);
  await key(p, 'l');
  await key(p, 'l');
  await p.locator('.roam-options>summary').click();
  await p.getByLabel('Resolution').selectOption('mini');
  await p.waitForFunction(() => window.lb.e.post.w * window.lb.e.post.h < 630000);
  assert.equal(await p.evaluate(() => window.scene.getObjectByName('Gewelf').count), 25);
  assert.equal(await p.evaluate(() => window.scene.getObjectByName('Coach 2').getObjectByName('Zetel').count), 56);
  await p.getByLabel('Resolution').selectOption('medium');
  await p.locator('.roam-options>summary').click();
  assert.ok(Math.abs(localRail(0, { x: (await position(p))[0], z: (await position(p))[2] }).u + 53) < 0.02);
  await p.keyboard.down('w');
  await p.waitForTimeout(1940);
  await p.keyboard.up('w');
  await shot(p, 'cab');
  await key(p, 'e', 'Ride to Heverlee (E)');
  await shot(p, 'window');
  await drag(p, -270, 6);
  await shot(p, 'saloon');
  await key(p, 'f', 'Walk aisle (F)');
  await p.keyboard.down('w');
  await p.waitForTimeout(740);
  await p.keyboard.up('w');
  await shot(p, 'aisle');
  const dx = await p.evaluate(() => {
    const car = window.scene.getObjectByName('Coach 2');
    return car.worldToLocal(window.camera.position.clone()).x;
  });
  assert.ok(dx > 0.43 && dx < 2.8);
  await key(p, 'f', 'Window seat (F)');
  await key(p, 'v', 'Outside view');
  await shot(p, 'outside');
  await key(p, 'v', 'Front view');
  await shot(p, 'front');
  await p.waitForTimeout(5000);
  await shot(p, 'departure');
  if (full) {
    const byZ = async (target, name) => {
      await p.waitForFunction((z) => window.lb.U.uTorch.value.z > z, target);
      await shot(p, name);
    };
    await byZ(95, 'yard');
    await key(p, 'v', 'Window seat');
    await byZ(293, 'city');
    await key(p, 'v', 'Outside view');
    await byZ(450, 'curve');
    await key(p, 'v', 'Front view');
    await byZ(688, 'tienses');
    await byZ(895, 'tivoli');
    await byZ(1170, 'catenary');
    await byZ(1388, 'norbert');
    await byZ(1500, 'cutting');
    const untilX = async (target) =>
      p.waitForFunction((x) => window.lb.U.uTorch.value.x < x, target, { timeout: 85000 });
    await untilX(819);
    assert.ok(await p.evaluate(() => window.scene.getObjectByName('Counter train').visible));
    await shot(p, 'passing');
    await untilX(600);
    await key(p, 'v', 'Window seat');
    await shot(p, 'countryside');
    await untilX(367);
    await key(p, 'v', 'Outside view');
    await shot(p, 'embankment');
    await untilX(-30);
    await key(p, 'v', 'Front view');
    await shot(p, 'town');
    await untilX(-300);
  } else await key(p, 'z', 'Next station (Z)');
  await shot(p, 'approach');
  await button(p, 'Step off (E)').waitFor();
  await shot(p, 'arrival');
  await key(p, 'e');
  await shot(p, 'heverlee');
  await key(p, 'z', 'Naamsesteenweg (Z)');
  await near(p, heverleeDoor);
  await shot(p, 'station');
  await p.locator('.explore').click();
  await button(p, 'Train · Leuven to Heverlee').click();
  await near(p, stationDoor);
  await button(p, 'Platform 1 (E)').waitFor();
  await p.close();
  const mobile = await setup(true);
  await button(mobile, 'Platform 2 (E)').tap();
  await shot(mobile, 'portrait');
  await button(mobile, 'Ride to Leuven (E)').tap();
  await shot(mobile, 'seat');
  await button(mobile, 'Walk aisle (F)').tap();
  await shot(mobile, 'walking');
  await button(mobile, 'Window seat (F)').tap();
  await mobile.setViewportSize({ width: 844, height: 390 });
  await button(mobile, 'Outside view').tap();
  await shot(mobile, 'reverse');
  await button(mobile, 'Next station (Z)').tap();
  await button(mobile, 'Step off (E)').waitFor();
  await shot(mobile, 'home');
  await button(mobile, 'Step off (E)').tap();
  await button(mobile, 'Martelarenplein (Z)').tap();
  await near(mobile, stops[0].exit);
  await mobile.close();
  assert.deepEqual(issues, []);
  console.log('Leuven to Heverlee, three train views and touch return passed');
} finally {
  await browser.close();
}
