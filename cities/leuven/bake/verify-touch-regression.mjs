import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8797', out = 'shots/touch-regression'] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname), 'Use a local production build');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? (process.env.CI ? undefined : 'chrome'),
  args: ['--enable-unsafe-swiftshader'],
});
// Keep the full WebGL drawing path on software runners. Use fewer physical
// pixels for the same touch targets and allow for slow shader compilation.
const page = await browser.newPage({
  viewport: { width: 360, height: 740 },
  deviceScaleFactor: process.env.CI ? 0.5 : 1,
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(120000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const cdp = await page.context().newCDPSession(page);
const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
const button = (name) => page.getByRole('button', { name, exact: true });
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 85 });
const position = () => page.evaluate(() => {
  const { x, y, z } = window.lb.U.uTorch.value;
  return { x, y, z };
});

async function point(locator, id, fraction = 0.5) {
  await locator.waitFor();
  const box = await locator.boundingBox();
  assert.ok(box);
  return { id, x: box.x + box.width / 2, y: box.y + box.height * fraction };
}
async function advance(seconds) {
  const at = await page.evaluate(() => window.lb.e.time);
  await page.waitForFunction((end) => window.lb.e.time >= end, at + seconds);
}
async function walk() {
  const start = await position();
  const centre = await point(page.locator('.street-pad'), 1);
  await touch('touchStart', [centre]);
  await touch('touchMove', [{ ...centre, y: centre.y - 28 }]);
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) >= 2;
  }, start);
  await touch('touchEnd');
  await advance(0.1);
  const stop = await position();
  await advance(0.3);
  const after = await position();
  assert.ok(Math.hypot(stop.x - after.x, stop.z - after.z) < 0.02, 'Movement stuck after touch release');
  console.log('Portrait walk and stop', Math.hypot(start.x - stop.x, start.z - stop.z), 'm');
  await shot('portrait');
}

async function chord() {
  await button('Explore').tap();
  await button('Play organ · Sint-Michielskerk').tap();
  const keys = await Promise.all([point(button('Play C'), 1, 0.84), point(button('Play G'), 2, 0.84)]);
  await page.evaluate(() => {
    window.tones = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      // Passing traffic also uses custom waves, with motor fundamentals
      // below 110 Hz. Keep listening for all organ notes in the chord's
      // register, including any unexpected or duplicate notes.
      if (this.type === 'custom' && this.frequency.value > 150) {
        const voice = { hz: this.frequency.value, ended: false, node: this };
        window.tones.push(voice);
        this.addEventListener('ended', () => { voice.ended = true; });
      }
      return start.apply(this, args);
    };
  });
  await touch('touchStart', keys);
  await page.waitForFunction(() => document.querySelectorAll('.organ-console button.lit').length === 2);
  const notes = await page.evaluate(() => window.tones.filter((t) => !t.ended).map((t) => Math.round(t.hz)).sort());
  assert.deepEqual(notes, [262, 392], 'C and G must sound together');
  await shot('chord');
  await touch('touchEnd');
  // Neither pointer release nor Web Audio's ended event requires another
  // WebGL frame. On software renderers even a single frame may be very slow.
  await page.waitForFunction(() => !document.querySelector('.organ-console button.lit') &&
    window.tones.every((t) => t.ended), undefined, { polling: 100 });
  console.log('Two fingers, both voices released', notes, 'Hz');
  await button('Leave organ').tap();
  await button('Exit church (Z)').tap();
}

async function liftReleased() {
  // The canopy takes time to settle. Thermals may still cause a rise, but
  // the Lift button must release and the assisted climb must taper away.
  await advance(0.2);
  assert.equal(await button('Lift').evaluate((el) => el.classList.contains('held')), false,
    'Stuck input on Lift after touch release');
  await advance(0.5);
  const rate = parseFloat(await page.locator('.glide-rate strong').innerText());
  assert.ok(rate < 6.5, 'Lift still driving the climb after release');
}
async function lift() {
  await page.setViewportSize({ width: 740, height: 360 });
  await button('Explore').tap();
  await button('Paraglide').tap();
  const finger = await point(button('Lift'), 1);
  const launch = await position();
  await touch('touchStart', [finger]);
  await page.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 5, launch.y);
  await page.locator('.glide-controls button.held').waitFor();
  await shot('landscape');
  await touch('touchEnd');
  await liftReleased();
  console.log('Landscape lift and release', (await position()).y - launch.y, 'm');

  // Deliver a real touchEnd but suppress the corresponding pointer release
  // and its capture fallback. Run exactly the same assertion against it.
  await page.evaluate(() => {
    window.dropped = [];
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      window.addEventListener(name, (event) => {
        if (event.pointerType === 'touch' && event.target.closest('.glide-controls')) {
          window.dropped.push(event.type);
          event.stopImmediatePropagation();
        }
      }, true);
    }
  });
  await touch('touchStart', [finger]);
  await page.locator('.glide-controls button.held').waitFor();
  await touch('touchEnd');
  await assert.rejects(liftReleased, { code: 'ERR_ASSERTION', message: /Stuck input on Lift/ });
  const dropped = await page.evaluate(() => window.dropped);
  assert.ok(dropped.includes('pointerup'));
  console.log('Detected stuck Lift when release events were dropped', dropped);
}

try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  console.log('Touch renderer', await page.evaluate(() => window.lb.e.diag()));
  await walk();
  await chord();
  await lift();
  assert.deepEqual(errors, []);
} catch (error) {
  const voices = await page.evaluate(() => ({
    lit: document.querySelectorAll('.organ-console button.lit').length,
    voices: window.tones?.map(({ hz, ended, node }) => ({ hz, ended, state: node.context.state, time: node.context.currentTime })),
  })).catch(() => undefined);
  console.error('Organ state', voices);
  await shot('failed').catch(console.error);
  await writeFile(join(out, 'failure.txt'), [page.url(), error.stack, JSON.stringify(voices), ...errors].join('\n'));
  throw error;
} finally {
  await browser.close();
}
