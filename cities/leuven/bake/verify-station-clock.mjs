import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Station clock', async ({ page, arrive, walk, look, shot }) => {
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
  // 21:10 in Brussels. The lighting selector must never move the hands.
  await page.clock.setFixedTime(new Date('2026-12-17T20:10:00Z'));
  const clock = { x: 1057.69, z: -169.61 };
  const at = d => ({ x: clock.x - 0.969 * d, z: clock.z + 0.247 * d });
  const ready = () => window.scene.getObjectByName('Station Leuven · minutes');
  await arrive(at(31), clock, ready);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const light = page.getByLabel('Street lighting');
  const checkClock = async phase => {
    const clock = await page.evaluate(() => {
      const hour = window.scene.getObjectByName('Station Leuven · hours');
      const minute = window.scene.getObjectByName('Station Leuven · minutes');
      const centre = hour.getWorldPosition(hour.position.clone()).project(window.cam);
      return {
        hour: hour.rotation.z, minute: minute.rotation.z, tier: window.lb.e.tier,
        lamps: window.lb.U.uLamps.value, x: centre.x, y: centre.y,
      };
    });
    console.log(phase, clock);
    assert.ok(Math.abs(clock.hour + (9 + 10 / 60) * Math.PI / 6) < 0.001);
    assert.ok(Math.abs(clock.minute + Math.PI / 3) < 0.001);
    assert.ok(Math.abs(clock.x) < 0.4 && Math.abs(clock.y) < 0.4);
    if (phase === 'day') assert.equal(clock.lamps, 0);
    else assert.ok(clock.lamps > 0.5);
  };
  await page.keyboard.press('t');
  for (const phase of ['day', 'dusk', 'night']) {
    await light.selectOption(phase, { force: true });
    await look(phase, clock, 0.441);
    await checkClock(phase);
  }
  await walk(at(22));
  await look('walk', clock, 0.596);
  await arrive(at(15), clock, ready, true);
  await look('near', clock, 0.788);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press('h');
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
  await checkClock('phone-night');
  await settings();
  await light.selectOption('dusk');
  await settings();
  await page.waitForTimeout(500);
  await shot('phone-dusk');
  await checkClock('phone-dusk');
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]']);
});
