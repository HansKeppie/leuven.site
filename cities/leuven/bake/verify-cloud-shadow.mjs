import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
await streetWalk('Moving sunlight', async ({ page, arrive, walk, aim, position, shot }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const r = route.request(),
        url = new URL(r.url());
      if (r.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  const select = (name, value) => page.getByLabel(name, { exact: true }).selectOption(value, { force: true });
  const here = { x: 95, z: 73 },
    church = { x: 75, z: 56 };
  await page.clock.setFixedTime(new Date('2026-07-12T12:15:00Z'));
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(here, church);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'full');
  const deck = () => page.evaluate(() => window.lb.U.uCloudDeck.value.toArray());
  const phase = await deck();
  await walk({ x: 94, z: 72 });
  assert.ok((await deck())[0] < phase[0]);
  await select('Travel motion', 'reduced');
  await page.waitForTimeout(300);
  const still = await deck();
  await aim(church, 0.13);
  assert.deepEqual(await deck(), still);
  const sun = await page.evaluate(() => window.lb.U.uSunDir.value.toArray());
  // Replay two moments on the same July afternoon with the camera fixed.
  // Read only a small copy of the finished frame in this check.
  async function sample(seconds, name) {
    const value = await page.evaluate(async (seconds) => {
      const { e, U } = window.lb;
      U.uCloudDeck.value.set(
        0.88 - U.uWind.value.x * seconds * 6.4 * 0.00021,
        1.12 - U.uWind.value.y * seconds * 6.4 * 0.00021,
        0,
      );
      const canvas = document.createElement('canvas');
      canvas.width = 80;
      canvas.height = 50;
      const ctx = canvas.getContext('2d');
      const render = e.post.render;
      return new Promise((resolve) => {
        e.post.render = function (...args) {
          render.apply(this, args);
          e.post.render = render;
          ctx.drawImage(e.canvas, 0, 0, 80, 50);
          const pixels = ctx.getImageData(0, 0, 80, 50).data;
          function light(x, y, w, h) {
            let sum = 0;
            for (let u = x; u < x + w; u++)
              for (let v = y; v < y + h; v++) {
                const i = 4 * (u + v * 80);
                sum += 0.3 * pixels[i] + 0.59 * pixels[i + 1] + 0.11 * pixels[i + 2];
              }
            return +(sum / (w * h)).toFixed(2);
          }
          resolve({ centre: light(38, 23, 4, 4), paving: light(10, 38, 60, 10), wall: light(20, 18, 40, 13) });
        };
      });
    }, seconds);
    await shot(name);
    console.log(name, value);
    return value;
  }
  const front = await sample(0, 'open');
  const shade = await sample(15, 'shade');
  await aim({ x: 94 + sun[0] * 10, z: 72 + sun[2] * 10 }, Math.asin(sun[1]));
  await page.waitForTimeout(350);
  const disc = await sample(0, 'sun');
  const covered = await sample(15, 'overcast');
  assert.ok(disc.centre > covered.centre + 3);
  assert.ok(front.paving > shade.paving + 2);
  assert.ok(front.wall > shade.wall + 2);
  await select('Travel motion', 'full');
  await select('Weather', 'auto');
  await aim(church, 0.15);
  await page.waitForTimeout(700);
  await shot('showers');
  async function frames() {
    console.log(
      await page.evaluate(async () => {
        const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const ts = [await raf()];
        for (let i = 0; i < 120; i++) ts.push(await raf());
        const dt = ts
          .slice(1)
          .map((v, i) => +(v - ts[i]).toFixed(2))
          .sort((a, b) => a - b);
        return {
          tier: window.lb.e.tier,
          median: dt[59],
          p95: dt[113],
          slowest: dt.slice(-5),
          misses: dt.filter((x) => x > 25).length,
        };
      }),
    );
  }
  await frames();
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.98);
  await shot('rain');
  await select('Street lighting', 'dusk');
  await aim({ x: 74, z: 79 }, 0.05);
  await page.waitForTimeout(300);
  await shot('horizon');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 320, height: 680 });
  await arrive(here, church, undefined, true);
  await select('Street lighting', 'day');
  await select('Weather', 'clear');
  await select('Travel motion', 'reduced');
  await page.keyboard.press('h');
  await page.waitForSelector('.street-pad');
  const b = await page.locator('.street-pad').boundingBox();
  const finger = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 };
  const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const start = await position();
  assert.ok(Math.hypot(start.x - here.x, start.z - here.z) < 0.2);
  await drag('touchStart', finger);
  try {
    await drag('touchMove', { ...finger, y: finger.y - 32 });
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 0.6,
      start,
      { timeout: 3500 },
    );
  } finally {
    await drag('touchEnd');
  }
  await shot('phone');
  await frames();
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
