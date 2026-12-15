import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { churchArrival } from '../../../shared/sintMichiel.ts';

const [origin = 'http://127.0.0.1:8797'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 840, height: 565 } });
const issues = [];
page.on('pageerror', (err) => issues.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const walk = async (key, until) => {
  await page.keyboard.down(key);
  try { await until(); }
  finally { await page.keyboard.up(key); }
};
async function levels(label, traffic, ambience = 0.45 ** 2, effects = 0.8 ** 2) {
  await page.waitForFunction(([traffic, ambience, effects]) => {
    const s = window.sound;
    return s.road && s.local &&
      Math.abs(s.road.gain.value - traffic) < 0.003 &&
      Math.abs(s.environment.gain.value - ambience) < 0.001 &&
      Math.abs(s.local.gain.value - effects) < 0.001;
  }, [traffic, ambience, effects], { timeout: 10000 });
  console.log(label, await page.evaluate(() => {
    const s = window.sound;
    return [s.road, s.environment, s.local].map((n) => +n.gain.value.toFixed(3));
  }));
}
async function soundSettings(change) {
  const panel = page.locator('.roam-options > summary');
  await panel.click();
  const audio = page.locator('.street-audio');
  if (!await audio.evaluate((el) => el.open)) await audio.locator('summary').click();
  await change();
  await panel.click();
}

try {
  // Observe real source starts and their destination gains. Do not replace
  // the graph, advance its clock, or inject a test tone.
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    const s = window.sound = { steps: [], notes: [], vehicles: 0 };
    const links = new WeakMap();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      links.set(this, node);
      if (this instanceof PannerNode && [2.45, 4.4].some((d) => Math.abs(d - this.refDistance) < 0.001)) {
        s.vehicles++;
        s.road = node;
        s.environment = links.get(node);
      }
      return connect.call(this, node, ...args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const gain = links.get(this), pan = links.get(gain);
      if (this.buffer?.sampleRate === 24000 && pan instanceof StereoPannerNode) {
        s.steps.push(gain.gain.value);
        s.local = links.get(pan);
      }
      return start.apply(this, args);
    };
    const play = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      const envelope = links.get(links.get(this));
      const pan = links.get(envelope);
      if (pan instanceof StereoPannerNode && links.get(links.get(pan)) === s.local) {
        s.notes.push(this.frequency.value);
        s.envelope = envelope;
      }
      return play.apply(this, args);
    };
  });
  const { x, z, yaw } = churchArrival;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  const outside = button('Enter church (E)'), inside = button('Exit church (Z)');
  await outside.waitFor();
  await walk('w', () => page.waitForFunction(() => window.sound.steps.length >= 2));
  console.log('Road, ambience and effects gains');
  await levels('Naamsestraat', 1);
  for (let visit = 1; visit <= 3; visit++) {
    // Leaving through the doors turns the camera towards the street.
    await walk(visit === 1 ? 'w' : 's', () => inside.waitFor());
    await levels('Nave ' + visit, 0.08);
    const count = await page.evaluate(() => window.sound.steps.length);
    await walk('w', () => page.waitForFunction((count) => window.sound.steps.length >= count + 2, count));
    const steps = await page.evaluate((count) => window.sound.steps.slice(count), count);
    assert.ok(steps.every((v) => v > 0.68));
    if (visit === 1) {
      await button('Play organ (E)').click();
      await button('Leave organ').waitFor();
      await page.keyboard.down('a');
      await page.waitForFunction(() => window.sound.envelope?.gain.value > 0.08);
      await levels('Held organ note', 0.08);
      await page.keyboard.up('a');
      await button('Leave organ').click();
      await page.locator('.street-ui.playing-organ').waitFor({ state: 'detached' });
    }
    if (visit === 2) {
      const mute = page.getByRole('checkbox', { name: 'Mute all' });
      await soundSettings(() => mute.check());
      await levels('Muted', 0.08, 0, 0);
      await soundSettings(() => mute.uncheck());
      await levels('Unmuted', 0.08);
    }
    await walk('s', () => outside.waitFor());
    await levels('Outside ' + visit, 1);
  }
  const sample = await page.evaluate(() => {
    const s = window.sound;
    return { vehicles: s.vehicles, notes: s.notes, footsteps: s.steps.length };
  });
  console.log(sample);
  assert.ok(sample.vehicles > 0 && sample.notes.some((hz) => Math.abs(hz - 261.626) < 0.01));
  await button('Map').click();
  await page.waitForFunction(() => window.sound.road.context.state === 'closed');
  assert.deepEqual(issues, []);
} catch (error) {
  console.error(await page.evaluate(() => ({
    vehicles: window.sound.vehicles, steps: window.sound.steps.length, notes: window.sound.notes,
    road: window.sound.road?.gain.value, label: document.querySelector('.street-head')?.innerText,
  })));
  throw error;
} finally {
  await browser.close();
}
