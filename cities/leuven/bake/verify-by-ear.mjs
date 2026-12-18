import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Pour by ear', async ({ page, position, shot }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () {
      if (this.loop && this.buffer?.duration === 1) window.motor = this;
      return play.apply(this, arguments);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (name) => page.keyboard.press(name);
  const panel = page.locator('.espresso-bar[open]');
  const see = (text) => panel.getByText(text, { exact: true }).waitFor({ timeout: 12500 });
  const wait = (ms) => page.waitForTimeout(ms);
  const read = () =>
    panel.evaluate((p) => ({
      mass: p.querySelector('.shot-readings b:nth-child(2)').textContent,
      timer: p.querySelector('.shot-readings b:last-child').textContent,
      scale: p.querySelector('.shot-meter').getBoundingClientRect().width,
      pulse: +p.querySelector('.shot-pulse').style.getPropertyValue('--beat'),
      pitch: window.motor?.playbackRate.value,
    }));
  const hidden = async () => {
    const value = await read();
    assert.equal(value.scale, 0);
    assert.equal(value.mass + value.timer, '');
    assert.ok(value.pulse >= 0.12 && value.pulse <= 1);
    return value;
  };
  await page.goto(origin + '/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk', {
    waitUntil: 'domcontentloaded',
  });
  await button('Dial in the espresso (F)').waitFor();
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const here = await position();
  await press('f');
  await press('2');
  await press('2');
  await press('1');
  await button('By ear').waitFor();
  await press('2');
  await see('Listen to the pump');
  await wait(430);
  const low = await hidden();
  await press('v');
  await wait(2650);
  const high = await hidden();
  console.log('Pump and pulse', low, high);
  assert.ok(high.pitch > low.pitch + 0.26 && high.pulse > low.pulse);
  await shot('listen');
  await see('Your turn');
  await see('36.0 g');
  await see('Grind 6');
  await shot('example');
  await press('1');
  await see('Pour by ear');
  await wait(3000);
  await hidden();
  await wait(2490);
  await press('1');
  await see('Your result');
  const grams = parseFloat((await read()).mass);
  console.log('Copied', grams);
  assert.ok(grams >= 34 && grams <= 38);
  assert.match(await panel.locator('p').textContent(), /Matched!|Exact match!/);
  await shot('match');
  await press('1');
  await wait(360);
  await press('1');
  await see('Your result');
  assert.match(await panel.locator('p').textContent(), /36\.0 g under/);
  await press('2');
  await see('Listen to the pump');
  await press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await wait(350);
  await press('f');
  await see('0.0 g');
  await see('Grind 6');
  await press('e');
  await panel.waitFor({ state: 'hidden' });
  const width = process.env.SMALL === '1' ? 320 : 375;
  await page.setViewportSize({ width, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const options = page.locator('.roam-options > summary');
  await options.click();
  await page.locator('.street-audio > summary').click();
  await page.getByLabel('Effects volume').fill('0');
  await page.getByLabel('Language / Taal').selectOption('nl');
  await options.click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  async function tap(name) {
    const target = button(name);
    await target.waitFor({ timeout: 12000 });
    const { x, y, width, height } = await target.boundingBox();
    assert.ok(x >= 0 && x + width <= page.viewportSize().width && y >= 0 && y + height <= 760, name);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await tap('Stel de espresso af (F)');
  await tap('Start de pomp');
  await tap('Stop de pomp');
  await tap('Op gehoor');
  await wait(240);
  const start = await hidden();
  await wait(2010);
  assert.ok((await hidden()).pulse > start.pulse + 0.1);
  await shot('phone');
  await see('36.0 g');
  await tap('Mijn beurt');
  await wait(820);
  await hidden();
  await tap('Stop de pomp');
  await shot('phone-retry');
  await tap('Probeer opnieuw');
  await wait(300);
  await tap('Stop de pomp');
  await tap('Naar de weegschaal');
  await see('0.0 g');
  await tap('Sluiten');
  await panel.waitFor({ state: 'hidden' });
  assert.deepEqual(await position(), here);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
  console.log('Example, copy, replay, Dutch touch, reduced motion, mute, saved link and stamps passed');
});
