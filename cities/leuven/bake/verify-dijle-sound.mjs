import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8797'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 800, height: 525 } });
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
async function walk(key, x) {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ x, key }) => {
      const current = window.lb.U.uTorch.value.x;
      return key === 'w' ? current < x : current > x;
    }, { x, key });
  } finally { await page.keyboard.up(key); }
}
async function measure(label) {
  await page.waitForTimeout(740);
  const reading = await page.evaluate(async () => {
    const s = window.water;
    const samples = new Float32Array(s.meters[0].fftSize);
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      await new Promise(requestAnimationFrame);
      // Combine channel power. A mono downmix would undercount the level
      // when the listener is at the bank and the current is to one side.
      for (const meter of s.meters) {
        meter.getFloatTimeDomainData(samples);
        sum += samples.reduce((a, x) => a + x * x, 0) / samples.length;
      }
    }
    const p = window.lb.U.uTorch.value;
    return {
      x: +p.x.toFixed(1), z: +p.z.toFixed(1), gain: +s.level.gain.value.toFixed(3),
      rms: +Math.sqrt(sum / 10).toFixed(5), starts: s.starts, stops: s.stops,
    };
  });
  console.log(label, reading);
  return reading;
}
async function output(level) {
  await page.waitForFunction((level) => Math.abs(window.water.ambience.gain.value - level) < 0.001, level);
}

try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ effects: 0, ambience: 0.55 }));
    const links = new WeakMap();
    const s = window.water = { starts: 0, stops: 0 };
    const connect = AudioNode.prototype.connect;
    const start = AudioBufferSourceNode.prototype.start;
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const level = links.get(this), pan = links.get(level);
      if (this.loop && this.buffer?.duration === 7 && pan instanceof PannerNode) {
        s.starts++;
        s.pan = pan;
        s.context = this.context;
        s.level = level;
        s.ambience = links.get(pan);
        const stereo = this.context.createChannelSplitter(2);
        connect.call(pan, stereo);
        s.meters = [0, 1].map((channel) => {
          const meter = this.context.createAnalyser();
          meter.fftSize = 2048;
          stereo.connect(meter, channel);
          return meter;
        });
        this.addEventListener('ended', () => { s.stops++; });
      }
      return start.apply(this, args);
    };
  });
  await page.goto(origin + '/?roam=-151.1,3.8,1.04719755&camera=first', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.keyboard.press('t');
  await page.waitForFunction(() => window.water.starts === 1, undefined, { timeout: 8000 });
  await page.waitForFunction(() => {
    const pan = window.water.pan;
    return Math.hypot(pan.positionX.value + 151.95, pan.positionZ.value - 6.46) < 0.02;
  }, undefined, { timeout: 3000 });
  await output(0.55 ** 2);
  const bank = await measure('South railing');
  assert.ok(bank.rms > 0.008 && bank.gain > 0.5);
  await walk('w', -156.5);
  const bridge = await measure('Bridge');
  assert.ok(bridge.rms > 0.004 && bridge.rms < bank.rms * 0.78);
  assert.equal(bridge.starts, 1);
  const options = page.locator('.roam-options > summary');
  await options.click();
  await page.locator('.street-audio > summary').click();
  const ambience = page.getByLabel('Ambience volume');
  const effects = page.getByLabel('Effects volume');
  const mute = page.getByRole('checkbox', { name: 'Mute all' });
  await effects.fill('90');
  await output(0.55 ** 2);
  await ambience.fill('0');
  await output(0);
  await page.waitForFunction(() => window.water.stops === 1);
  await ambience.fill('70');
  await output(0.7 ** 2);
  await page.waitForFunction(() => window.water.starts === 2);
  await mute.check();
  await output(0);
  await page.waitForFunction(() => window.water.stops === 2);
  await mute.uncheck();
  await output(0.7 ** 2);
  await page.waitForFunction(() => window.water.starts === 3);
  await options.click();
  await walk('w', -181);
  await page.waitForFunction(() => window.water.stops === 3);
  const next = await measure('Next block');
  assert.ok(next.gain < 0.002 && next.rms < 0.0001);
  await walk('s', -151.6);
  const back = await measure('Back at the railing');
  assert.equal(back.starts, back.stops + 1);
  assert.ok(back.rms > bridge.rms);
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.waitForFunction(() => window.water.context.state === 'closed');
  assert.deepEqual(issues, []);
} catch (error) {
  console.error(await page.evaluate(() => ({
    starts: window.water.starts, stops: window.water.stops, level: window.water.level?.gain.value,
    position: window.lb.U.uTorch.value.toArray(),
  })));
  throw error;
} finally {
  await browser.close();
}
