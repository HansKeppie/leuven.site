import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { filosofia, frontPoint } from '../../../shared/fittedFronts.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('La Filosofia at dusk', async ({ page, arrive, walk, look, shot }) => {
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
  const at = (u, d) => frontPoint(filosofia, u, d);
  await arrive(at(1.46, 2.2), at(1.46, 0), () => window.scene.getObjectByName('Filosofia_Glass'));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const light = page.getByLabel('Street lighting');
  await page.keyboard.press('t');
  for (const phase of ['day', 'dusk', 'night']) {
    await light.selectOption(phase, { force: true });
    await look(phase, at(1.46, 0), -0.07);
    const sample = await page.evaluate(() => {
      const { U } = window.lb;
      const program = name => window.scene.getObjectByName('Filosofia_' + name).material.customProgramCacheKey();
      return { hour: U.uHour.value, lamps: U.uLamps.value, glass: program('Glass'), wood: program('Joinery') };
    });
    assert.equal(sample.glass, 'filosofia-tables');
    assert.notEqual(sample.wood, sample.glass);
    console.log(phase, sample.hour, sample.lamps);
  }
  await light.selectOption('dusk', { force: true });
  for (const [view, u] of [['left', .68], ['right', 2.24], ['end', 3.08], ['door', -.16], ['corner', -1.78]]) {
    await walk(at(u, 2.2));
    await look(view, at(view === 'left' || view === 'right' ? 1.46 : u, 0), -.06);
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  const p = at(-1.78, 2.2);
  await page.goto(origin + '/?roam=' + [p.x, p.z, filosofia.yaw] +
    '&light=dusk&torch=off&camera=first&pitch=-0.07', { waitUntil: 'domcontentloaded' });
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
