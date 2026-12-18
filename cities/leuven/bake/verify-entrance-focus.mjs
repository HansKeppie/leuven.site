import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { chipShop, pepas } from '../../../shared/pepas.ts';
import { taproom, domusDoor } from '../../../shared/domus.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Entrances', async ({ page, arrive, aim, shot, position }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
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
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  async function press(name, touch) {
    await button(name).waitFor({ timeout: 2600 });
    if (!touch) return page.keyboard.press('e');
    const b = await button(name).boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  for (const [name, site, frame, road, touch] of [
    ['Domus', domusDoor, taproom, 'Tiensestraat', false],
    ['Pepas', pepas, chipShop, 'Naamsestraat', true],
  ]) {
    const enter = 'Enter ' + name + ' (E)',
      exit = 'Back to ' + road + ' (E)';
    await arrive(frame.approach, site, undefined, true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.keyboard.press('h');
    await button(enter).waitFor();
    if (touch) {
      await page.setViewportSize({ width: 375, height: 760 });
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await page.waitForSelector('.street-pad');
    }
    await page.evaluate((name) => {
      const action = document.querySelector('.roam-interact > .roam-action');
      const marker = document.querySelector('.rider-pin');
      const hint = document.querySelector('.rider-hint');
      const stats = (window.traffic = { frames: 0, wrong: 0, near: 0, closest: 100 });
      function watch() {
        stats.frames++;
        if (action.hidden || action.innerText !== name || !hint.hidden || !marker.hidden) stats.wrong++;
        const p = window.lb.U.uTorch.value;
        for (const rider of window.scene.children)
          if (rider.name === 'cycling' && rider.visible) {
            const d = Math.hypot(p.x - rider.position.x, p.z - rider.position.z);
            if (d < 3.65) stats.near++;
            stats.closest = Math.min(stats.closest, d);
          }
        window.tick = requestAnimationFrame(watch);
      }
      watch();
    }, enter);
    // Keep watching until an actual rider enters the selection radius.
    await page.waitForFunction(() => window.traffic.near > 4 && window.traffic.closest < 2.7, undefined, { timeout: 65000 });
    const result = await page.evaluate(() => {
      cancelAnimationFrame(window.tick);
      return window.traffic;
    });
    console.log(name, result);
    assert.equal(result.wrong, 0);
    await shot(name + '-door');
    await aim(frame.point(0, 9), -0.11);
    await button('Take vehicle (E)').waitFor({ timeout: 65000 });
    await shot(name + '-street');
    await aim(site, 0.06);
    await press(enter, touch);
    await button(exit).waitFor({ timeout: 3400 });
    assert.ok(frame.visit(await position())?.inside);
    await shot(name + '-inside');
    await press(exit, touch);
    await button(exit).waitFor({ state: 'hidden', timeout: 3400 });
    assert.ok(!frame.visit(await position())?.inside);
    assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  }
});
