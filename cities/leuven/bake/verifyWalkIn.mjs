import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://localhost:8787';
export async function verifyWalkIn({
  name,
  site,
  room,
  mesh,
  lookAt,
  explore,
  enter,
  exit,
  old,
  tour,
  small = false,
  touchDepth = 1.6,
  revisit,
}) {
  await streetWalk(name, async (controls) => {
    const { page, arrive, aim, look, position, shot, overhead, syncAim } = controls;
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
    const ready = () => window.scene?.getObjectByName(window.visitMesh);
    await page.addInitScript((mesh) => {
      window.visitMesh = mesh;
    }, mesh);
    const inside = async () => room.visit(await position())?.inside;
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
    await arrive(room.approach, site, ready, small);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await lighting('day');
    await look('front', site, 0.18);
    console.log(
      'Street',
      await position(),
      await page.evaluate(() => [window.cam.position.y, window.lb.U.uRoomCount.value]),
    );
    await frames('Pavement');
    await tour({ ...controls, frames, inside, lighting });
    await key('h');
    await button('Explore').click();
    await page.getByRole('searchbox').fill('Grote Markt');
    await button('Grote Markt').click();
    await page.waitForFunction(() => !window.scene.getObjectByName(window.visitMesh));
    await button('Explore').click();
    await page.getByRole('searchbox').fill(explore);
    await button(name).click();
    await page.waitForFunction(ready);
    await button(enter).waitFor();
    await key('e');
    await button(exit).waitFor();
    assert.equal(await inside(), true);
    await key('e');
    await button(enter).waitFor();
    assert.equal(await inside(), false);

    await arrive(old, { x: old.x - Math.sin(old.yaw), z: old.z - Math.cos(old.yaw) }, undefined, true);
    const resumed = await position();
    assert.ok(Math.hypot(resumed.x - old.x, resumed.z - old.z) < 0.2);
    await arrive(room.approach, site, ready, true);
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
      await page.waitForFunction(
        ({ x, z, yaw, touchDepth }) => {
          const p = window.lb.U.uTorch.value;
          return (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw) < -touchDepth;
        },
        { x: site.x, z: site.z, yaw: site.yaw, touchDepth },
        { timeout: 10000 },
      );
    } finally {
      await drag('touchEnd');
    }
    assert.equal(await inside(), true);
    await syncAim();
    await aim(lookAt, -0.07);
    await shot('phone');
    const back = await button(exit).boundingBox();
    await drag('touchStart', { x: back.x + back.width / 2, y: back.y + back.height / 2, id: 1 });
    await drag('touchEnd');
    await button(enter).waitFor();
    assert.equal(await inside(), false);
    if (revisit) await revisit({ page, origin, button, shot, drag });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(name, 'verified the street, counter, return, Explore, phone, saved link and stamps');
    await page.setViewportSize({ width: 1250, height: 840 });
    await key('h');
    await overhead(site, 65);
  });
}
