import {streetReview,position} from './roam-review.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:8787', engine = 'chrome', output = '/tmp/leuven-paving', expected = 'cross', ...sites] = process.argv.slice(2);
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
// The previous spawn policy snapped each view to a 1.5 m cell centre.
// Start from those measured points explicitly now that precise drops are allowed.
const routes = [
  { site: 'somer-south', view: '161.44,66.73,520,180,40', axis: 'z', from: 66.73, threshold: 79 },
  { site: 'somer-planter', view: '161.44,48.73,520,180,40', axis: 'z', from: 48.73, threshold: 65.2, stopAt: 52.75 },
  { site: 'somer-stairs', view: '158.44,51.73,520,180,40', axis: 'z', from: 51.73, threshold: 61, fall: 2 },
  { site: 'somer-ramp', view: '149.44,63.73,520,75.3,40', axis: 'x', from: 149.44, threshold: 169, rise: 1.05, sprint: true },
  { site: 'ramberg-grass', view: '-168.56,474.73,520,90,40', axis: 'x', from: -168.56, threshold: -163 },
  { site: 'ramberg-slope', view: '-146.06,443.23,520,100,40', axis: 'x', from: -146.06, threshold: -131, rise: 1.8 },
  { site: 'fonske', view: '126.94,50.23,520,180,40', axis: 'z', from: 50.23, stopAt: 53.28 },
];
const baseline = expected === 'flat';
const selected = expected === 'blocked' ? routes.slice(0, 1)
  : baseline ? routes.filter(({site}) => ['somer-planter', 'somer-stairs', 'somer-ramp'].includes(site)) : routes;
await mkdir(output, { recursive: true });

try {
  for (const { site, view, axis, from, threshold, rise, fall, sprint, stopAt } of selected) {
    if (sites.length && !sites.includes(site)) continue;
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript(() => localStorage.setItem('lb.quality', '"low"'));
    const [x,z,,az]=view.split(',').map(Number);
    await streetReview(page,origin,x,z,-az*Math.PI/180);
    let player=await position(page);
    await page.waitForFunction(() => !window.lb.e.city.meta.pedestrianGrades
      || performance.getEntriesByName(location.origin + '/city/pedestrian-grades.bin?v=' + window.lb.e.city.version).length === 1);
    await page.waitForFunction(() => window.lb.U.uShadowOn.value && window.lb.e.city.pending === 0);
    await page.evaluate(() => {
      const post = window.lb.e.post;
      const render = post.render;
      post.render = function (scene, camera, opts) {
        window.pavingEye = camera.position.toArray();
        return render.call(this, scene, camera, opts);
      };
    });
    const start = player[axis];
    assert.ok(Math.abs(start - from) < .8, site + ' did not use the expected start');
    await page.waitForFunction(() => !!window.pavingEye);
    const startHeight = await page.evaluate(() => window.pavingEye[1]);
    await page.mouse.move(640, 400);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(640, 550);
    await page.mouse.up({ button: 'right' });
    if (sprint) await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    const end = Date.now() + 1400 + 1000 * ((threshold ?? stopAt) - start) / (sprint ? 6.8 : 2.45);
    try {
      while ((threshold === undefined || (await position(page))[axis] < threshold) && Date.now() < end) await page.waitForTimeout(100);
    } finally {
      await page.keyboard.up('KeyW');
      if (sprint) await page.keyboard.up('ShiftLeft');
    }
    await page.waitForTimeout(350);
    player=await position(page);
    const eye = await page.evaluate(() => window.pavingEye);
    const camera = eye[axis === 'x' ? 0 : 2];
    assert.ok(Math.abs(camera - player[axis]) < .64, 'The camera and player disagreed about the surface');
    const result = {
      version: await page.evaluate(() => lb.e.city.version),
      start, player: player[axis], camera, rise: eye[1] - startHeight,
    };
    console.log(engine, site, result);
    await page.screenshot({ path: join(output, `${engine}-${site}-${expected}.jpg`), quality: 93 });
    if (expected === 'blocked') assert.ok(player.z >= 70 && player.z < 73.1, JSON.stringify(result));
    else if (baseline) {
      if (site === 'somer-planter') assert.ok(player[axis] >= threshold, JSON.stringify(result));
      else if (fall) {
        assert.ok(player[axis] >= threshold && result.rise > -1, JSON.stringify(result));
      } else {
        // The old bake can stop at an unmarked ramp edge or move across almost flat terrain.
        assert.ok(player[axis] < threshold || result.rise < rise, JSON.stringify(result));
      }
    } else if (stopAt !== undefined) assert.ok(Math.abs(camera - stopAt) <= .34, JSON.stringify(result));
    else {
      assert.ok(player[axis] >= threshold && camera >= threshold - .1, JSON.stringify(result));
      if (rise) assert.ok(result.rise >= rise, JSON.stringify(result));
      if (fall) assert.ok(result.rise <= -fall, JSON.stringify(result));
    }
    await page.getByRole('button', { name: 'Map', exact:true }).click();
    await page.close();
  }
} finally {
  await browser.close();
}
