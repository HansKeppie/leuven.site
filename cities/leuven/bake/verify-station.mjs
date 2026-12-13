import {streetReview,position} from './roam-review.mjs';
// Check that the station doors are open for a free-roam visitor.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
const [base = 'http://localhost:8787', out = '/tmp/leuven-station'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
  const errors = [];
  let player;
  page.on('console', (msg) => {
    if (/Shader Error|WebGL: INVALID|THREE.WebGLProgram/i.test(msg.text())) errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  const until = async (test) => {
    const end = Date.now() + 15000;
    while (!(player=await position(page)) || !test()) {
      assert.ok(Date.now() < end, String(test));
      await page.waitForTimeout(70);
    }
  };
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', matchMedia('(prefers-reduced-motion: reduce)').matches ? '"mini"' : '"high"');
    sessionStorage.setItem('lb.force', '1');
  });
  await streetReview(page,base,1041,-165.35,-1.3214);
  await page.keyboard.press('h');
  await page.waitForTimeout(1400);
  const capture = async (name) => {
    await page.screenshot({path: join(out, name + '.jpg'), quality: 93});
  };
  await capture('entrance');
  const moveUntil = async (key, test) => {
    await page.keyboard.down(key);
    try {
      await until(test);
    } finally {
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(500);
    console.log(key, player.x, player.z);
  };
  await moveUntil('w', () => player.x > 1062);
  assert.ok(player.x < 1068.5);
  await page.mouse.move(660, 480);
  await page.mouse.down({button: 'right'});
  await page.mouse.move(660, 330, {steps: 4});
  await page.mouse.up({button: 'right'});
  await page.waitForTimeout(600);
  await capture('hall');
  await moveUntil('s', () => player.x < 1047);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
