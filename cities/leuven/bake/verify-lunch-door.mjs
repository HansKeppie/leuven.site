import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { lunchRoom, lunchDoor } from '../../../shared/lukemieke.ts';

// Use two real connections to the local game. The observer remains outside
// the sensor zone while the other guest enters and waits in the opening.
const [base = 'http://127.0.0.1:8787', out = 'shots/lunch-door'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function guest(side) {
  const page = await browser.newPage({ viewport: { width: 800, height: 580 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.multiplayer', 'on');
  });
  const start = lunchRoom.point(side, 4.24);
  await page.goto(base + '/?roam=' + [start.x, start.z, start.yaw] + '&camera=first&pitch=-0.08');
  await page.waitForSelector('.explore:enabled');
  await page.evaluate(({ x, z, yaw }) => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      const p = window.lb.U.uTorch.value;
      window.d = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
      window.a = scene.getObjectByName('Lukemieke hinge')?.rotation.y;
      return draw.call(this, scene, ...args);
    };
  }, lunchDoor);
  await page.waitForFunction(() => window.a === 0);
  return page;
}
async function move(page, key, target) {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(
      ({ key, target }) => (key === 'w' ? window.d < target : window.d > target),
      { key, target },
      { timeout: 5800 },
    );
  } finally {
    await page.keyboard.up(key);
  }
}
try {
  const [outside, inside] = await Promise.all([guest(0.18), guest(-0.18)]);
  const both = (test) =>
    Promise.all([outside, inside].map((page) => page.waitForFunction(test, undefined, { timeout: 8500 })));
  await both(() => document.body.innerText.includes('2 online'));
  await move(inside, 'w', -0.85);
  await both(() => window.a < -1.56);
  await outside.screenshot({ path: join(out, 'waiting.jpg') });
  await Promise.all([move(outside, 'w', -0.95), move(inside, 's', 3.95)]);
  await both(() => window.a < -1.56);
  await inside.screenshot({ path: join(out, 'crossed.jpg') });
  await move(outside, 's', 3.95);
  await both(() => Math.abs(window.a) < 0.001);
  assert.deepEqual(errors, []);
  console.log('Both players saw the door open, hold for the second guest and close after both left.');
} finally {
  await browser.close();
}
