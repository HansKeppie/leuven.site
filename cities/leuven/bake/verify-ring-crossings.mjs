import {streetReview,position} from './roam-review.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:8787', engine = 'chrome', output = '/tmp/leuven-ring', expected = 'cross', ...sites] = process.argv.slice(2);
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const routes = [
  ['geldenaaksevest', 822, 864.6, 127.5],
  ['tervuursevest', -572, 900.5, 237.1],
  ['diestsevest', 781.7, -491.8, 54.8],
];
if (expected !== 'blocked') routes.push(['geldenaaksebaan', 744.8, 1544.61, 175.8]);
await mkdir(output, { recursive: true });

try {
  for (const [site, x, z, az] of routes) {
    if (sites.length && !sites.includes(site)) continue;
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (entry) => {
      if (entry.type() === 'error' && /shader error|webgl.*invalid/i.test(entry.text())) errors.push(entry.text());
    });
    await page.addInitScript(() => localStorage.setItem('lb.quality', '"low"'));
    await streetReview(page,origin,x,z,-az*Math.PI/180);
    let player=await position(page);
    await page.waitForFunction(() => window.lb.U.uShadowOn.value && window.lb.e.city.pending === 0);
    await page.evaluate(() => {
      const post = window.lb.e.post;
      const render = post.render;
      post.render = function (scene, camera, opts) {
        window.ringEye = camera.position.toArray();
        return render.call(this, scene, camera, opts);
      };
    });
    await page.waitForFunction(() => window.ringEye);
    const start = player;
    assert.ok(Math.hypot(start.x - x, start.z - z) < 3, `${site} was deployed too far from the start`);
    const angle = az * Math.PI / 180;
    const progress = (p) => (p.x - start.x) * Math.sin(angle) - (p.z - start.z) * Math.cos(angle);
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const max = Date.now() + 5800;
    try {
      while (progress(player=await position(page)) < 27 && Date.now() < max) await page.waitForTimeout(100);
    } finally {
      await page.keyboard.up('KeyW');
      await page.keyboard.up('ShiftLeft');
    }
    await page.waitForTimeout(300);
    player=await position(page);
    const [eyeX, , eyeZ] = await page.evaluate(() => window.ringEye);
    const result = {
      version: await page.evaluate(() => window.lb.e.city.version),
      start: [start.x, start.z], end: [player.x, player.z],
      metres: +progress(player).toFixed(2), camera: +progress({ x: eyeX, z: eyeZ }).toFixed(2),
    };
    console.log(engine, site, result);
    await page.screenshot({ path: join(output, `${engine}-${site}-${expected}.jpg`), quality: 92 });
    assert.ok(Math.abs(result.camera - result.metres) < .75, JSON.stringify(result));
    if (expected === 'blocked') assert.ok(result.metres < 15, JSON.stringify(result));
    else assert.ok(result.metres >= 27, JSON.stringify(result));
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
