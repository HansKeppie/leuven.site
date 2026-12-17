import assert from 'node:assert/strict';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const before = process.env.BASELINE === '1';
const till = shopPoint(0.67, -4.55);
await verifyWalkIn({
  name: 'Pepas Vegan Frituur',
  site: pepas,
  room: chipShop,
  mesh: 'Pepas_Counter',
  explore: 'fritkot',
  enter: 'Enter Pepas (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: -1.6, z: 335.5, yaw: -2.83 },
  lookAt: till,
  async tour({ page, walk, aim, shot, lighting, inside }) {
    await page.evaluate(() => {
      const { post, canvas } = window.lb.e,
        render = post.render;
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      ctx.canvas.width = 40;
      ctx.canvas.height = 24;
      window.samples = [];
      post.render = function (scene, cam, o) {
        const ret = render.call(this, scene, cam, o);
        if (!window.record) return ret;
        const frame = { gain: o.expo, base: 1.44 + 0.24 * o.night };
        if (window.probe) {
          ctx.drawImage(canvas, 0, 0, 40, 24);
          const pixels = ctx.getImageData(0, 0, 40, 24).data;
          let total = 0,
            high = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            const y = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
            total += y;
            if (y >= 251) high++;
          }
          window.probe = { mean: Math.round(total / 960), white: high };
        }
        window.samples.push(frame);
        return ret;
      };
    });
    async function probe(label) {
      await page.waitForTimeout(1200);
      await page.evaluate(() => {
        window.probe = true;
      });
      await page.waitForFunction(() => window.probe?.mean > 0);
      const result = await page.evaluate(() => {
        const sample = window.samples.at(-1),
          stats = window.probe;
        window.probe = false;
        return { ...stats, ratio: sample.gain / sample.base };
      });
      console.log(label, result);
      assert.ok(result.white < 160 && result.mean > 10);
      await shot(label);
      return result.ratio;
    }
    for (const [phase, weather] of [
      ['day', 'clear'],
      ['day', 'rain'],
      ['dusk', 'clear'],
    ]) {
      const mode = phase + '-' + weather;
      await lighting(phase);
      await page.getByLabel('Weather', { exact: true }).selectOption(weather, { force: true });
      await aim(pepas, 0.05);
      await page.waitForTimeout(1600);
      await page.evaluate(() => {
        window.samples = [];
        window.record = true;
      });
      const outside = await probe(mode + '-outside');
      await walk(chipShop.entry);
      assert.equal(await inside(), true);
      await aim(till, -0.09);
      const counter = await probe(mode + '-counter');
      await aim(chipShop.approach, 0);
      const back = await probe(mode + '-door');
      await walk(chipShop.approach);
      assert.equal(await inside(), false);
      const end = await probe(mode + '-return');
      const step = await page.evaluate(() => {
        window.record = false;
        const gains = window.samples.map((s) => s.gain / s.base);
        return Math.max(...gains.slice(1).map((g, i) => Math.abs(g - gains[i])));
      });
      console.log(mode, 'largest gain step', step);
      if (before) continue;
      assert.ok(Math.abs(outside - 1) < 0.001 && Math.abs(end - 1) < 0.001);
      assert.ok(step < 0.03);
      if (phase === 'day') {
        assert.ok(counter > 1.045);
        assert.ok(back < counter - 0.02);
      }
    }
  },
});
