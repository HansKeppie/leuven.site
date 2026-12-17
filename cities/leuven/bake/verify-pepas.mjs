import assert from 'node:assert/strict';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('pepas', async ({ page, arrive, walk, aim, look, position, shot, overhead, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  const key = (name) => page.keyboard.press(name);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const ready = () => window.scene?.getObjectByName('Pepas_Counter');
  const inside = async () => chipShop.visit(await position())?.inside;
  async function frames(view) {
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    const intervals = await page.evaluate(async () => {
      const samples = [];
      for (let i = 0; i < 91; i++) samples.push(await new Promise((resolve) => requestAnimationFrame(resolve)));
      return samples
        .slice(1)
        .map((t, i) => t - samples[i])
        .sort((a, b) => a - b);
    });
    console.log(view, 'median, p95 ms', intervals[45].toFixed(1), intervals[85].toFixed(1));
  }
  const lighting = (phase) => page.getByLabel('Street lighting').selectOption(phase, { force: true });
  await arrive(chipShop.approach, pepas, ready);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await lighting('day');
  await look('front', pepas, 0.18);
  console.log(
    'Street',
    await position(),
    await page.evaluate(() => [
      window.cam.position.y,
      window.scene.getObjectByName('Pepas Vegan Frituur').position.y,
      window.lb.U.uRoomCount.value,
    ]),
  );
  await frames('Pavement');
  await walk(chipShop.entry);
  assert.equal(await inside(), true);
  await look('case', shopPoint(1.33, -4.66), -0.12);
  await frames('Counter');
  await look('neon', shopPoint(3, -1.62), -0.01);
  await walk(shopPoint(0.92, -3.48));
  await look('street', pepas, -0.05);
  await lighting('night');
  await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await look('shelter', shopPoint(2.48, -1.44), -0.06);
  await walk(chipShop.entry);
  await look('night', shopPoint(1.49, -4.66), -0.09);
  await walk(chipShop.approach);
  assert.equal(await inside(), false);
  await look('evening', pepas, 0.22);
  await lighting('day');
  await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
  await walk({ x: -6, z: 300.25 });
  await look('collegeberg', shopPoint(-1.25, -2.14), 0.16);
  await walk({ x: 1.75, z: 299.6 });
  await walk({ x: 1.75, z: 292.8 });
  await look('naamsestraat', shopPoint(1.95, 0), 0.24);
  await key('h');
  await button('Explore').click();
  await page.getByRole('searchbox').fill('Grote Markt');
  await button('Grote Markt').click();
  await page.waitForFunction(() => !window.scene.getObjectByName('Pepas_Counter'));
  await button('Explore').click();
  await page.getByRole('searchbox').fill('fritkot');
  await button('Pepas Vegan Frituur').click();
  await page.waitForFunction(ready);
  await button('Enter Pepas (E)').waitFor();
  await key('e');
  await button('Back to Naamsestraat (E)').waitFor();
  assert.equal(await inside(), true);
  await key('e');
  await button('Enter Pepas (E)').waitFor();
  assert.equal(await inside(), false);

  await arrive({ x: -1.6, z: 335.5 }, { x: -1.6 - Math.sin(-2.83), z: 335.5 - Math.cos(-2.83) }, ready, true);
  assert.ok(Math.abs((await position()).z - 335.5) < 0.2);
  await arrive(chipShop.approach, pepas, ready, true);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await key('v');
  await key('h');
  await page.waitForSelector('.street-pad');
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
  const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await drag('touchStart', finger);
  await drag('touchMove', { ...finger, y: finger.y - 32 });
  try {
    await page.waitForFunction(() => window.lb.U.uTorch.value.x < -4.11, null, { timeout: 10000 });
  } finally {
    await drag('touchEnd');
  }
  assert.equal(await inside(), true);
  await syncAim();
  await aim(shopPoint(1.33, -4.66), -0.07);
  await shot('phone');
  const back = await button('Back to Naamsestraat (E)').boundingBox();
  await drag('touchStart', { x: back.x + back.width / 2, y: back.y + back.height / 2, id: 1 });
  await drag('touchEnd');
  await button('Enter Pepas (E)').waitFor();
  assert.equal(await inside(), false);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
  console.log('Pepas verified the street, counter, return, Explore, phone, saved link and stamps');
  await page.setViewportSize({ width: 1250, height: 840 });
  await key('h');
  await overhead(pepas, 65);
});
