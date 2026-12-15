import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const [base = 'http://localhost:5173', out = 'shots/plein/ride'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const errors = [];
const pos = (p) => p.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
const travel = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
async function snap(p, name) {
  await p.waitForFunction(() => window.lb.e.city.pending === 0);
  await p.waitForTimeout(500);
  await p.screenshot({ path: join(out, name + '.jpg'), quality: 93 });
}
const button = (p, name) => p.getByRole('button', { name, exact: true });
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
  await p.goto(base + '/?roam=979,-127,2.04', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.evaluate(() => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      window.squareTest = scene;
      return render.call(this, scene, cam, ...args);
    };
  });
  await p.waitForFunction(
    () =>
      window.squareTest?.getObjectByName('Martelarenplein · Boog')?.count > 10 &&
      window.squareTest.getObjectByName('Terrace guest')?.children.length,
  );
  return p;
}
async function cycling(p) {
  await p.waitForSelector('.street-head span:text("Cycling")');
  await p.waitForFunction(
    () => window.squareTest.getObjectByName('Leuven · city bike').visible && window.squareTest.getObjectByName('Kader'),
  );
  return pos(p);
}
let p;
try {
  p = await open(false);
  await snap(p, 'terraces');
  const walkers = () =>
    p.evaluate(() =>
      window.squareTest.children.filter((o) => o.name === 'walking').map((o) => [o.uuid, ...o.position.toArray()]),
    );
  const before = await walkers();
  await p.waitForTimeout(950);
  const moving = (await walkers()).filter(([id, x, y, z]) =>
    before.some(([other, a, b, c]) => id === other && Math.hypot(x - a, z - c) > 0.3),
  );
  assert.ok(moving.length >= 5, 'Pedestrians crossing the square');
  await p.keyboard.press('m');
  await button(p, 'Cycle from the station').click();
  const start = await cycling(p);
  assert.ok(travel(start, [988, 0, -146]) < 1.5);
  await p.keyboard.down('w');
  await p.waitForFunction((x) => window.lb.U.uTorch.value.x < x - 11, start[0]);
  await p.keyboard.press('Space');
  await snap(p, 'bondgenotenlaan');
  await p.keyboard.down('Shift');
  await p.waitForFunction((x) => window.lb.U.uTorch.value.x < x - 47, start[0]);
  await p.keyboard.up('Shift');
  await p.keyboard.up('w');
  const to = await pos(p);
  await p.keyboard.down('s');
  await p.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
  await p.keyboard.up('s');
  const stop = await pos(p);
  assert.ok(travel(stop, to) < 9);
  await p.keyboard.press('v');
  await p.mouse.move(640, 350);
  await p.mouse.down();
  await p.mouse.move(640, 517);
  await p.mouse.up();
  await snap(p, 'handlebars');
  assert.ok(travel(stop, await pos(p)) < 0.1);
  await p.keyboard.press('c');
  await p.waitForSelector('.street-head span:text("Free roam")');
  await button(p, 'Remount bike (C)').waitFor();
  const parked = await p.evaluate(() => window.squareTest.getObjectByName('Leuven · city bike').position.toArray());
  assert.ok(travel(parked, stop) < 0.05);
  await p.keyboard.press('c');
  assert.ok(travel(await cycling(p), stop) < 0.05);
  await p.keyboard.press('m');
  await button(p, 'Station Leuven').click();
  await p.waitForSelector('.street-head span:text("Free roam")');
  await snap(p, 'station');
  await p.keyboard.press('m');
  await button(p, 'Martelarenplein').click();
  await p.keyboard.down('w');
  await p.getByText('Take a seat (E)', { exact: true }).waitFor({ timeout: 15000 });
  await p.keyboard.up('w');
  await p.keyboard.press('e');
  await p.getByText('Stand up (E)', { exact: true }).waitFor();
  await snap(p, 'seat');
  await p.keyboard.press('e');
  await p.waitForSelector('.street-head span:text("Free roam")');
  await p.keyboard.press('l');
  await p.keyboard.press('l');
  await p.waitForFunction(() => window.lb.U.uHour.value === 0);
  await snap(p, 'night');
  console.log(
    'Desktop',
    moving.length,
    'walkers,',
    Math.round(travel(start, stop)),
    'm, both cameras, bell, dismount, station and café passed.',
  );
  await p.close();
  p = await open(true);
  await p.locator('.explore').tap();
  await button(p, 'Ride a bike here').tap();
  const origin = await cycling(p);
  const pad = await p.locator('.street-pad').boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const x = pad.x + pad.width / 2,
    y = pad.y + pad.height / 2;
  const touch = async (type, dx = 0, dy = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }] });
  await touch('touchStart');
  await touch('touchMove', 8, -37);
  await p.waitForFunction(([x, , z]) => {
    const a = window.lb.U.uTorch.value;
    return Math.hypot(a.x - x, a.z - z) > 3;
  }, origin);
  await touch('touchMove', 0, 36);
  await p.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
  await touch('touchEnd');
  await button(p, 'Bell').tap();
  await snap(p, 'touch');
  await p.setViewportSize({ width: 844, height: 390 });
  await snap(p, 'landscape');
  await button(p, 'Dismount').tap();
  await p.waitForSelector('.street-head span:text("Free roam")');
  await button(p, 'Remount bike (C)').tap();
  await cycling(p);
  assert.deepEqual(errors, []);
  console.log('Touch ride, steering, braking, bell and dismount passed.');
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
