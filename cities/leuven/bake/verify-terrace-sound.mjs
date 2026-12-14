import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-tables'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  const page = await b.newPage({ viewport: { width: 1140, height: 700 } });
  const errors = [];
  let requests = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (req.url().includes('Terras.mp3')) requests++;
  });
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.street.audio.v1', JSON.stringify({ ambience: 0 }));
    const a = (window.tables = { events: [] });
    const links = new WeakMap(),
      connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start;
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      return connect.call(this, node, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const d = this.buffer?.duration;
      if (Math.abs(d - 32) < 0.06) {
        const env = links.get(this),
          filter = links.get(env);
        a.gain = links.get(filter);
        a.pan = links.get(a.gain);
        a.output = links.get(a.pan);
        a.ctx = this.context;
        a.events.push({ time: a.ctx.currentTime, kind: 'crowd', offset: args[1], speed: this.playbackRate.value });
      }
      if (Math.abs(d - 0.83) < 0.001 || Math.abs(d - 0.44) < 0.001)
        a.events.push({ time: this.context.currentTime, kind: d > 0.6 ? 'glass' : 'plate' });
      return start.apply(this, args);
    };
  });
  const time = async (hour) => page.clock.setFixedTime(new Date('2026-07-12T' + hour + ':00:00Z'));
  await time('18');
  await page.goto(origin + '/?roam=-53,153,-1.978', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  const settings = page.locator('.roam-options > summary');
  await settings.click();
  await page.getByLabel('Street lighting').selectOption('live');
  await page.locator('.street-audio > summary').click();
  await page.waitForTimeout(1100);
  assert.equal(requests, 0);
  await page.getByLabel('Ambience volume').fill('45');
  await settings.click();
  const snapshot = () =>
    page.evaluate(() => {
      const { gain, pan, output, events } = window.tables;
      const { uHour, uTorch } = window.lb.U;
      return {
        hour: uHour.value,
        x: uTorch.value.x,
        z: uTorch.value.z,
        gain: gain?.gain.value,
        master: output?.gain.value,
        at: [pan?.positionX.value, pan?.positionZ.value],
        events,
      };
    });
  await page.waitForFunction(() => window.tables.events.some((e) => e.kind === 'crowd'), null, { timeout: 15000 });
  await page.waitForTimeout(1900);
  const eve = await snapshot();
  console.log('Dinner', eve);
  await page.screenshot({ path: join(out, 'evening.jpg') });
  await page.waitForFunction(() => window.tables.events.some((e) => e.kind !== 'crowd'));
  await time('05');
  await page.waitForTimeout(2300);
  const morning = await snapshot();
  console.log('Morning', morning.hour, morning.gain);
  await time('18');
  await page.waitForFunction(() => window.tables.events.filter((e) => e.kind === 'crowd').length >= 2);
  const second = await snapshot();
  const voices = second.events.filter((e) => e.kind === 'crowd');
  assert.ok(Math.abs(voices[0].offset - voices[1].offset) > 3);
  assert.ok(eve.gain > 0.08 && morning.gain > 0 && morning.gain < eve.gain * 0.26);
  await settings.click();
  await page.getByLabel('Effects volume').fill('0');
  await page.waitForTimeout(300);
  assert.ok((await snapshot()).master > 0.19);
  await page.getByLabel('Mute all').check();
  await page.waitForTimeout(300);
  assert.ok((await snapshot()).master < 0.001);
  await page.getByLabel('Mute all').uncheck();
  await settings.click();
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.lb.U.uTorch.value.x > -13, null, { timeout: 18000 });
  await page.keyboard.up('w');
  await page.waitForTimeout(1550);
  const lane = await snapshot();
  console.log('Zeelstraat', lane);
  await page.screenshot({ path: join(out, 'lane.jpg') });
  assert.ok(lane.gain < eve.gain * 0.15);
  assert.equal(requests, 1);
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.waitForFunction(() => window.tables.ctx.state === 'closed');
  assert.deepEqual(errors, []);
  console.log('Quiet morning, dinner, different excerpts, tableware, walk, mute, one download and map exit passed');
} finally {
  await b.close();
}
