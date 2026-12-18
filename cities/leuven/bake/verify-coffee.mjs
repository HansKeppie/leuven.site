import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { bookshop } from '../../../shared/barboek.ts';
import plan from '../../../shared/barboek.json' with { type: 'json' };

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Coffee at dusk', async ({ page, shot, position }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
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
  const start = bookshop.at(2.766, -9.202);
  await page.evaluate(() => {
    window.name = 'small';
  });
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.goto(origin + '/?roam=' + [start.x, start.z, start.yaw] + '&camera=first&pitch=-0.61&light=dusk', {
      waitUntil: 'domcontentloaded',
    });
    await page.getByRole('button', { name: 'Order coffee (E)', exact: true }).waitFor();
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.scene = scene;
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(() => window.scene?.getObjectByName('Barboek_Order') && window.lb.e.city.pending === 0);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const p = await position();
    assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.1);
    const order = page.getByRole('button', { name: 'Order coffee (E)', exact: true });
    await order.waitFor({ timeout: 4000 });
    if (reduced) {
      await page.setViewportSize({ width: 375, height: 760 });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      const b = await order.boundingBox();
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.getByRole('button', { name: 'Back to Schrijnmakersstraat (E)' }).waitFor({ timeout: 4000 });
      await shot('phone');
      assert.equal(
        await page.evaluate(
          () =>
            window.lb.e.r.properties.get(window.scene.getObjectByName('Barboek_Order').material).uniforms.uPourAge
              .value,
        ),
        2,
      );
      break;
    }
    await page.evaluate(() => {
      window.lb.e.manual = true;
    });
    await page.keyboard.press('e');
    await page.keyboard.press('h');
    // Keep the walk and the order on normal controls. Use the inspection
    // camera only for the close-ups of the moving contact line and lip.
    await page.evaluate(([x, y, z]) => {
      const { e } = window.lb,
        post = e.post,
        draw = post.render;
      const cup = window.scene.getObjectByName('Barboek_Order');
      const target = cup.localToWorld(cup.position.clone().set(x, y, z));
      let side = false,
        away = false,
        now = performance.now();
      post.render = function (scene, cam, ...args) {
        const lens = cam.clone();
        lens.position.copy(cup.localToWorld(cup.position.clone().set(x, y + (side ? 0.025 : 0.16), z + 0.262)));
        lens.lookAt(target);
        if (away) lens.rotateY(Math.PI);
        lens.fov = 33;
        lens.updateProjectionMatrix();
        lens.updateMatrixWorld(true);
        draw.call(this, scene, lens, ...args);
      };
      window.frameCoffee = (dt, view) => {
        side = view === 'side';
        away = view === 'away';
        e.frame(dt, (now += dt * 1000));
        return e.r.properties.get(cup.material).uniforms?.uPourAge?.value;
      };
    }, plan.coffee);
    const frame = (dt, view) => page.evaluate(([dt, view]) => window.frameCoffee(dt, view), [dt, view]);
    const fresh = await frame(0.05);
    assert.ok(fresh < 0.11, JSON.stringify(fresh));
    await shot('fresh');
    const next = await frame(0.18);
    assert.ok(next > fresh + 0.17);
    await shot('crest');
    await frame(0.08, 'side');
    await shot('side');
    const last = await frame(0.1);
    const hidden = await frame(0.34, 'away');
    assert.equal(hidden, last);
    for (let i = 0; i < 6; i++) await frame(0.27, 'away');
    const flat = await frame(0.03);
    assert.equal(flat, 2);
    await shot('settled');
    console.log({ fresh, next, last, hidden, flat });
    await page.evaluate(() => {
      window.lb.e.manual = false;
    });
  }
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
