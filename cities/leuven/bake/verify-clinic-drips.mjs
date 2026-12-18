import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { platformPoint as at } from '../../../shared/gasthuisberg.ts';

function compare() {
  return new Promise((resolve) => {
    const { e } = window.lb;
    const render = e.post.render;
    e.post.render = function (scene, camera, ...args) {
      this.render = render;
      const drops = scene.getObjectByName('Gasthuisberg canopy drips');
      const canvas = document.createElement('canvas'),
        w = (canvas.width = e.canvas.width),
        h = (canvas.height = e.canvas.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const draw = (s) => {
        drops.visible = s;
        render.call(this, scene, camera, ...args);
        ctx.drawImage(e.canvas, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      try {
        const sheltered = draw(false),
          open = draw(true);
        let pixels = 0;
        for (let i = 0; i < open.length; i += 4) {
          const delta = open[i] - sheltered[i];
          if (Math.abs(delta) > 8) pixels++;
        }
        resolve({ pixels, count: drops.count });
      } finally {
        drops.visible = true;
        render.call(this, scene, camera, ...args);
      }
    };
  });
}
await lightingWalk('Rain at Gasthuisberg', async ({ page, arrive, phone, select, shot, aim, walk }) => {
  const here = at(-3, 0.58),
    target = at(2.4, 2.1);
  await arrive(here, target);
  for (const tier of ['high', 'mini']) {
    if (tier === 'mini') {
      await phone(here, target);
      await walk(here);
    }
    await select('Resolution', tier);
    await select('Street lighting', 'night');
    await select('Travel motion', 'full');
    await select('Weather', 'rain');
    await aim(target, 0.04);
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.9996);
    await shot(tier + '-rain');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      seen.push(await page.evaluate(compare));
      await page.waitForTimeout(125);
    }
    const limit = tier === 'mini' ? 18 : 36;
    console.log(tier, seen);
    assert.ok(seen.every((s) => s.count <= 3 * limit));
    assert.ok(seen.some((s) => s.pixels > 20));
    await aim(target, -0.53);
    await shot(tier + '-drops');
    await select('Travel motion', 'reduced');
    const state = () =>
      page.evaluate(() => {
        const m = window.scene.getObjectByName('Gasthuisberg canopy drips');
        return { n: m.count, revision: m.instanceMatrix.version };
      });
    await page.waitForTimeout(250);
    const still = await state();
    await page.waitForTimeout(410);
    assert.equal(still.n, limit);
    assert.deepEqual(await state(), still);
    await select('Travel motion', 'full');
    await select('Weather', 'clear');
    await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
    const visible = () => window.scene.getObjectByName('Gasthuisberg canopy drips').visible;
    assert.ok(await page.evaluate(visible));
    await shot(tier + '-last');
    await page.waitForFunction(() => !window.scene.getObjectByName('Gasthuisberg canopy drips').visible, null, {
      timeout: 5000,
    });
  }
});
