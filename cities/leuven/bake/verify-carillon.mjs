import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-carillon'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
async function play(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 360, height: 740 } : { width: 1280, height: 800 },
    isMobile: touch,
    hasTouch: touch,
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const press = (name) => (touch ? button(name).tap() : button(name).click());
  const shot = (name) =>
    page.screenshot({ path: join(out, (touch ? 'touch-' : 'desktop-') + name + '.jpg'), quality: 90 });
  page.setDefaultTimeout(28000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  try {
    await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
    await press('Explore');
    await page.locator('.roam-guide input[type=search]').first().fill('carillon');
    await press('Lookout');
    await button('Carillon').waitFor();
    await button('Reading room (F)').waitFor();
    await shot('tower');
    await press('Carillon');
    const panel = page.locator('dialog.carillon');
    await panel.waitFor();
    await page.evaluate(() => {
      window.chimes = [];
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        if (this.type === 'sine') {
          const voice = { hz: this.frequency.value, ended: false };
          window.chimes.push(voice);
          this.addEventListener('ended', () => {
            voice.ended = true;
          });
        }
        return start.apply(this, args);
      };
    });
    const tune = ['C', 'E', 'D', 'G', 'C'];
    for (const [i, note] of tune.entries()) {
      if (touch) await press('Ring bell ' + note);
      else await page.keyboard.press('Digit' + ('CDEG'.indexOf(note) + 1));
      assert.equal(await panel.locator('.played').count(), i + 1);
      if (i === 1) await shot('playing');
    }
    await panel.getByText('Melody complete').waitFor();
    await shot('played');
    const primes = await page.evaluate(() =>
      window.chimes.filter((v) => [262, 294, 330, 392].includes(Math.round(v.hz))).map((v) => Math.round(v.hz)),
    );
    assert.deepEqual(primes, [262, 330, 294, 392, 262]);
    if (touch) await press('Leave carillon');
    else await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    if (touch) await press('Zipline');
    else await page.keyboard.press('KeyZ');
    await page.locator('.street-head span').first().filter({ hasText: 'Zipline' }).waitFor();
    await shot('zipline');
    await page.locator('.street-head span').first().filter({ hasText: 'Free roam' }).waitFor();
    assert.equal(await button('Carillon').isVisible(), false);
    await page.waitForFunction(() =>
      window.chimes.filter((v) => [262, 294, 330, 392].includes(Math.round(v.hz))).every((v) => v.ended),
    );
    console.log(touch ? 'Touch' : 'Keyboard', primes, 'all ended, returned to the square');
  } catch (e) {
    await shot('failed');
    throw e;
  } finally {
    await page.close();
  }
}
try {
  await play(false);
  await play(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
