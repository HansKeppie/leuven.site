import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:5173', out = 'shots/station-traffic'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 990, height: 685 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  await page.goto(origin + '/?roam=985,-160,-2.25', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")', { timeout: 45000 });
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.squareScene = scene;
      return draw.call(this, scene, ...args);
    };
  });
  await page.waitForFunction(() => window.squareScene?.getObjectByName('driving'));
  const samples = await page.evaluate(() => {
    const engine = window.lb.e,
      now = performance.now(),
      tracks = {};
    engine.manual = true;
    // The engine's recorder advances real game time even on slower GPUs.
    for (let frame = 0; frame < 360; frame++) {
      engine.frame(0.1, now + frame * 100);
      for (const actor of window.squareScene.children) {
        if (actor.name !== 'driving') continue;
        const x = actor.position.x - 996.05,
          z = actor.position.z + 151.19;
        const east = x * 0.968 - z * 0.251,
          south = x * 0.251 + z * 0.968;
        if (Math.abs(east) > 40 || Math.abs(south) > 40) continue;
        (tracks[actor.uuid] ??= []).push({ frame, east, south, yaw: actor.rotation.y, visible: actor.visible });
      }
    }
    engine.manual = false;
    return Object.values(tracks);
  });
  const gates = {
    avenue: ({ east, south }) => east < -16 && Math.abs(south) < 3,
    north: ({ east, south }) => south < -16 && Math.abs(east) < 3,
    south: ({ east, south }) => south > 16 && Math.abs(east) < 3,
  };
  for (const [from, to] of [
    ['avenue', 'south'],
    ['south', 'avenue'],
    ['north', 'south'],
  ]) {
    const crossing = samples.find(
      (t) => gates[from](t[0]) && t.some(gates[to]) && t.some((v) => v.visible && Math.hypot(v.east, v.south) < 6),
    );
    assert.ok(crossing, 'No continuous vehicle from ' + from + ' to ' + to);
    for (let i = 1; i < crossing.length; i++) {
      const a = crossing[i - 1],
        b = crossing[i];
      assert.equal(a.frame + 1, b.frame);
      assert.ok(Math.hypot(a.east - b.east, a.south - b.south) < 0.95);
      assert.ok(Math.abs(a.yaw - b.yaw) < 0.12);
      assert.ok(Math.abs(a.east) < 3.6 || (a.east < 0 && Math.abs(a.south) < 3.6));
    }
    console.log(from, '→', to, crossing.length, 'continuous frames');
  }
  await page.screenshot({ path: join(out, 'station.jpg') });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
