import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { acco, frontPoint } from '../../../shared/fittedFronts.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Acco lights', async ({ page, arrive, walk, look, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const at = (u, d) => frontPoint(acco, u, d);
  await arrive(at(2.32, 3.83), at(2.32, 0), () => window.scene.getObjectByName('Acco_Books'));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const light = page.getByLabel('Street lighting');
  await page.keyboard.press('t');
  for (const phase of ['day', 'dusk', 'night']) {
    await light.selectOption(phase, { force: true });
    await look(phase, at(2.32, 0), 0.038);
    const sample = await page.evaluate(() => {
      const { U } = window.lb;
      const model = window.scene.getObjectByName('Acco');
      const key = name => model.getObjectByName('Acco_' + name).material.customProgramCacheKey();
      return {
        torch: U.uTorch.value.w, hour: U.uHour.value, lamps: U.uLamps.value,
        programs: ['Books', 'Glass', 'Led'].map(key), upper: key('Apartments'),
      };
    });
    assert.equal(sample.torch, 0);
    assert.deepEqual(sample.programs, ['Acco-Books', 'Acco-Glass', 'Acco-Led']);
    assert.ok(!sample.upper.startsWith('Acco-'));
    console.log(phase, sample.hour, sample.lamps);
  }
  await light.selectOption('dusk', { force: true });
  await walk(at(acco.door, 8));
  await look('street', at(acco.door, 0), 0.245);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=581.14,430.04,-2.2623&light=dusk&torch=off', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-pad');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  async function settings() {
    const { x, y, width, height } = await page.locator('.roam-options > summary').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await settings();
  await light.selectOption('night');
  await settings();
  await page.waitForTimeout(500);
  await shot('phone-night');
  await settings();
  await light.selectOption('dusk');
  await settings();
  await page.waitForTimeout(500);
  await shot('phone-dusk');
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]']);
});
