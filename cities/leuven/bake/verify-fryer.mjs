import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Naamsestraat sound', async ({ page, arrive, walk, shot }) => {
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

  // Observe the actual audio graph. Track persistent sources separately from
  // one-shot steps and compare the channel levels at the door and counter.
  await page.addInitScript(() => {
    const links = new WeakMap(),
      connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    const trial = (window.soundTrial = { steps: [], loops: 0 });
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      if (
        this instanceof GainNode &&
        node instanceof GainNode &&
        links.get(node) instanceof DynamicsCompressorNode &&
        !trial.traffic
      ) {
        trial.traffic = this;
      }
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const first = links.get(this),
        next = links.get(first);
      if (this.loop && first?.type === 'bandpass' && first.frequency.value === 3640) {
        trial.fryer = next;
        trial.loops++;
      }
      if (this.loop && first?.type === 'bandpass' && first.frequency.value === 2250) {
        trial.rain = links.get(next);
        trial.ambience = links.get(trial.rain);
      }
      if (this.buffer?.sampleRate === 24000 && first instanceof GainNode && next instanceof StereoPannerNode) {
        trial.steps.push(this.buffer.duration);
        trial.effects = links.get(next);
      }
      return start.apply(this, args);
    };
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const read = () =>
    page.evaluate(() => {
      const t = window.soundTrial;
      return {
        fryer: t.fryer?.gain.value ?? 0,
        loops: t.loops,
        rain: t.rain.gain.value,
        traffic: t.traffic?.gain.value,
        steps: t.steps.slice(-3),
      };
    });
  await arrive(chipShop.approach, pepas, () => window.scene?.getObjectByName('Pepas_Counter'));
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
  await page.mouse.click(700, 420);
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.995 && window.soundTrial.rain);
  const open = await read();
  assert.equal(open.loops, 0);
  await walk(chipShop.point(0, -0.36));
  await page.waitForTimeout(500);
  const door = await read();
  await walk(chipShop.entry);
  await walk(shopPoint(0.84, -3.49));
  await page.waitForTimeout(650);
  const inside = await read();
  console.log({ open, door, inside });
  assert.ok(open.traffic > door.traffic && door.traffic > inside.traffic && inside.traffic < 0.25);
  assert.ok(open.rain > door.rain && door.rain > inside.rain);
  assert.ok(inside.fryer > 0.1 && inside.fryer > door.fryer && door.fryer > 0);
  assert.ok(inside.steps.length === 3 && inside.steps.every((t) => t < 0.134));
  await shot('counter');
  await walk(chipShop.entry);
  await walk(chipShop.approach);
  await page.keyboard.press('h');
  for (let i = 0; i < 10; i++) {
    await button('Enter Pepas (E)').waitFor();
    await page.keyboard.press('e');
    await button('Back to Naamsestraat (E)').waitFor();
    await page.keyboard.press('e');
  }
  await page.waitForTimeout(900);
  const street = await read();
  console.log('After ten visits', street);
  assert.equal(street.loops, 1);
  assert.ok(street.fryer < 0.00001 && street.traffic > 0.99 && street.rain > 0.1);
  await page.keyboard.press('e');
  await button('Back to Naamsestraat (E)').waitFor();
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
    () => window.soundTrial.effects.gain.value < 0.0001 && window.soundTrial.ambience.gain.value < 0.0001,
  );
  await shot('muted');
  await tap(mute);
  await page.waitForFunction(
    () => window.soundTrial.effects.gain.value > 0.1 && window.soundTrial.ambience.gain.value > 0.1,
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual(
    await page.evaluate(() => [localStorage['leuven.postcards'], localStorage['leuven.shopfronts.v1']]),
    ['["Rechtestraat"]', '["acco"]'],
  );
  console.log('Tile, fryer, traffic, rain, exit, rapid crossings, touch mute, unmute and saves passed');
});
