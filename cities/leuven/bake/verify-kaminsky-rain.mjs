import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { kaminsky, frontPoint } from '../../../shared/fittedFronts.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Kaminsky rain', async ({ page, arrive, walk, look, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  const at = (u, d) => frontPoint(kaminsky, u, d);
  await arrive(at(-8.49, 1.65), at(-8.49, 0), () => window.scene.getObjectByName('Kaminsky_Glass'));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const weather = page.getByLabel('Weather', { exact: true });
  const motion = page.getByLabel('Travel motion');
  const select = (item, value) => item.selectOption(value, { force: true });
  const times = async label => console.log(label, await page.evaluate(async () => {
    const frames = [];
    let last = performance.now();
    for (let i = 0; i < 95; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const now = performance.now();
      if (i >= 5) frames.push(now - last);
      last = now;
    }
    frames.sort((a, b) => a - b);
    return [frames[44], frames[85]].map(v => +v.toFixed(2));
  }));
  await select(motion, 'full');
  await select(weather, 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
  await look('dry', at(-8.49, 0), 0.024);
  await times('dry median and p95 in ms');
  await select(weather, 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.98);
  const paneTime = () => page.evaluate(() => window.lb.U.uPaneTime.value);
  const keys = await page.evaluate(() => {
    const model = window.scene.getObjectByName('Kaminsky');
    return ['Glass', 'Corner_Glass', 'Alley_Glass', 'Sign', 'Frames', 'Render'].map(part =>
      model.getObjectByName('Kaminsky_' + part).material.customProgramCacheKey());
  });
  assert.deepEqual(keys.slice(0, 3), Array(3).fill('rain-on-cafe-glass'));
  assert.ok(keys.slice(3).every(key => key !== 'rain-on-cafe-glass'));
  const moving = await paneTime();
  await shot('rain');
  await times('rain median and p95 in ms');
  assert.notEqual(await paneTime(), moving);
  await shot('rain-later');
  await select(motion, 'reduced');
  await page.waitForTimeout(420);
  const paused = await paneTime();
  await shot('still');
  await walk(at(-9.92, 2.45));
  await look('left', at(-8.49, 0), 0.17);
  await walk(at(-6.48, 2.1));
  await look('right', at(-8.49, 0), 0.15);
  assert.equal(await paneTime(), paused);
  await select(weather, 'clear');
  await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
  await shot('cleared');

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=987.9,720.66,-2.1387', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-pad');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  const { x, y, width, height } = await page.locator('.roam-options > summary').boundingBox();
  async function settings() {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await settings();
  await weather.selectOption('rain');
  await settings();
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.98);
  assert.equal(await motion.inputValue(), 'reduced');
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  await shot('touch');
});
