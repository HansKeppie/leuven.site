import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { sportkotLap } from '../tests/sportkotLap.ts';
import { oval } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-sportkot'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const lap = sportkotLap(oval.lane / 2);
  const start = lap.at(0);
  const angle = -Math.PI / 2 - oval.yaw;
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.goto(origin + '/?roam=' + [start.x, start.z, angle].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(800);
  await shot('straight');

  // Follow the centre of lane one using only the ordinary run and look controls.
  const position = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  let yaw = angle,
    cursor = 900,
    progress = 0,
    error = 0;
  let previous = await position();
  await page.mouse.move(cursor, 420);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  const limit = Date.now() + 105000;
  let capture = 0;
  while (progress < lap.length && Date.now() < limit) {
    const p = await position();
    const { distance, at } = lap.nearest(p);
    error = Math.max(error, distance);
    assert.ok(distance < oval.lane / 2, JSON.stringify({ p, at, distance }));
    progress += Math.hypot(p.x - previous.x, p.z - previous.z);
    previous = p;
    const target = lap.at((at + 2.6) % lap.length);
    const delta = Math.atan2(p.x - target.x, p.z - target.z) - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    yaw += turn;
    if (cursor < 200) {
      await page.mouse.up();
      cursor = 1000;
      await page.mouse.move(cursor, 420);
      await page.mouse.down();
    }
    cursor -= turn / 0.004;
    await page.mouse.move(cursor, 420);
    if (capture < 2 && progress > [48, 251][capture]) {
      await shot('bend-' + ++capture);
      console.log('Passed bend', capture, progress.toFixed(1));
    }
    await page.waitForTimeout(45);
  }
  await page.mouse.up();
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert.ok(progress >= lap.length, 'Stopped after ' + progress.toFixed(2) + ' m');
  assert.ok(lap.nearest(await position()).distance < oval.lane / 2);
  assert.ok(Math.hypot(previous.x - start.x, previous.z - start.z) < 1.5);
  console.log('Lap', progress.toFixed(2), 'm, maximum deviation', error.toFixed(2), 'm');
  await page.keyboard.press('h');
  // Inspect the joins in the same scene from directly over the infield.
  await page.evaluate(({ x, z, yaw }) => {
    const post = window.lb.e.post,
      render = post.render;
    post.render = function (scene, cam, ...args) {
      const overhead = cam.clone();
      overhead.position.set(x, 166, z);
      overhead.up.set(Math.sin(yaw), 0, -Math.cos(yaw));
      overhead.lookAt(x, 24, z);
      overhead.updateMatrixWorld(true);
      return render.call(this, scene, overhead, ...args);
    };
  }, oval);
  await page.waitForTimeout(450);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
