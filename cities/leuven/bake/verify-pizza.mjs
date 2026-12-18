import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { baraccaPlan, pizzeria } from '../../../shared/baracca.ts';
import { hearth } from '../../../web/src/game/pizza.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const at = pizzeria.at(hearth.x, -2.94);
await streetWalk('Bake a pizza', async ({ page, arrive, walk, shot }) => {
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
  // Compare identical lighting and baking with the rim flat and raised.
  // Count darkened samples well inside the cheese, away from the crust.
  async function bubbles(back) {
    if (process.env.RISE !== '1') return;
    const result = await page.evaluate(
      ({ x, z, floor }) =>
        new Promise((resolve) => {
          const e = window.lb.e;
          const room = window.scene.getObjectByName('Baracca_Room');
          const lamps = window.scene.getObjectByName('Baracca_Led');
          const { uRise } = e.r.properties.get(room.material).uniforms;
          const draw = e.post.render;
          e.post.render = function (...args) {
            e.post.render = draw;
            const cam = args[1];
            const canvas = document.createElement('canvas');
            const w = (canvas.width = e.canvas.width),
              h = (canvas.height = e.canvas.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const rise = uRise.value.clone();
            function render() {
              draw.apply(e.post, args);
              ctx.drawImage(e.canvas, 0, 0);
              return ctx.getImageData(0, 0, w, h).data;
            }
            uRise.value.set(0, 0);
            const flat = render();
            uRise.value.copy(rise);
            let calls = 0;
            const direct = e.r.renderBufferDirect;
            e.r.renderBufferDirect = function (...a) {
              if (a[4] === room || a[4] === lamps) calls++;
              return direct.apply(this, a);
            };
            const raised = render();
            e.r.renderBufferDirect = direct;
            let near = 0,
              far = 0,
              shade = 0;
            const p = room.position.clone();
            for (let i = -90; i <= 90; i++) {
              for (let j = -90; j <= 90; j++) {
                const dx = i * 0.002,
                  dz = j * 0.002;
                const radius = Math.hypot(dx, dz);
                if (radius > 0.18) continue;
                p.set(x + dx, floor + (radius > 0.12 ? 1.314 : 1.302), z + dz);
                room.localToWorld(p).project(cam);
                const k = 4 * (Math.floor(((p.x + 1) * w) / 2) + w * Math.floor(((1 - p.y) * h) / 2)) + 1;
                if (radius < 0.108 && flat[k] > 115 && flat[k] - raised[k] > 18) shade++;
                if (radius < 0.14 || Math.abs(raised[k] - flat[k]) < 22) continue;
                if (dz < -0.07) far++;
                if (dz > 0.07) near++;
              }
            }
            resolve({ calls, near, far, shade, rise: rise.toArray(), tier: e.tier });
          };
        }),
      { x: hearth.x, z: hearth.z - hearth.travel, floor: baraccaPlan.floor },
    );
    console.log(back ? 'By fire' : 'After turning', result);
    assert.equal(result.tier, 'mini');
    assert.equal(result.calls, 2);
    assert.ok(result.rise[0] > 0.96 && result.rise[1] < 0.05);
    if (back) {
      assert.ok(result.far > result.near + 200);
      assert.ok(result.shade > 20);
    } else assert.ok(result.near > result.far + 200);
  }
  const button = (name) => page.getByRole('button', { name, exact: true });
  const panel = page.locator('.pizza-oven[open]');
  const see = async (text) => panel.getByText(text, { exact: true }).waitFor({ timeout: 8000 });
  const press = async (key) => page.keyboard.press(key);
  const pose = () =>
    page.evaluate(() => {
      const room = window.scene.getObjectByName('Baracca_Room');
      const uniforms = window.lb.e.r.properties.get(room.material).uniforms;
      return uniforms.uPizza.value.toArray();
    });
  const settle = () => page.waitForFunction(() => !!document.querySelector('.oven-controls button:enabled'));
  const axes = () => page.evaluate(() => [...window.cam.position.toArray(), ...window.cam.quaternion.toArray()]);
  try {
    await arrive(pizzeria.approach, at, () => !!window.scene.getObjectByName('Baracca_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
    await walk(at);
    await page.keyboard.press('h');
    await button('Bake a pizza (F)').waitFor();
    await page.waitForTimeout(540);
    await shot('counter');
    const original = await axes();
    await press('f');
    await panel.waitFor();
    await page.waitForTimeout(400);
    await shot('choose');
    await press('Digit2');
    await settle();
    await shot('practice');
    const dough = await pose();
    assert.deepEqual(dough, [hearth.travel, 0, 0, 0]);
    for (let i = 0; i < 3; i++) await press('Digit3');
    await see('By the fire · Golden');
    await page.waitForTimeout(400);
    await shot('gold');
    await bubbles(true);
    await press('Digit1');
    await page.waitForTimeout(224);
    await shot('turn');
    await settle();
    await page.waitForTimeout(240);
    const turned = await pose();
    assert.equal(turned[1], Math.PI);
    assert.equal(turned[2], 3);
    await see('Near edge · Golden');
    await shot('turned');
    await bubbles(false);
    for (let i = 0; i < 3; i++) await press('Digit3');
    await see('Both edges are golden. Pull it out!');
    await press('Digit2');
    await see('Golden on both sides. Buon appetito!');
    await page.waitForTimeout(300);
    await shot('serve');
    assert.equal((await pose())[0], 0);
    if (process.env.RISE === '1') {
      await press('Digit1');
      await press('Digit2');
      await settle();
      await press('Digit3');
      await press('Digit1');
      await settle();
      await shot('early-turn');
      assert.deepEqual(await pose(), [hearth.travel, Math.PI, 1, 0.12]);
      await press('Digit2');
      await see('Still pale. Give both edges more heat.');
    }
    await press('Digit1');
    await press('Digit2');
    await settle();
    for (let i = 0; i < 6; i++) await press('Digit3');
    await see('By the fire · Scorched');
    await shot('burn');
    await press('Digit2');
    await see('One edge burned. Turn it sooner.');
    await press('Digit1');
    await press('Digit1');
    await see('By the fire · Golden');
    await press('Digit1');
    await see('Both edges are golden. Pull it out!');
    await press('Digit2');
    await see('Golden on both sides. Buon appetito!');
    await shot('live');
    await press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await page.waitForTimeout(420);
    assert.deepEqual(await pose(), [0, 0, -1, -1]);
    const after = await axes();
    assert.ok(
      after.every((x, i) => Math.abs(x - original[i]) < 0.018),
      JSON.stringify({ original, after }),
    );
    await walk(pizzeria.at(0.4, -2));
    await button('Bake a pizza (F)').waitFor({ state: 'hidden' });
    await press('e');
    await button('Enter Baracca (E)').waitFor();
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [at.x, at.z, at.yaw] + '&pitch=-0.16&camera=first&light=day');
    await button('Bake a pizza (F)').waitFor();
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Travel motion').selectOption('reduced');
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const tap = async (name) => {
      const control = button(name);
      await control.waitFor({ timeout: 3500 });
      const b = await control.boundingBox();
      assert.ok(b.x >= 0 && b.x + b.width <= 375 && b.y >= 0 && b.y + b.height <= 760, name + ' ' + JSON.stringify(b));
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(143);
    };
    await tap('Bak een pizza (F)');
    await shot('phone');
    await tap('Oefenen');
    await tap('Eruit halen');
    await see('Nog te bleek. Laat beide kanten langer bakken.');
    await tap('Nieuwe pizza');
    await tap('Oefenen');
    for (let i = 0; i < 3; i++) await tap('Verhitten');
    await see('Bij het vuur · Goudbruin');
    const tint = await button('Verhitten').evaluate((b) => getComputedStyle(b).backgroundColor);
    assert.ok(['rgb(255, 228, 185)', 'rgb(255, 206, 132)'].includes(tint), tint);
    await shot('phone-gold');
    await tap('Draaien');
    for (let i = 0; i < 3; i++) await tap('Verhitten');
    await tap('Eruit halen');
    await see('Beide kanten zijn goudbruin. Buon appetito!');
    await shot('phone-serve');
    await tap('Nieuwe pizza');
    await tap('Schuif ze erin');
    await tap('Sluiten');
    await tap('Terug naar de Tiensestraat (E)');
    await button('Ga Baracca binnen (E)').waitFor();
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(
      'Both sides, practice and live, burnt, pale, replay, camera return, Dutch touch, reduced motion, link and stamps passed',
    );
  } catch (error) {
    await shot('failed');
    throw error;
  }
});
