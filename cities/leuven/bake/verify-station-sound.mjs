import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Ticket hall sound', async ({ page, arrive, walk, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  // Observe the actual rain bus and each local shoe strike without
  // changing any node, mixer, stream or device volume.
  await page.addInitScript(() => {
    const links = new WeakMap();
    const connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    const state = window.soundTrial = { steps: [] };
    AudioNode.prototype.connect = function (node, ...args) {
      const destinations = links.get(this) ?? [];
      destinations.push(node);
      links.set(this, destinations);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const first = links.get(this)?.[0];
      const pan = links.get(first)?.[0];
      if (pan instanceof StereoPannerNode) {
        if (this.loop && first.type === 'bandpass' && first.frequency.value === 2250) {
          state.rain = links.get(pan)[0];
          state.ambience = links.get(state.rain)[0];
        }
        if (first instanceof GainNode && this.buffer?.sampleRate === 24000) {
          const [effects, input] = links.get(pan);
          state.effects = effects;
          const taps = input ? links.get(input) : [];
          if (taps.length) state.delays = taps;
          state.steps.push(taps.map(node => node.delayTime.value));
        }
      }
      return start.apply(this, args);
    };
  });

  const at = d => ({ x: 1057.69 - .969 * d, z: -169.61 + .247 * d });
  const read = () => page.evaluate(() => {
    const t = window.soundTrial;
    return {
      rain: t.rain.gain.value, steps: t.steps, effects: t.effects?.gain.value,
      ambience: t.ambience.gain.value, delays: t.delays?.map(node => node.delayTime.value),
    };
  });
  async function rain() {
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.mouse.click(700, 420);
    await page.waitForFunction(() => window.lb.U.uShower.value > .995 && window.soundTrial.rain);
  }
  await arrive(at(7), at(-8));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await rain();
  await walk(at(3));
  const open = await read();
  assert.ok(open.rain > .1 && open.steps.length && open.steps.every(t => !t.length));
  await walk(at(-.8));
  const edge = await read();
  assert.ok(edge.rain < open.rain && edge.rain > .0232);
  await page.waitForTimeout(900);
  const still = await read();
  assert.equal(still.steps.length, edge.steps.length);
  assert.ok(Math.abs(edge.rain-still.rain) < .001);
  await walk(at(-6));
  const inside = await read();
  assert.ok(Math.abs(inside.rain / open.rain - .22) < .01);
  const echoes = inside.steps.slice(-3);
  assert.ok(echoes.every(([a,b]) => Math.abs(a-.032) < .001 && Math.abs(b-.0528) < .001));
  await shot('hall');
  await walk(at(4));
  await page.waitForFunction(() => window.soundTrial.delays[0].delayTime.value > .04);
  const outside = await read();
  assert.ok(outside.rain > .1 && outside.steps.slice(-3).every(t => !t.length));
  console.log('Rain gain', [open,edge,inside,outside].map(t => t.rain), 'delays', echoes[0], 'restored', outside.delays);

  await arrive(at(4), at(-8), undefined, true);
  await rain();
  await walk(at(-4));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press('h');
  await page.waitForSelector('.street-pad');
  const tap = async item => {
    await item.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await item.boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await tap(page.locator('.roam-options > summary'));
  await tap(page.locator('.street-audio > summary'));
  const mute = page.getByLabel('Mute all', { exact: true });
  await tap(mute);
  await page.waitForFunction(() => window.soundTrial.effects.gain.value < .0001 &&
    window.soundTrial.ambience.gain.value < .0001);
  await shot('muted');
  await tap(mute);
  await page.waitForFunction(() => window.soundTrial.effects.gain.value > .1 &&
    window.soundTrial.ambience.gain.value > .1);
  await page.setViewportSize({ width: 1440, height: 900 });
  await arrive({ x: 48.2, z: 97.5 }, { x: 42, z: 97.5 });
  await rain();
  assert.ok((await read()).rain > .1);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]']);
  console.log('Station, crossing, idle, touch mute, unmute, other square and saves passed');
});
