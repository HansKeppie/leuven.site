import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Station footprints', async ({ page, arrive, walk, look, shot }) => {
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
  const at = d => ({ x: 1057.69 - .969 * d, z: -169.61 + .247 * d });
  const marks = () => page.evaluate(() => window.scene.getObjectByName('Station Leuven · wet soles')
    .children.filter(child => child.visible).map(child => ({
      x: child.position.x, side: child.scale.x, strength: child.material.uniforms.wet.value,
    })));
  async function approach(wet, small = false) {
    await arrive(at(6), at(-8), () => !!window.scene.getObjectByName('Station Leuven · stationshal'), small);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.getByLabel('Weather', { exact: true }).selectOption(wet ? 'rain' : 'clear', { force: true });
    await page.waitForFunction(wet => Math.abs(window.lb.U.uShower.value - Number(wet)) < .1, wet);
    assert.deepEqual(await marks(), []);
  }
  await approach(false);
  await walk(at(-6));
  await look('dry', at(0), -.6);
  assert.deepEqual(await marks(), []);

  await approach(true);
  await page.keyboard.press('v');
  await page.keyboard.press('b');
  await page.waitForFunction(() => window.scene.getObjectByName('Leuven · electric longboard').visible);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.lb.U.uTorch.value.x > 1061, null, { timeout: 8000 });
  } finally { await page.keyboard.up('w'); }
  await shot('board');
  assert.ok(await page.evaluate(() => window.scene.getObjectByName('Leuven · electric longboard').visible));
  assert.deepEqual(await marks(), []);

  await approach(true);
  await walk(at(-6));
  await look('wet', at(0), -.6);
  const trail = await marks();
  console.log('Walk', trail);
  assert.equal(trail.length, 6);
  for (let i = 1; i < trail.length; i++) {
    assert.equal(trail[i].side, -trail[i-1].side);
    assert.ok(trail[i].x > trail[i-1].x && trail[i].strength < trail[i-1].strength);
  }
  await page.waitForFunction(() => !window.scene.getObjectByName('Station Leuven · wet soles').visible);
  await shot('evaporated');
  assert.deepEqual(await marks(), []);

  await approach(true, true);
  await page.keyboard.press('v');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press('h');
  await page.waitForSelector('.street-pad');
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
  const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await drag('touchStart', finger);
  await drag('touchMove', { ...finger, y: finger.y - 28 });
  try {
    await page.waitForFunction(() => window.lb.U.uTorch.value.x > 1061.4, null, { timeout: 12000 });
  } finally { await drag('touchEnd'); }
  await shot('phone');
  const chase = await marks();
  console.log('Chase', chase);
  assert.ok(chase.length >= 3 && chase.length <= 6);
  assert.ok(chase.every((m,i) => !i || m.side !== chase[i-1].side));
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]']);
});
