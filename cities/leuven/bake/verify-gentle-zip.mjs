import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { zipDuration, zipFinish } from '../../../web/src/game/zipMotion.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-gentle-zip'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1060, height: 685 } });
page.on('pageerror', (err) => errors.push(err.message));
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
  });
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    window.track = [];
    post.render = function (scene, cam, ...args) {
      const { x, y, z } = U.uTorch.value;
      const flying = document.querySelector('.street-head span')?.textContent?.startsWith('Zipline');
      const boom = cam.position.clone().sub({ x, y, z }).applyQuaternion(cam.quaternion.clone().invert());
      window.track.push({ time: e.time, x, z, flying, yaw: cam.rotation.y, boom: boom.z });
      return render.call(this, scene, cam, ...args);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const mode of ['full', 'reduced']) {
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    await page.getByLabel('Travel motion').selectOption(mode);
    await settings.click();
    await button('Explore').click();
    await page.evaluate(() => {
      window.track = [];
    });
    await button('Zipline').click();
    await page.waitForFunction(() => window.track.at(-1)?.flying);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => window.track.at(-1).time - window.track.find((t) => t.flying).time > 0.42);
    await page.keyboard.up('ArrowLeft');
    await page.waitForFunction(() => window.track.at(-1).time - window.track.find((t) => t.flying).time > 5);
    await page.screenshot({ path: join(out, mode + '-approach.jpg'), quality: 85 });
    await page.keyboard.down('w');
    await page.waitForFunction(() => !window.track.at(-1)?.flying);
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.track.at(-1).x - x, window.track.at(-1).z - z) > 1.25,
      zipFinish,
      { timeout: 5000 },
    );
    await page.keyboard.up('w');
    await page.screenshot({ path: join(out, mode + '-walk.jpg'), quality: 85 });
    const rows = await page.evaluate(() => window.track);
    const start = rows.findIndex((t) => t.flying);
    const stop = rows.findIndex((t, i) => i > start && !t.flying);
    const duration = rows[stop].time - rows[start].time;
    const flight = rows.slice(start, stop);
    const turn = Math.max(
      ...flight.slice(1).map((t, i) => Math.abs(t.yaw - flight[i].yaw) / (t.time - flight[i].time)),
    );
    const jump = Math.abs(rows[stop].boom - rows[stop - 1].boom);
    const landing = Math.hypot(rows[stop].x - zipFinish.x, rows[stop].z - zipFinish.z);
    const walk = Math.hypot(rows[stop + 1].x - zipFinish.x, rows[stop + 1].z - zipFinish.z);
    console.log({ mode, duration, turn, jump, landing, walk });
    assert.ok(Math.abs(duration - zipDuration) < 0.11);
    assert.ok(landing < 0.01 && walk > 0);
    assert.ok(mode === 'full' ? turn > 1.5 : turn > 0.5 && turn < 1.1);
    assert.ok(mode === 'full' ? jump > 1 : jump < 0.04);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
