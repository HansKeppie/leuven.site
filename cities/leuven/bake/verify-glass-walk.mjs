import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { filosofia, frontPoint } from '../../../shared/fittedFronts.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';
await streetWalk('Glass on Parkstraat', async ({ page, arrive, look, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  const local = new URL(origin).protocol !== 'https:';
  if (!local) {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  const at = (u, d) => frontPoint(filosofia, u, d);
  await arrive(at(1.46, 2.2), at(1.46, 0), () => window.scene.getObjectByName('Filosofia_Glass'), true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
  await page.keyboard.press('t');
  await page.evaluate(() => {
    const r = window.lb.e.r,
      draw = r.render;
    window.reflected = [];
    r.render = function (scene, cam) {
      const result = draw.call(this, scene, cam);
      if (scene.name === 'Parkstraat mirror') {
        const sample = { t: performance.now(), names: scene.children.map((root) => root.name) };
        if (window.readMirror) {
          window.readMirror = false;
          const map = r.getRenderTarget(),
            data = new Uint8Array(map.width * map.height * 4);
          r.readRenderTargetPixels(map, 0, 0, map.width, map.height, data);
          sample.count = 0;
          sample.centre = 0;
          for (let i = 3; i < data.length; i += 4)
            if (data[i] > 0) {
              sample.count++;
              sample.centre += (i >> 2) % map.width;
            }
          sample.centre /= sample.count;
          window.lastMirror = sample;
        }
        window.reflected.push(sample);
      }
      return result;
    };
  });
  async function measure(label) {
    const report = await page.evaluate(async () => {
      window.reflected.length = 0;
      const frames = [];
      for (let i = 0; i < 91; i++) frames.push(await new Promise((resolve) => requestAnimationFrame(resolve)));
      const dt = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b);
      return {
        median: dt[44].toFixed(2),
        p95: dt[85].toFixed(2),
        passes: window.reflected.length,
        walking: window.scene.children.filter(
          (c) => c.name === 'walking' && c.visible && c.position.distanceTo(window.cam.position) < 12,
        ).length,
      };
    });
    console.log(label, report);
    return report;
  }
  await look('glass', at(1.46, 0), -0.05);
  await measure('Across the window');
  await page.keyboard.press('v');
  await page.waitForTimeout(1000);
  await shot('shoulder');
  const busy = await measure('In front of the window');
  if (baseline) return;
  assert.ok(busy.passes > 10);
  async function sample() {
    await page.evaluate(() => {
      window.readMirror = true;
    });
    await page.waitForFunction(() => !window.readMirror, null, { timeout: 3000 });
    const result = await page.evaluate(() => window.lastMirror);
    assert.ok(result.names.includes('Local player'));
    assert.ok(result.count > 30);
    return result;
  }
  const first = await sample();
  await page.keyboard.down('a');
  await page.waitForTimeout(570);
  await page.keyboard.up('a');
  await page.waitForTimeout(250);
  const second = await sample();
  console.log('Two angles', first, second);
  assert.ok(Math.abs(first.centre - second.centre) > 4);
  await shot('second');
  await page.keyboard.press('v');
  await look('away', at(1.46, 10), 0);
  const away = await measure('Facing the opposite street');
  assert.equal(away.passes, 0);
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
});
