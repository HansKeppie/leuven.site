import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { finseLoop, trailWidth } from '../../../shared/finse.ts';
import { Path } from '../../../web/src/game/routes.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-finse'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|texture image units|too many textures/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const lap = new Path(finseLoop);
  const start = lap.at(0);
  const angle = Math.atan2(start.x - lap.at(4).x, start.z - lap.at(4).z);
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.goto(origin + '/?roam=' + [start.x, start.z, angle].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(800);
  await page.waitForSelector('.street-head strong:text("Finse Piste")');
  await shot('fork');

  // Run down the middle of the woodchip path with the normal run and look controls.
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
  const limit = Date.now() + 350000;
  const checks = [
    [90, 'arena'],
    [197, 'grove'],
    [266, 'north'],
    [415, 'track'],
    [487, 'approach'],
    [563, 'courts'],
    [636, 'chapel'],
    [698, 'riverside'],
    [849, 'bank'],
    [978, 'rugby'],
  ];
  let last = 0;
  let capture = 0;
  while (last < lap.length - 0.55 && Date.now() < limit) {
    const p = await position();
    const { distance, at } = lap.nearest(p);
    error = Math.max(error, distance);
    assert.ok(distance < trailWidth / 2, JSON.stringify({ p, at, distance }));
    if (at < lap.length && at > last && at - last < 8) last = at;
    if (last > lap.length - 3 && at < 2) last = lap.length;
    progress += Math.hypot(p.x - previous.x, p.z - previous.z);
    previous = p;
    const target = lap.at((at + 1.65) % lap.length);
    const delta = Math.atan2(p.x - target.x, p.z - target.z) - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    yaw += turn;
    if (cursor < 400 || cursor > 1040) {
      await page.mouse.up();
      cursor = 720;
      await page.mouse.move(cursor, 420);
      await page.mouse.down();
    }
    cursor -= turn / 0.004;
    await page.mouse.move(cursor, 420);
    if (capture < checks.length && last > checks[capture][0]) {
      const [, label] = checks[capture++];
      await shot(label);
      console.log(label, last.toFixed(1), 'm', 'deviation', error.toFixed(2));
    }
    await page.waitForTimeout(20);
  }
  await page.mouse.up();
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert.equal(capture, checks.length);
  assert.ok(last >= lap.length - 0.55, 'Stopped after ' + progress.toFixed(2) + ' m');
  const end = await position();
  assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 1.5);
  await page.waitForSelector('.street-head strong:text("Finse Piste")');
  await shot('return');
  console.log('Lap', progress.toFixed(2), 'm, maximum deviation', error.toFixed(2), 'm');
  await page.keyboard.press('h');
  // Inspect the joins in the same scene from directly over the campus.
  await page.evaluate(
    ({ x, z, yaw, altitude }) => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, cam, ...args) {
        const overhead = cam.clone();
        overhead.position.set(x, altitude, z);
        overhead.up.set(Math.sin(yaw), 0, -Math.cos(yaw));
        overhead.lookAt(x, 24, z);
        overhead.updateMatrixWorld(true);
        return render.call(this, scene, overhead, ...args);
      };
    },
    { x: -700, z: 1330, yaw: 0, altitude: 337 },
  );
  await page.waitForTimeout(450);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
