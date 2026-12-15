import assert from 'node:assert/strict';
import { breweryArrival, localBrewery, visitorPoint as point } from '../../../shared/stella.ts';
import { streetWalk } from './streetWalk.mjs';

// Observe the actual Web Audio sources without changing playback.
function listen() {
  const sources = (window.exhibits = []);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.loop && this.buffer?.sampleRate === 16000 && this.buffer.length === 48000) {
      const row = { ended: false, buffer: this.buffer, ctx: this.context };
      sources.push(row);
      this.addEventListener('ended', () => (row.ended = true));
    }
    return start.apply(this, args);
  };
}
await streetWalk('stella-batch', async ({ page, arrive, walk, aim, position, shot }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.addInitScript(listen);
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(breweryArrival, point(0, 0), () => window.scene?.getObjectByName('Mout'), true);
  const caption = (label) =>
    page.waitForFunction((label) => document.querySelector('.street-head span')?.textContent.includes(label), label, {
      timeout: 30000,
    });
  async function check(name, text) {
    await caption(text);
    await page.waitForTimeout(525);
    await shot(name);
    const sample = await page.evaluate(() => {
      const track = window.exhibits.at(-1),
        root = window.scene.getObjectByName('Mout');
      const part = (name) => root.getObjectByName(name);
      const data = track?.buffer.getChannelData(0);
      return {
        label: document.querySelector('.street-head span').textContent,
        count: window.exhibits.length,
        live: window.exhibits.filter((row) => !row.ended && row.ctx.state === 'running').length,
        peak: data?.reduce((p, x) => Math.max(p, Math.abs(x)), 0),
        rotor: part('Moutrol').rotation.x,
        grain: part('Korrel').count,
        blue: part('Water').visible,
        mix: part('Beslag').scale.y,
        wort: part('Wort').scale.y,
      };
    });
    console.log(name, sample);
    assert.ok(sample.label.includes(text) && sample.peak > 0.05 && sample.live === 1);
    return sample;
  }
  await walk(point(0, 10.87));
  await page.keyboard.press('h');
  await aim(point(-4, 10.87), -0.024);
  const grain = await check('malt', 'Grain rolls');
  const water = await check('water', 'Water swirls');
  const basket = await check('sieve', 'screen catches');
  const wort = await check('wort', 'Wort collects');
  assert.equal(grain.count, 1);
  assert.ok(grain.rotor > 0 && grain.grain > 0 && !grain.blue);
  assert.ok(water.rotor > grain.rotor && water.grain > 0 && water.blue && water.mix > 0.04);
  assert.ok(basket.grain > 0 && !basket.blue);
  assert.ok(wort.wort > basket.wort && wort.mix < basket.mix);
  assert.equal(wort.count - grain.count, 2);
  await caption('Follow the amber pipe');
  await page.keyboard.press('h');
  await walk(breweryArrival);
  assert.ok(localBrewery(await position()).depth < -4.1);
  assert.ok(await page.evaluate(() => window.exhibits.every((x) => x.ended)));
});
