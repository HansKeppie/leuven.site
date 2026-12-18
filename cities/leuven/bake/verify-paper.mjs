import assert from 'node:assert/strict';
import { comicShop } from '../../../shared/comics.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Paper', async ({ page, shot, position }) => {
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
  // Meter the two mono samples just before they reach the effects bus.
  await page.addInitScript(() => {
    const links = new WeakMap();
    const connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    const meter = (window.paperMeter = { brushes: 0, taps: 0, live: 0, peak: 0 });
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const gain = links.get(this),
        pan = links.get(gain);
      if (
        this.buffer?.sampleRate === 24000 &&
        pan instanceof StereoPannerNode &&
        this.buffer.length === (this.loop ? 14400 : 2400)
      ) {
        const bus = links.get(pan);
        if (meter.bus && meter.bus !== bus) throw Error('Different output for the two sounds');
        meter.bus = bus;
        if (!this.loop) {
          meter.taps++;
          meter.land = pan;
        } else {
          meter.brushes++;
          meter.peak = Math.max(meter.peak, ++meter.live);
          this.addEventListener('ended', () => meter.live--);
          meter.pan = pan;
          meter.source = this;
          meter.gain = gain;
          const analyser = (meter.analyser = this.context.createAnalyser());
          analyser.fftSize = 2048;
          connect.call(gain, analyser);
        }
      }
      return start.apply(this, args);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (k) => page.keyboard.press(k);
  const till = comicShop.at(-0.34, -7.47);
  const read = () =>
    page.evaluate(() => {
      const m = window.paperMeter;
      const wave = new Float32Array(2048);
      m.analyser?.getFloatTimeDomainData(wave);
      return {
        gain: m.gain?.gain.value,
        rate: m.source?.playbackRate.value,
        pan: m.pan?.pan.value,
        land: m.land?.pan.value,
        level: m.bus?.gain.value,
        rms: Math.sqrt(wave.reduce((s, n) => s + n * n, 0) / wave.length),
        taps: m.taps,
        brushes: m.brushes,
        live: m.live,
        peak: m.peak,
      };
    });
  await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16');
  await button('Read Nachtbus (G)').waitFor();
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const here = await position();
  const panel = page.locator('.comic-album[open]');
  const spread = (n) =>
    panel.getByText(2 * n + 1 + '–' + (2 * n + 2) + ' / 6', { exact: true }).waitFor({ timeout: 2400 });
  const wait = (ms) => page.waitForTimeout(ms);
  const close = async () => {
    await press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await wait(110);
  };
  await press('g');
  await spread(0);
  await wait(450);
  assert.equal((await read()).brushes, 0);
  await press('ArrowRight');
  await spread(1);
  let forward = await read();
  console.log('Keyboard', forward);
  assert.equal(forward.taps, 1);
  assert.equal(forward.brushes, 1);
  assert.ok(forward.land < -0.4 && Math.abs(forward.level - 0.64) < 0.001);
  await press('ArrowLeft');
  await spread(0);
  assert.ok((await read()).land > 0.4);
  await close();
  await page.setViewportSize({ width: 375, height: 760 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const drag = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const open = async () => {
    const b = await button('Read Nachtbus (G)').boundingBox();
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await spread(0);
    const r = await panel.locator('canvas').boundingBox();
    return (x) => ({ id: 1, x: r.x + r.width * x, y: r.y + r.height * 0.54 });
  };
  const at = await open();
  await drag('touchStart', at(0.94));
  for (const x of [0.85, 0.73, 0.6, 0.48]) await drag('touchMove', at(x));
  await wait(21);
  const left = await read();
  for (const x of [0.59, 0.72, 0.84]) await drag('touchMove', at(x));
  await wait(24);
  const right = await read();
  await wait(285);
  const held = await read();
  console.log('Reverse', left, right, 'hold', held);
  assert.ok(left.rms > 0.0005 && right.rms > 0.0005 && held.rms < 0.0001);
  assert.ok(left.pan < -0.2 && right.pan > 0.2 && held.live === 0);
  assert.equal(right.brushes, left.brushes);
  assert.equal(held.taps, 2);
  await drag('touchMove', at(0.22));
  await drag('touchEnd');
  await spread(1);
  assert.equal((await read()).taps, 3);
  await close();
  for (let i = 0; i < 4; i++) {
    await open();
    await press('ArrowRight');
    await page.waitForFunction(() => window.paperMeter.live === 1);
    await close();
    assert.equal((await read()).live, 0);
  }
  const closing = await read();
  assert.equal(closing.taps, 3);
  assert.equal(closing.peak, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open();
  await button('Next page').click();
  await spread(1);
  const still = await read();
  assert.equal(still.brushes, closing.brushes);
  assert.equal(still.taps, 4);
  await close();
  const options = page.locator('.roam-options > summary');
  await options.click();
  await page.locator('.street-audio > summary').click();
  const effects = page.getByLabel('Effects volume');
  await effects.fill('50');
  await wait(190);
  assert.ok(Math.abs((await read()).level - 0.25) < 0.001);
  await effects.fill('0');
  await options.click();
  await open();
  await press('ArrowRight');
  await spread(1);
  await close();
  const silent = await read();
  console.log('Closed', closing, 'reduced', still, 'zero effects', silent);
  assert.equal(silent.taps, 4);
  assert.ok(silent.level < 0.0001);
  assert.deepEqual(await position(), here);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
