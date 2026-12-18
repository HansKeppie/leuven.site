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
    for (let i = 0; i < 3; i++) await key('2');
    await see('36.0 g');
    await see('28.0 s');
    await key('1');
    await see('Balanced shot. Ready to serve!');
    await shot('balanced');
    await key('1');
    await see('Grind 4');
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
    await tap('Stop de pomp');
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
