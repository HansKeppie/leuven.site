import assert from 'node:assert/strict';
import { coffeeHouse, coffeeDoor } from '../../../shared/madmum.ts';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Madmum espresso', async ({ page, arrive, walk, shot, position }) => {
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
  const button = (name) => page.getByRole('button', { name, exact: true });
  const panel = page.locator('.espresso-bar[open]');
  const see = (text) => panel.getByText(text, { exact: true }).waitFor({ timeout: 4000 });
  const key = (name) => page.keyboard.press(name);
  const wait = (ms) => page.waitForTimeout(ms);
  const after = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const crema = process.env.CREMA === '1';
  async function liquid() {
    await after();
    return page.evaluate(() => {
      const mesh = window.scene.getObjectByName('Madmum_Shot');
      if (!mesh.visible) return null;
      const { uBowl, uStream, uEddy } = window.lb.e.r.properties.get(mesh.material).uniforms;
      return { cup: uBowl.value.toArray(), jet: uStream.value.toArray(), swirl: uEddy.value.toArray() };
    });
  }
  async function compare() {
    const samples = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const e = window.lb.e;
          const mesh = window.scene.getObjectByName('Madmum_Shot');
          const { uStream } = e.r.properties.get(mesh.material).uniforms;
          const draw = e.post.render;
          e.post.render = function (...args) {
            e.post.render = draw;
            const canvas = document.createElement('canvas');
            const w = (canvas.width = e.canvas.width),
              h = (canvas.height = e.canvas.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            function render() {
              draw.apply(e.post, args);
              ctx.drawImage(e.canvas, 0, 0);
              return ctx.getImageData(0, 0, w, h).data;
            }
            mesh.visible = false;
            const empty = render();
            mesh.visible = true;
            const width = uStream.value.z;
            uStream.value.z = 0;
            const full = render();
            uStream.value.z = width;
            const flowing = render();
            let surface = 0,
              left = 0,
              right = 0;
            for (let i = 0; i < flowing.length; i += 4) {
              if (Math.abs(full[i + 1] - empty[i + 1]) > 25) surface++;
              if (Math.abs(flowing[i] - full[i]) > 36) {
                if ((i / 4) % w < w / 2) left++;
                else right++;
              }
            }
            resolve({ left, right, surface });
          };
        }),
    );
    console.log('Cup pixels', samples);
    assert.ok(samples.left > 10 && samples.right > 10);
    return samples.surface;
  }
  const axes = () => page.evaluate(() => [...window.cam.position.toArray(), ...window.cam.quaternion.toArray()]);
  const at = coffeeHouse.at;
  const weight = async () => parseFloat(await panel.locator('.shot-readings b').nth(1).textContent());
  try {
    await arrive(coffeeHouse.approach, coffeeDoor, () => !!window.scene.getObjectByName('Madmum_Room'), true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await walk(coffeeHouse.entry);
    await walk(at(1.79, -3.36));
    await walk(at(0.42, -3.71));
    await key('h');
    await button('Dial in the espresso (F)').waitFor();
    await after();
    const here = await position(),
      before = await axes();
    await shot('counter');
    await key('f');
    await see('Grind 6');
    await wait(340);
    await shot('ready');
    if (crema) assert.equal(await liquid(), null);
    await key('2');
    for (let i = 0; i < 6; i++) await key('2');
    await key('1');
    await see('The water ran through too fast. Try a finer grind.');
    await key('1');
    await key('3');
    await key('3');
    await see('Grind 4');
    await key('2');
    for (let i = 0; i < 4; i++) await key('2');
    const grams = await weight();
    await wait(340);
    assert.ok(grams > 16 && grams < 18);
    assert.equal(await weight(), grams);
    await shot('practice');
    const halfway = crema ? await liquid() : null;
    if (crema) {
      const side = await compare();
      await key('v');
      await after();
      await shot('above');
      assert.ok((await compare()) > side);
      assert.deepEqual(await liquid(), halfway);
    }
    for (let i = 0; i < 3; i++) await key('2');
    await see('36.0 g');
    await see('28.0 s');
    if (crema) {
      const poured = await liquid();
      assert.ok(poured.cup[0] > halfway.cup[0] && poured.cup[2] > halfway.cup[2]);
      assert.ok(poured.jet[2] > 0 && Math.abs(poured.cup[0] - poured.jet[1]) < 0.00001);
      await shot('crema');
      await compare();
    }
    await key('1');
    await see('Balanced shot. Ready to serve!');
    if (crema) {
      await page.waitForFunction(
        () => {
          const mesh = window.scene.getObjectByName('Madmum_Shot');
          return window.lb.e.r.properties.get(mesh.material).uniforms.uStream.value.w > 0;
        },
        null,
        { timeout: 1600 },
      );
      await shot('drop');
      await wait(1650);
      const settled = await liquid();
      assert.equal(settled.swirl[1], 0);
      assert.equal(settled.jet[2], 0);
      assert.equal(settled.jet[3], 0);
    }
    await shot('balanced');
    await key('1');
    await see('Grind 4');
    if (crema) {
      assert.equal(await liquid(), null);
      await key('v');
    }
    await key('1');
    await page.waitForFunction(
      () => parseFloat(document.querySelectorAll('.shot-readings b')[1].textContent) > 35,
      null,
      { timeout: 13000 },
    );
    await key('1');
    await see('Balanced shot. Ready to serve!');
    console.log('Live weight', await weight());
    await key('Escape');
    await panel.waitFor({ state: 'hidden' });
    await wait(350);
    assert.deepEqual(await position(), here);
    const back = await axes();
    assert.ok(
      before.every((v, i) => Math.abs(back[i] - v) < 0.003),
      JSON.stringify({ before, back }),
    );
    await key('f');
    await key('1');
    await wait(1530);
    assert.ok((await weight()) > 0);
    await key('e');
    await panel.waitFor({ state: 'hidden' });
    await key('f');
    await see('0.0 g');
    await see('Grind 4');
    await key('Escape');
    await panel.waitFor({ state: 'hidden' });
    await walk(at(1.79, -3.36));
    await walk(coffeeHouse.entry);
    assert.equal(await button('Dial in the espresso (F)').count(), 0);
    await walk(coffeeHouse.approach);
    await page.setViewportSize({ width: 375, height: 760 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(origin + '/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk');
    await button('Dial in the espresso (F)').waitFor();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    if (crema)
      await page.evaluate(() => {
        const post = window.lb.e.post,
          draw = post.render;
        post.render = function (scene, ...args) {
          window.scene = scene;
          return draw.call(this, scene, ...args);
        };
      });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    async function tap(name) {
      const control = button(name);
      await control.waitFor({ timeout: 3500 });
      const b = await control.boundingBox();
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= 375 && b.y + b.height <= 760, name + ' ' + JSON.stringify(b));
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await wait(115);
    }
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 760 });
      const pad = await page.locator('.street-pad').boundingBox();
      const controls = await page.locator('.roam-interact').boundingBox();
      assert.ok(
        pad.y + pad.height < controls.y && controls.x >= 0 && controls.x + controls.width <= width,
        JSON.stringify({ pad, controls }),
      );
    }
    await shot('phone');
    await tap('Stel de espresso af (F)');
    await tap('Fijner');
    await tap('Fijner');
    await see('Maalstand 4');
    await shot('phone-ready');
    await tap('Oefenen');
    for (let i = 0; i < 7; i++) await tap('4 s erbij');
    await see('36.0 g');
    await shot('phone-pour');
    if (crema) {
      await tap('Van boven (V)');
      const still = await liquid();
      assert.equal(still.swirl[1], 0);
      assert.equal(still.swirl[0], 0);
      await shot('phone-above');
      await compare();
      await page.setViewportSize({ width: 320, height: 760 });
      await shot('narrow');
      await tap('Van opzij (V)');
      assert.deepEqual(await liquid(), still);
    }
    await tap('Stop de pomp');
    if (crema) {
      const stopped = await liquid();
      assert.equal(stopped.jet[3], 0);
      assert.equal(stopped.swirl[3], 0);
    }
    await see('Mooi in balans. Klaar om te serveren!');
    await tap('Volgende espresso');
    await tap('Grover');
    await see('Maalstand 5');
    await tap('Start de pomp');
    await tap('Sluiten');
    await tap('Terug naar de Tiensestraat (E)');
    await button('Ga Madmum binnen (E)').waitFor();
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    console.log(
      'Live and practice pours, advice, replay, interruption, camera, Dutch touch, reduced motion, link and stamps passed',
    );
  } catch (e) {
    await shot('failed');
    throw e;
  }
});
