import {streetReview,position} from './roam-review.mjs';
// Production client and walking physics, with fixed walkable review starts.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { readStreetFixtures, readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';

const [url = 'http://localhost:8787', out = 'shots/street-details'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const tiles = join(process.env.TILES_DIR ?? 'web/public', 'city');
const nav = readWalkGrid(join(tiles, 'game-nav.json'), readStreetFixtures('cities/leuven/static'));
const floor = readStreetGround(tiles);
const { details } = readStreetLayouts('cities/leuven/static');
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-renderer-backgrounding'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } });
  // Simulate unavailable standalone layout files. The street bundle supplies both
  // layouts to the renderer and predictor, including the four Oude Markt bins.
  await page.route(/\/game\/(street-details|market-terraces)\.json(\?|$)/, (route) =>
    route.fulfill({ status: 503, body: 'Layout temporarily unavailable' }));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (e) => {
    if (/shader error|THREE.*error|details unavailable/i.test(e.text())) errors.push(e.text());
  });
  page.on('response', (r) => {
    if (r.url().includes('/game/') && r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  const sites = [
    ['rector-shrubs', 160.3, 52.4, 163.25, 53.2, -0.2, 'Shrub planting'],
    ['rector-stop', 174.3, 70.5, 177.03, 71.11, 0.19, 'Halte 305442'],
    ['rector-canopy-footing', 153.75, 81, 153.75, 78.7, -0.52, 'Shelter 1521247467'],
    ['rustoord-remy', 372.094, 661.619, 372.549, 663.364, 0, 'Shelter 116661567'],
    ['municipal-bin', -123.05, -1417.35, -120.9, -1418.08, -0.43, 'Municipal bin'],
    ['kapellelaan-poster', -121.8, -1423.98, -120.96, -1421.14, -0.12, 'Affiche boekarest'],
    ['vlamingenstraat-poster', 247.9, 509.23, 248.19, 511.91, -0.14, 'Affiche barboek'],
  ];
  async function start(x,z,tx,tz,pitch) {
    assert.ok(nav.positionOpen({x,z}));
    await streetReview(page,url,x,z,Math.atan2(x-tx,z-tz),pitch);
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, camera, ...args) {
        window.reviewScene = scene;
        window.reviewEye = camera.position.toArray();
        return render.call(this, scene, camera, ...args);
      };
    });
  }
    for (const [site, x, z, tx, tz, pitch, name] of sites) {
      await start(x, z, tx, tz, pitch);
      await page.waitForFunction(
        ({ name, x, z }) =>
          window.reviewScene?.getObjectByName(name)?.visible &&
          Math.hypot(window.reviewEye[0] - x, window.reviewEye[2] - z) < 0.5 &&
          window.lb.e.city.pending === 0 &&
          window.lb.e.city.stats().queue === 0,
        { name, x, z },
        { timeout: 20000 },
      );
      await page.waitForTimeout(500);
      const stats = await page.evaluate(() => {
        const group = window.reviewScene.getObjectByName('Leuven street details');
        return {
          batches: group.children.filter((m) => m.visible).length,
          triangles: group.children.reduce(
            (sum, m) =>
              sum + (m.count * (m.geometry.index?.count ?? m.geometry.attributes.position.count)) / 3,
            0,
          ),
          frameMs: +window.lb.e.frameMs.toFixed(1),
          eye: window.reviewEye,
        };
      });
      console.log(site, stats);
      assert.ok(stats.batches <= 16 && stats.triangles < 30000);
      assert.ok(Math.abs(stats.eye[1] - floor(x, z) - STREET_EYE_HEIGHT) < 0.06);
      if (name.startsWith('Shelter ') || site === 'kapellelaan-poster') {
        const way = site === 'kapellelaan-poster' ? 188678698 : Number(name.slice('Shelter '.length));
        const shelter = details.shelters.find(s => s.way === way);
        const posts = await page.evaluate((way) => {
          const mesh = window.reviewScene.getObjectByName('Shelter supports ' + way);
          mesh.geometry.computeBoundingBox();
          const { min, max } = mesh.geometry.boundingBox;
          return Array.from({ length: mesh.count }, (_, i) => {
            const m = mesh.matrix.clone();
            mesh.getMatrixAt(i, m);
            return [min.clone().applyMatrix4(m).y, max.clone().applyMatrix4(m).y];
          });
        }, way);
        assert.equal(posts.length, shelter.supports.length);
        const roof = floor(...shelter.supports[0]);
        for (const [i, [foot, top]] of posts.entries()) {
          const clearance = foot - floor(...shelter.supports[i]);
          assert.ok(clearance >= -0.06 && clearance <= 0, 'Post grounding ' + [way, i, clearance]);
          assert.ok(Math.abs(top - roof - 2.68) < 0.02, 'Detached canopy post ' + [way, i]);
        }
      }
      if (site === 'rector-shrubs') {
        // Compare the same stationary view, including the street shadow pass.
        const cost = await page.evaluate(async () => {
          const e = window.lb.e,
            group = window.reviewScene.getObjectByName('Leuven street details');
          const shadow = e.streetShadow;
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
          const samples = [[], []];
          try {
            e.streetShadow = function (eye, fixtures) {
              return shadow.call(
                this,
                eye,
                group.visible ? fixtures : fixtures.filter((m) => m.parent !== group),
              );
            };
            for (const enabled of [false, true, true, false]) {
              group.visible = enabled;
              e.sDirty = true;
              for (let i = 0; i < 10; i++) await frame();
              let last = await frame();
              for (let i = 0; i < 32; i++) {
                const now = await frame();
                samples[Number(enabled)].push([now - last, e.r.info.render.calls]);
                last = now;
              }
            }
          } finally {
            group.visible = true;
            e.streetShadow = shadow;
            e.sDirty = true;
          }
          return samples.map((rows) => {
            const median = (i) => rows.map((row) => row[i]).sort((a, b) => a - b)[32];
            return { medianMs: +median(0).toFixed(1), medianCalls: median(1) };
          });
        });
        console.log('Rector fixed view, details hidden / visible', cost);
      }
      await page.screenshot({
        path: join(out, site + '.jpg'),
        quality: 91,
        style: '.street-ui > :not(.street-look) { visibility: hidden !important; }',
      });
    }
    async function walkInto(x, z, tx, tz) {
      await start(x, z, tx, tz, 0);
      await page.waitForTimeout(300);
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(650);
      const { x: endX, z: endZ } = await position(page);
      const eye = await page.evaluate(() => window.reviewEye);
      await page.keyboard.up('KeyW');
      assert.ok(Math.hypot(eye[0] - endX, eye[2] - endZ) < 0.18, 'Camera and player disagree at obstacle');
      return { x: endX, z: endZ };
    }
    const remy = await walkInto(372.094, 661.619, 372.549, 663.364);
    assert.ok(remy.z > 661.85 && remy.z < 662.3, 'Rustoord Remy back glass ' + JSON.stringify(remy));
    const bin = await walkInto(-122.6, -1418.17, -121.11, -1418.17);
    assert.ok(bin.x > -121.95 && bin.x <= -121.67, 'Kapellelaan bin ' + JSON.stringify(bin));
    console.log('Blocked at Rustoord Remy glass and Kapellelaan bin', remy, bin);
    // Follow the sidewalk past the ad, bin and shelter to the boarding pole.
    await start(-120.7, -1425.1, -125.9, -1406.5, 0);
    await page.waitForTimeout(200);
    await page.keyboard.down('KeyW');
    const before = await position(page),
      until = Date.now() + 9500;
    while ((await position(page)).z < -1409.8 && Date.now() < until) await page.waitForTimeout(100);
    await page.keyboard.up('KeyW');
    const end=await position(page);
    assert.ok(end.z > -1411.94, 'Did not reach the boarding pole ' + JSON.stringify(end));
    console.log(
      'Kapellelaan sidewalk walk',
      Math.hypot(end.x - before.x, end.z - before.z).toFixed(1),
      'm',
    );
    assert.deepEqual(errors, []);

} finally {
  await browser.close();
}
