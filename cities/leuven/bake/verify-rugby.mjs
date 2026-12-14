import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tennisRide, tennisPoint, rugbyPoint, clayRows } from '../../../shared/southernGrounds.ts';
import { sportkotPoint } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-rugby'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Sportpleinpark unavailable|Rugby unavailable/i.test(m.text()))
      errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  const delta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  async function position() {
    return await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const d = window.lb.U.uTorchDir.value;
      return { x, z, yaw: Math.atan2(-d.x, -d.z) };
    });
  }
  async function brake() {
    await page.keyboard.up('w');
    await page.keyboard.down('s');
    await page.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
    await page.keyboard.up('s');
  }
  async function aim(yaw) {
    // Use short drags so the bicycle fork has time to catch up with the pointer.
    for (let i = 0; i < 60; i++) {
      const p = await position();
      const turn = delta(yaw - p.yaw);
      if (Math.abs(turn) < 0.014) return;
      await page.mouse.move(640, 380);
      await page.mouse.down();
      await page.mouse.move(640 - Math.min(0.1, Math.max(-0.1, turn)) / 0.004, 380);
      await page.mouse.up();
      await page.waitForTimeout(41);
    }
    throw Error('Could not steer to ' + yaw + ' at ' + JSON.stringify(await position()));
  }

  const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
  const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  async function arrive(start, end) {
    const yaw = bearing(start, end);
    await page.goto(origin + '/?roam=' + [start.x, start.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.posts = scene.getObjectByName('Rugbyveld Sportkot');
        window.courts = scene.getObjectByName('Tennis Sportkot');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.posts?.visible &&
        window.posts.getObjectByName('Rugbydoel')?.count === 2 &&
        window.courts?.visible &&
        window.courts.getObjectByName('Tennisnet')?.count === 3 &&
        window.lb.e.city.pending === 0,
    );
    await page.waitForTimeout(620);
  }
  const route = tennisRide.map(([u, v]) => tennisPoint(u, v));
  await arrive(route[0], route[1]);
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Cycling")');
  await shot('start');
  // Brake at both corners, steering along the edge beside the three gates.
  let length = 0;
  for (const [i, target] of route.slice(1).entries()) {
    const start = await position();
    await aim(bearing(start, target));
    const deadline = Date.now() + 24000;
    await page.keyboard.down('w');
    let p = start;
    while (distance(p, target) > 2.47 && Date.now() < deadline) {
      await page.waitForTimeout(30);
      p = await position();
      assert.ok(distance(start, p) < distance(start, target) + 1, JSON.stringify({ p, target, i }));
    }
    await brake();
    p = await position();
    console.log('corner', i, p.x.toFixed(2), p.z.toFixed(2), 'deviation', distance(p, target).toFixed(2));
    assert.ok(distance(p, target) < 1.86, JSON.stringify({ target, p }));
    length += distance(start, p);
    await shot('corner-' + i);
  }
  await page.keyboard.press('c');
  await page.waitForSelector('.street-head span:text("Free roam")');
  console.log('Cycled', length.toFixed(1), 'm');
  await arrive(rugbyPoint(6, 40.5), rugbyPoint(0, -45.35));
  await page.waitForSelector('.street-head strong:text("Rugbyveld")');
  await shot('halls');
  await arrive(rugbyPoint(7, -32.2), rugbyPoint(0, -45.35));
  await shot('uprights');
  async function walk(target) {
    const deadline = Date.now() + 16500;
    await page.keyboard.down('w');
    while (distance(await position(), target) > 0.15 && Date.now() < deadline) await page.waitForTimeout(30);
    await page.keyboard.up('w');
    const end = await position();
    assert.ok(distance(end, target) < 0.54, JSON.stringify({ target, end }));
  }
  await arrive(rugbyPoint(0, -38), rugbyPoint(0, -49));
  await walk(rugbyPoint(0, -49));
  await shot('between');
  for (const [i, v] of clayRows.entries()) {
    await arrive(tennisPoint(20.3 - 0.1 * v, v), tennisPoint(10, v));
    await walk(tennisPoint(10, v));
    await page.waitForSelector('.street-head strong:text("Tennis")');
    await shot('court-' + i);
    console.log('gate', i);
  }
  await page.evaluate(() => {
    window.name = 'small';
  });
  await arrive(sportkotPoint(-13, 39.6), tennisPoint(0, 0));
  await shot('opposite');

  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 165, z);
        o.up.set(0.487, 0, -0.873);
        o.lookAt(x, 23, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    tennisPoint(39, 31),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
