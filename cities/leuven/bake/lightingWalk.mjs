import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';

/** A saved street link on desktop and a fresh 320 px mini session. The
 * deployed build can load its assets but cannot join a multiplayer game. */
export async function lightingWalk(name, check) {
  await streetWalk(name, async (walk) => {
    const { page, arrive, position, shot } = walk;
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

    async function phone(here, facing, label) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await page.setViewportSize({ width: 320, height: 680 });
      await arrive(here, facing, undefined, true, label);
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
    }
    await check({ ...walk, select, phone });
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  });
}
