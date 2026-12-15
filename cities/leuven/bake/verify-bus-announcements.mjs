import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('bus-announcements', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    window.tones = [];
    // Inspect the painted sign independently of the HTML status.
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...args) {
      if (this.canvas.width === 720 && this.canvas.height === 230) {
        if (y === 99) this.canvas.calls = [text];
        else if (y > 99) this.canvas.calls?.push(text);
      }
      return paint.call(this, text, x, y, ...args);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if ([698.46, 932.33].includes(+this.frequency.value.toFixed(2)))
        window.tones.push([+this.frequency.value.toFixed(2), args[0]]);
      return start.apply(this, args);
    };
  });
  const panel = page.locator('.bus-planner');
  const status = page.locator('.bus-announcement');
  await arrive({ x: 1013, z: -142 }, { x: 1000, z: -130 }, () => !document.querySelector('.bus-planner').hidden, true);
  await page.keyboard.press('h');
  async function board(sign, from) {
    await page.locator('.explore').click();
    if (!(await panel.evaluate((el) => el.open))) await panel.locator('summary').click();
    const line = panel.getByLabel('Line and direction');
    const option = await line.locator('option').filter({ hasText: sign }).textContent();
    await line.selectOption({ label: option.replace(/ +/g, ' ') });
    await panel.getByLabel('Boarding stop').selectOption({ label: from });
    await panel.getByRole('button', { name: 'Board at this stop' }).click();
    await status.filter({ hasText: 'At ' + from }).waitFor({ state: 'attached' });
  }
  async function sounds(name, checked) {
    const settings = page.locator('.roam-options > summary');
    await settings.click();
    if (!(await page.locator('.street-audio').evaluate((el) => el.open)))
      await page.locator('.street-audio summary').click();
    await page.getByLabel(name, { exact: true }).setChecked(checked);
    await settings.click();
    await page.locator('.street-look').focus();
  }
  async function check(label, stop, count, filename) {
    const prefix = label === 'EINDHALTE' ? 'Terminus' : label === 'HALTE' ? 'At' : 'Next stop';
    await status.filter({ hasText: prefix + ' ' + stop }).waitFor({ state: 'attached', timeout: 120000 });
    await page
      .locator('.bus-stop')
      .filter({ hasText: prefix + ' ' + stop })
      .waitFor();
    const result = await page.evaluate(() => {
      const screen = window.scene.getObjectByName('Volgende halte');
      const map = screen.material.map;
      const ctx = map.image.getContext('2d');
      const pixels = ctx.getImageData(0, 104, 720, 126).data;
      let white = 0,
        clipped = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] > 245 && pixels[i + 1] > 245 && pixels[i + 2] > 245) {
          white++;
          const x = (i / 4) % 720;
          if (x < 8 || x > 712 || i / 4 > 720 * 124) clipped++;
        }
      return { tones: window.tones, calls: map.image.calls, white, clipped, version: map.version };
    });
    console.log(filename, result);
    assert.equal(result.calls[0], label);
    assert.equal(result.calls.slice(1).join(' '), stop);
    assert.ok(result.white > 500);
    assert.equal(result.clipped, 0);
    assert.deepEqual(
      result.tones.map(([hz]) => hz),
      Array.from({ length: count }, () => [698.46, 932.33]).flat(),
    );
    for (let i = 0; i < result.tones.length; i += 2)
      assert.ok(Math.abs(result.tones[i + 1][1] - result.tones[i][1] - 0.18) < 0.01);
    await shot(filename);
  }
  await board('Wijgmaal Wijveld', 'Rustoord Remy');
  await check('VOLGENDE HALTE', 'Campus Vesalius', 1, 'next');
  await check('HALTE', 'Campus Vesalius', 1, 'arrived');
  await sounds('Mute all', true);
  await page.keyboard.press('z');
  await check('HALTE', 'Kleine Gevangenis', 1, 'muted');
  await sounds('Bus stop chime', false);
  await sounds('Mute all', false);
  await page.keyboard.press('z');
  await check('HALTE', 'Station perron 8', 1, 'disabled');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('leuven.street.audio.v1')).busChimes), false);
  await sounds('Bus stop chime', true);
  await page.keyboard.press('z');
  await check('HALTE', 'J.Stasstraat', 2, 'skipped');
  await page.keyboard.press('z');
  await check('HALTE', 'Rector De Somerplein perron B', 3, 'long');
  await board('Leuven Engels Plein', 'OPEK');
  await page.keyboard.press('z');
  await check('EINDHALTE', 'Engels Plein', 4, 'end');
  await page.keyboard.press('z');
  await check('EINDHALTE', 'Engels Plein', 4, 'held');
});
