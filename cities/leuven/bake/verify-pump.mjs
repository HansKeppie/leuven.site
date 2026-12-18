import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { coffeeHouse, coffeePlan as p } from '../../../shared/madmum.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Espresso sounds', async ({ page, position, shot }) => {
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
    // Simulate leaving the machine before the audio device connects.
    const select = AudioContext.prototype.setSinkId;
    if (select)
      AudioContext.prototype.setSinkId = async function (id) {
        await new Promise((resolve) => (window.releaseAudio = resolve));
        await select.call(this, id);
      };
    const meter = (window.pumpMeter = { rasps: 0, loops: 0, taps: 0, live: 0, max: 0 });
    const links = new WeakMap(),
      connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start;
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    // An ended event can arrive several frames after a hard stop.
    // Count simultaneous playing nodes on the audio timeline.
    const active = new Set();
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop = function (when = 0) {
      const ret = stop.call(this, when);
      if (when <= this.context.currentTime) active.delete(this);
      meter.live = active.size;
      return ret;
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const gain = links.get(this),
        pan = links.get(gain);
      if (
        this.buffer?.sampleRate === 24000 &&
        [24000, 4320, 2904].includes(this.buffer.length) &&
        pan instanceof PannerNode
      ) {
        if (meter.bus && meter.bus !== links.get(pan)) throw Error('Effects changed bus');
        meter.bus = links.get(pan);
        if (this.loop && this.buffer.length === 24000) {
          meter.loops++;
          meter.source = this;
          meter.gain = gain;
          meter.pan = pan;
          active.add(this);
          meter.live = active.size;
          meter.max = Math.max(meter.max, meter.live);
          this.addEventListener('ended', () => {
            active.delete(this);
            meter.live = active.size;
          });
          meter.scope = this.context.createAnalyser();
          connect.call(gain, meter.scope);
        }
        if (!this.loop && this.buffer.length === 4320) meter.rasps++;
        if (!this.loop && this.buffer.length === 2904) {
          meter.taps++;
          meter.contact = document.timeline.currentTime;
          meter.drop = pan;
        }
      }
      return start.apply(this, args);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (k) => page.keyboard.press(k);
  const wait = (ms) => page.waitForTimeout(ms);
  const panel = page.locator('.espresso-bar[open]');
  const seat = 'Dial in the espresso (F)';
  const enter = async () => {
    await press('f');
    await panel.waitFor();
  };
  const close = async () => {
    await press('e');
    await panel.waitFor({ state: 'hidden' });
  };
  const read = () =>
    page.evaluate(() => {
      const m = window.pumpMeter;
      const wave = new Float32Array(2048);
      m.scope?.getFloatTimeDomainData(wave);
      const pt = (o) => [o.positionX.value, o.positionY.value, o.positionZ.value];
      const pan = m.pan && pt(m.pan),
        listener = m.pan && pt(m.pan.context.listener);
      return {
        gain: m.gain?.gain.value,
        rate: m.source?.playbackRate.value,
        rms: Math.sqrt(wave.reduce((s, n) => s + n * n, 0) / wave.length),
        loops: m.loops,
        rasps: m.rasps,
        taps: m.taps,
        live: m.live,
        max: m.max,
        bus: m.bus?.gain.value,
        pan,
        distance: pan && Math.hypot(...pan.map((n, i) => n - listener[i])),
        lag: m.contact - m.hit,
        level: m.drop?.positionY.value,
        expected: m.surface,
      };
    });
  await page.goto(origin + '/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk', {
    waitUntil: 'domcontentloaded',
  });
  await button(seat).waitFor();
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  const here = await position();
  await page.evaluate((outlet) => {
    const e = window.lb.e,
      draw = e.post.render;
    e.post.render = function (scene, ...args) {
      const result = draw.call(this, scene, ...args);
      const mesh = scene.getObjectByName('Madmum_Shot');
      const m = window.pumpMeter;
      if (mesh?.visible && !m.hit) {
        const { uBowl, uEddy } = e.r.properties.get(mesh.material).uniforms;
        if (uEddy.value.w > 0) {
          m.hit = document.timeline.currentTime;
          m.surface = m.pan.positionY.value - outlet + uBowl.value.x;
        }
      }
      return result;
    };
  }, p.outlet);
  await enter();
  if (await page.evaluate(() => !!window.releaseAudio)) {
    await press('3');
    await press('1');
    await close();
    await enter();
    await page.evaluate(() => window.releaseAudio());
    await wait(550);
    const delayed = await read();
    assert.equal(delayed.rasps + delayed.loops, 0);
  }
  await press('3');
  await wait(190);
  await press('4');
  await press('1');
  await wait(280);
  const low = await read();
  await wait(1390);
  const high = await read();
  await press('v');
  await wait(190);
  const above = await read();
  console.log('Wetting', low, 'Pouring', high, 'Overhead', above);
  const point = coffeeHouse.at(p.machine + p.group, p.counter - p.tray);
  assert.ok(high.gain > low.gain * 1.35 && high.rate > low.rate + 0.12 && low.rms > 0.001 && high.rms > low.rms);
  assert.ok(Math.hypot(above.pan[0] - point.x, above.pan[2] - point.z) < 0.001);
  assert.ok(above.distance < high.distance - 0.1);
  assert.ok(high.rasps === 2 && high.loops === 1 && high.live === 1 && Math.abs(high.bus - 0.64) < 0.001);
  await shot('pump');
  await press('1');
  await wait(64);
  const fall = await read();
  assert.ok(fall.gain < high.gain * 0.63 && fall.rate < high.rate);
  await wait(440);
  const done = await read();
  console.log('Last drop', done);
  assert.ok(done.taps === 1 && done.live === 0 && done.max === 1 && Math.abs(done.level - done.expected) < 0.0001);
  assert.equal(done.lag, 0);
  await close();
  for (let i = 0; i < 4; i++) {
    await enter();
    await press('1');
    await wait(110);
    await close();
  }
  await wait(230);
  const idle = await read();
  assert.ok(idle.loops === 5 && idle.live === 0 && idle.taps === 1);
  const options = page.locator('.roam-options > summary');
  await options.click();
  await page.locator('.street-audio > summary').click();
  const effects = page.getByLabel('Effects volume');
  await effects.fill('50');
  await options.click();
  await page.setViewportSize({ width: 375, height: 760 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  async function tap(name) {
    const rect = await button(name).boundingBox();
    assert.ok(rect);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await tap(seat);
  await panel.waitFor();
  await tap('Practice');
  await wait(190);
  assert.equal((await read()).loops, idle.loops);
  for (let i = 0; i < 2; i++) {
    await tap('Add 4 s');
    await wait(330);
    const paused = await read();
    assert.equal(paused.loops, idle.loops + i + 1);
    assert.ok(paused.live === 0 && Math.abs(paused.bus - 0.25) < 0.001);
  }
  await page.evaluate(() => (window.pumpMeter.hit = undefined));
  await tap('Stop pump');
  await wait(550);
  const second = await read();
  assert.ok(
    second.taps === 2 && second.max === 1 && second.lag === 0 && Math.abs(second.level - second.expected) < 0.0001,
  );
  await tap('Close');
  await options.click();
  await effects.fill('0');
  await options.click();
  await tap(seat);
  await tap('Coarser');
  await tap('Start pump');
  await wait(340);
  await tap('Close');
  const muted = await read();
  console.log('Touch and mute', muted);
  assert.ok(muted.bus < 0.0001 && muted.rasps === 2 && muted.loops === 7 && muted.live === 0);
  assert.deepEqual(await position(), here);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
    '["Boekarest"]',
    '["Rechtestraat"]',
  ]);
});
