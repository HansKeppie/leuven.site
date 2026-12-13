import {streetReview,position} from './roam-review.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:8787', engine = 'chrome', output = '/tmp/leuven-walls'] = process.argv.slice(2);
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
// Each line starts on a walk-cell centre. Wall positions were measured at
// eye level against the front-facing triangles from the corresponding tile.
const routes = [
  ['oude-markt', -78.56263, 156.73001, 180, 158.61177, 'z'],
  ['bondgenotenlaan', 276.93737, -11.26999, 90, 278.8675, 'x'],
  ['ramberg', -192.56263, 432.73001, 90, -190.6425, 'x'],
];
await mkdir(output, { recursive: true });

try {
  for (const [site, x, z, az, wall, axis] of routes) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript(() => localStorage.setItem('lb.quality', '"low"'));
    await streetReview(page,origin,x,z,-az*Math.PI/180);
    let player=await position(page);
    await page.waitForFunction(() => window.lb.U.uShadowOn.value && window.lb.e.city.pending === 0);
    await page.evaluate(({ wall, axis }) => {
      const post = window.lb.e.post;
      const render = post.render;
      window.wallGap = Infinity;
      post.render = function (scene, camera, opts) {
        window.wallGap = Math.min(window.wallGap, wall - camera.position[axis]);
        return render.call(this, scene, camera, opts);
      };
    }, { wall, axis });
    const spawn = player[axis];
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1400);
    await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(800);
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    const cameraGap = await page.evaluate(() => window.wallGap);
    player=await position(page);
    const bodyGap = wall - player[axis];
    assert.ok(player[axis] - spawn > .7, site + ' did not walk up to the wall');
    assert.ok(cameraGap >= .24 && bodyGap >= .24, `${site} crossed its wall clearance: ${cameraGap}, ${bodyGap}`);
    await page.screenshot({ path: join(output, `${engine}-${site}.jpg`), quality: 92 });
    console.log(engine, site, { cameraGap, bodyGap });
    await page.getByRole('button', { name: 'Map', exact:true }).click();
    await page.close();
  }
} finally {
  await browser.close();
}
