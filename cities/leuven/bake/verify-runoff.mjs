import assert from 'node:assert/strict';
import { otomat } from '../../../shared/otomat.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Otomat runoff', async ({ page, position, shot, syncAim, look }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  const motion = page.getByLabel('Travel motion', { exact: true });
  await page.goto(origin + '/?roam=222.2573,205.3958,-1.2725&camera=first&light=day&pitch=0.185&torch=off', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction(() => window.lb?.e.streetFrame);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.evaluate(() => {
    const { e } = window.lb,
      draw = e.post.render;
    e.post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.cam = cam;
      window.drops ??= scene.getObjectByName('Otomat · falling beads');
      window.rings ??= scene.getObjectByName('Otomat · pavement rings');
      return draw.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.drops && window.rings && window.scene.getObjectByName('Otomat_Front') && window.lb.e.city.pending === 0,
  );
  await page.keyboard.press('h');
  await syncAim();
  const version = () =>
    page.evaluate(() => [window.drops.instanceMatrix.version, window.rings.instanceMatrix.version]);
  const hidden = () => page.evaluate(() => !window.drops.visible && !window.rings.visible);
  assert.ok(await hidden());
  const weather = page.getByLabel('Weather', { exact: true });
  await weather.selectOption('rain', { force: true });
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97 && window.rings.visible);
  await shot('shower');
  const times = await page.evaluate(async () => {
    let last = await new Promise(requestAnimationFrame);
    const intervals = [];
    for (let i = 0; i < 120; i++) {
      const now = await new Promise(requestAnimationFrame);
      intervals.push(now - last);
      last = now;
    }
    return intervals.sort((a, b) => a - b);
  });
  console.log('Rain median and p95 ms', times[60].toFixed(1), times[113].toFixed(1));
  const paint = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const { e } = window.lb,
            draw = e.post.render;
          e.post.render = function (scene, cam, ...args) {
            const { drops, rings } = window;
            if (!rings.visible || !drops.visible) return draw.call(this, scene, cam, ...args);
            e.post.render = draw;
            try {
              const cv = document.createElement('canvas'),
                w = (cv.width = e.canvas.width),
                h = (cv.height = e.canvas.height);
              const ctx = cv.getContext('2d', { willReadFrequently: true });
              function sample(beads, splashes) {
                drops.visible = beads;
                rings.visible = splashes;
                draw.call(e.post, scene, cam, ...args);
                ctx.drawImage(e.canvas, 0, 0);
                return ctx.getImageData(0, 0, w, h).data;
              }
              const baseline = sample(false, false);
              function changed(actual) {
                let total = 0;
                for (let i = 1; i < actual.length; i += 4) if (Math.abs(actual[i] - baseline[i]) > 5) total++;
                return total;
              }
              resolve({
                fall: changed(sample(true, false)),
                land: changed(sample(false, true)),
                beads: drops.count,
                rings: rings.count,
              });
            } catch (err) {
              reject(err);
            } finally {
              drops.visible = rings.visible = true;
              draw.call(e.post, scene, cam, ...args);
            }
          };
        }),
    );
  const air = await paint();
  console.log('Under the hem', air);
  assert.ok(air.fall > 5 && air.beads <= 19);
  await look('ground', frontPoint(otomat, 0, 1.56), -0.355);
  const hits = [];
  for (let n = 0; n < 6; n++) {
    hits.push(await paint());
    await page.waitForTimeout(140);
  }
  console.log('Paving', hits);
  assert.ok(hits.some((p) => p.land > 8));
  await look('away', frontPoint(otomat, 0, 10), 0);
  assert.ok(await hidden());
  const offscreen = await version();
  await page.waitForTimeout(560);
  assert.deepEqual(await version(), offscreen);
  await look('back', otomat, 0.165);
  assert.ok(!(await hidden()));
  await motion.selectOption('reduced', { force: true });
  await page.waitForFunction(
    () => window.drops.count === 19 && !window.rings.visible && window.lb.U.uShower.value > 0.9999,
  );
  const still = await version();
  await page.waitForTimeout(810);
  await shot('still');
  assert.deepEqual(await version(), still);
  await motion.selectOption('full', { force: true });
  await page.waitForFunction(() => window.rings.visible);
  await weather.selectOption('clear', { force: true });
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.005);
  assert.ok(await hidden());
  const dry = await version();
  await page.waitForTimeout(450);
  assert.deepEqual(await version(), dry);
  const here = await position();
  assert.ok(Math.hypot(here.x - 222.2573, here.z - 205.3958) < 0.2);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
  await page.evaluate(() => {
    window.removals = 0;
    for (const mesh of [window.drops, window.rings]) mesh.addEventListener('dispose', () => window.removals++);
  });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.lb.e.streetFrame);
  assert.ok(await page.evaluate(() => !window.drops.parent && !window.rings.parent && window.removals === 2));
  console.log('Dry, looking away and reduced motion skip buffer updates. Cleared both meshes after leaving.');
});
