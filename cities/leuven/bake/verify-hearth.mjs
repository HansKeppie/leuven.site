import { pizzeria } from '../../../shared/baracca.ts';
import { hearth } from '../../../web/src/game/pizza.ts';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Baracca sound', async ({ page, arrive, walk, aim, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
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

  // Read only the oven panner in stereo. Other traffic, music and
  // player steps are still connected to their normal destinations.
  await page.addInitScript(() => {
    const links = new WeakMap();
    const connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    const fire = (window.fire = { loops: 0, active: 0, peak: 0, pulls: 0 });
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const ctx = this.context;
      const first = links.get(this);
      if (this.buffer?.sampleRate === 22050 && this.loop && this.buffer.duration === 8 && first?.type === 'lowpass') {
        fire.source = this;
        fire.filter = first;
        fire.gain = links.get(first);
        fire.pan = links.get(fire.gain);
        fire.ambience = links.get(fire.pan);
        fire.loops++;
        fire.peak = Math.max(fire.peak, ++fire.active);
        const split = ctx.createChannelSplitter(2);
        connect.call(fire.pan, split);
        fire.ears = [0, 1].map((side) => {
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 4096;
          split.connect(analyser, side);
          return analyser;
        });
      }
      if (
        !this.loop &&
        this.buffer?.sampleRate === 22050 &&
        Math.abs(this.buffer.duration - 0.47) < 0.0001 &&
        links.get(first) instanceof PannerNode
      ) {
        fire.effects = links.get(links.get(first));
        fire.pulls++;
      }
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this === fire.source) fire.active--;
      return stop.apply(this, args);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const read = () =>
    page.evaluate(() => {
      const f = window.fire;
      const [left, right] = f.ears.map((ear) => {
        const data = new Float32Array(ear.fftSize);
        ear.getFloatTimeDomainData(data);
        return Math.sqrt(data.reduce((a, x) => a + x * x, 0) / data.length);
      });
      return {
        left,
        right,
        loops: f.loops,
        active: f.active,
        peak: f.peak,
        pulls: f.pulls,
        level: f.gain.gain.value,
        cutoff: f.filter.frequency.value,
        log: [f.pan.positionX.value, f.pan.positionZ.value],
      };
    });
  const at = pizzeria.at;
  const wait = async () => {
    await page.waitForTimeout(570);
    return read();
  };
  await arrive(pizzeria.approach, at(hearth.x, -3), () => window.scene?.getObjectByName('Baracca_Room'), true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.mouse.click(700, 420);
  assert.equal(await page.evaluate(() => window.fire.loops), 0);
  await walk(at(hearth.x, -2.89));
  await page.waitForFunction(() => window.fire.ears);
  const close = await wait();
  const logs = at(hearth.x, -4.54);
  assert.ok(Math.hypot(close.log[0] - logs.x, close.log[1] - logs.z) < 0.001);
  assert.ok(close.level > 0.46 && close.cutoff > 5500 && close.left > 0.001 && close.right > 0.001);
  await page.keyboard.press('f');
  await page.locator('.pizza-oven[open]').waitFor();
  await button('Practice').click();
  await button('Pull it out').click();
  await page.keyboard.press('Digit2');
  await button('New pizza').waitFor();
  assert.equal((await read()).pulls, 1);
  await button('Close').click();
  await walk(at(0.44, -2.18));
  await aim(at(0.44, -10));
  const left = await wait();
  await aim(at(0.44, 0));
  const right = await wait();
  console.log({ close, left, right });
  assert.ok(left.left > 2 * left.right && right.right > 2 * right.left);
  await walk(at(2.68, -2.12));
  await walk(at(2.68, -7.72));
  const booth = await wait();
  await shot('booths');
  console.log('Behind the screen', booth);
  assert.ok(booth.level < close.level * 0.51 && booth.cutoff < 2000 && booth.cutoff > 1200);
  assert.ok(Math.max(booth.left, booth.right) < Math.max(close.left, close.right));
  await walk(at(2.68, -2.12));
  await walk(pizzeria.entry);
  await walk(pizzeria.approach);
  const gone = await wait();
  assert.ok(gone.level < 0.001);
  await page.waitForFunction(() => window.fire.active === 0, {}, { timeout: 3500 });
  await page.keyboard.press('h');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('e');
    await button('Back to Tiensestraat (E)').waitFor();
    await page.keyboard.press('e');
    await button('Enter Baracca (E)').waitFor();
  }
  await page.keyboard.press('e');
  await button('Back to Tiensestraat (E)').waitFor();
  const back = await wait();
  console.log('After repeated visits', back);
  assert.equal(back.peak, 1);
  assert.equal(back.active, 1);
  assert.equal(back.loops, 2);
  assert.equal(back.pulls, 1);
  await page.keyboard.press('h');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press('h');
  await page.waitForSelector('.street-pad');
  const tap = async (item) => {
    await item.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await item.boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await tap(page.locator('.roam-options > summary'));
  await tap(page.locator('.street-audio > summary'));
  const mute = page.getByLabel('Mute all', { exact: true });
  await tap(mute);
  await page.waitForFunction(
    () => window.fire.ambience.gain.value < 0.0001 && window.fire.effects.gain.value < 0.0001,
  );
  await shot('muted');
  await page.waitForTimeout(430);
  assert.ok((await read()).level < 0.002);
  await tap(mute);
  await page.waitForFunction(() => window.fire.ambience.gain.value > 0.1 && window.fire.effects.gain.value > 0.1);
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual(
    await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]'],
  );
  console.log('Crackle, stereo reversal, screened booths, single pull, exit, return and touch mute passed');
});
