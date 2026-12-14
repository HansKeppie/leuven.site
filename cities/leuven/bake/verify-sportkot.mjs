import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { hart, hartPoint } from '../../../shared/heiligHart.ts';
import { arenaLap, hartLap, sportkotLap } from '../tests/sportkotLap.ts';
import { oval as sportkot } from '../../../shared/sportkot.ts';
import { arena, arenaFrame, arenaPoint } from '../../../shared/roelants.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-sportkot'] = process.argv.slice(2);
const kessel = process.argv[4] === 'roelants';
const school = process.argv[4] === 'heilig-hart';
const inner = process.argv[5] === 'inner';
const oval = school ? hart : kessel ? arena : sportkot;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|HeiligHart unavailable|Sportpleinpark unavailable/i.test(m.text()))
      errors.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const lap = school
    ? hartLap(hart.lane / 2)
    : kessel
      ? arenaLap((inner ? 0.5 : arena.lanes - 0.5) * arena.lane)
      : sportkotLap(oval.lane / 2);
  const start = lap.at(0);
  const angle = -Math.PI / 2 - oval.yaw;
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.goto(origin + '/?roam=' + [start.x, start.z, angle].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.waitForTimeout(800);
  await shot('straight');

  // Run down the middle of the selected lane with the normal run and look controls.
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
  const limit = Date.now() + 125000;
  const bends = school ? [79, lap.length / 2 + 79] : kessel ? [63, lap.length / 2 + 63] : [48, 251];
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
    if (capture < 2 && progress > bends[capture]) {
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
  if (school) {
    // Walk under the roof, exiting onto the inside edge of the bend.
    const from = hartPoint(16, 0);
    await page.goto(origin + '/?roam=' + [from.x, from.z, angle].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head strong:text("Heilig Hartinstituut")');
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.waitForTimeout(720);
    await shot('canopy');
    const until = Date.now() + 42000;
    let q = await position(),
      distance = 0,
      inside = false;
    await page.keyboard.down('w');
    while (distance < 69 && Date.now() < until) {
      await page.waitForTimeout(80);
      q = await position();
      distance = Math.hypot(q.x - from.x, q.z - from.z);
      if (distance > 17 && !inside) {
        inside = true;
        await shot('court');
      }
    }
    await page.keyboard.up('w');
    const end = hartPoint(85, 0);
    assert.ok(Math.hypot(q.x - end.x, q.z - end.z) < 0.65, JSON.stringify(q));
    await shot('exit');
    console.log('Covered court', distance.toFixed(2), 'm');
  }
  if (kessel && !inner) {
    // Look down the finish line at walking speed, then run the east strip.
    for (const [name, u, v, metres] of [
      ['finish', arenaFrame.straight - 5, arena.radius + 3.5 * arena.lane, 9],
      ['strip', arena.strip.start + 1.5, arena.strip.base + 4.5 * arena.lane, 110],
    ]) {
      const from = arenaPoint(u, v);
      await page.goto(origin + '/?roam=' + [from.x, from.z, angle].join(','), { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.street-head span:text("Free roam")');
      await page.waitForFunction(() => window.lb.e.city.pending === 0);
      await page.waitForTimeout(600);
      await shot(name);
      const forward = () => position().then((q) => (q.x - from.x) * arenaFrame.c + (q.z - from.z) * arenaFrame.s);
      if (name === 'strip') await page.keyboard.down('Shift');
      await page.keyboard.down('w');
      const until = Date.now() + 35000;
      let next = 3;
      while ((await forward()) < metres && Date.now() < until) {
        if (name === 'finish' && (await forward()) >= next && next <= 6) {
          await shot('line-' + next);
          next++;
        }
        await page.waitForTimeout(45);
      }
      await page.keyboard.up('w');
      await page.keyboard.up('Shift');
      assert.ok((await forward()) >= metres, name + ' obstructed');
      console.log(name, 'passed', metres, 'm');
    }
  }
  await page.keyboard.press('h');
  // Inspect the joins in the same scene from directly over the infield.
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
    { ...oval, altitude: school ? 190 : kessel ? 193 : 166 },
  );
  await page.waitForTimeout(450);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
