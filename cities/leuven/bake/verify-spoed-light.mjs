import assert from 'node:assert/strict';
import { emergencyRoom as room } from '../../../shared/spoed.ts';
import { lightingWalk } from './lightingWalk.mjs';

await lightingWalk('Spoed at dusk', async ({ page, arrive, walk, aim, select, shot, phone }) => {
  const door = room.at(0, -12.39);
  async function settings(tier) {
    await select('Resolution', tier);
    await select('Street lighting', 'dusk');
    await select('Travel motion', 'reduced');
    await select('Weather', 'rain');
    await page.waitForFunction(
      () =>
        window.lb.U.uShower.value > 0.85 &&
        window.lb.U.uWet.value > 0.6 &&
        window.scene.getObjectByName('Spoed_West_Screen'),
    );
    await page.waitForTimeout(620);
    const ready = await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      window.exposures = [];
      post.render = function (scene, cam, options) {
        window.exposures.push(options.expo);
        return render.call(this, scene, cam, options);
      };
      return {
        wet: window.lb.U.uWet.value,
        glass: window.scene.getObjectByName('Spoed_West_Screen').material.customProgramCacheKey(),
        tier: window.lb.e.quality,
      };
    });
    console.log(ready);
    assert.ok(ready.wet > 0.3);
    assert.equal(ready.glass, 'Spoed sliding glass');
    assert.equal(ready.tier, tier);
  }
  async function tour(tier) {
    await walk(room.at(0, -2.16));
    await aim(door, -0.385);
    await shot(tier + '-wet');
    // Keep the street, sky, lens and camera fixed while drying the floor alone.
    const delta = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const { e } = window.lb;
          const render = e.post.render;
          e.post.render = function (scene, camera, ...args) {
            this.render = render;
            const material = scene.getObjectByName('Spoed_Room').material;
            const wet = e.r.properties.get(material).uniforms.bayWet;
            const initial = wet.value;
            const canvas = document.createElement('canvas');
            const w = (canvas.width = e.canvas.width),
              h = (canvas.height = e.canvas.height);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const draw = (value) => {
              wet.value = value;
              render.call(this, scene, camera, ...args);
              ctx.drawImage(e.canvas, 0, 0);
              return ctx.getImageData(0, 0, w, h).data;
            };
            try {
              const dry = draw(0),
                soaked = draw(initial);
              let dark = 0,
                gleam = 0;
              for (let i = 4 * w * Math.ceil(h * 0.55); i < dry.length; i += 4) {
                const d = soaked[i + 1] - dry[i + 1];
                if (d < -6) dark++;
                if (d > 6) gleam++;
              }
              resolve({ dark, gleam });
            } finally {
              wet.value = initial;
            }
          };
        }),
    );
    console.log(tier, delta);
    assert.ok(delta.dark > 200 && delta.gleam > 4);
    await walk(room.at(0, -6.7));
    await aim(room.at(-6, -7.95), -0.13);
    await shot(tier + '-units');
    await walk(room.at(0.2, -8.29));
    for (let i = -6; i <= 6; i++) {
      await aim(room.at(i * 0.3, -12.39), 0.035);
      await page.waitForTimeout(70);
      if (i % 3 === 0) await shot(tier + '-glass' + i);
    }
    await walk(room.at(0, -11.96));
    await aim(room.entry, 0.04);
    await shot(tier + '-threshold');
    await walk(room.entry);
    await aim(room.at(0, -19.3), -0.07);
    await shot(tier + '-inside');
    await walk(room.at(0, -8.41));
    await aim(room.approach, -0.277);
    await shot(tier + '-exit');
    const range = await page.evaluate(() => [
      window.exposures.length,
      Math.min(...window.exposures),
      Math.max(...window.exposures),
    ]);
    console.log(tier, 'frames and exposure', range);
    assert.ok(range[0] > 25 && range[2] - range[1] < 0.04);
  }
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(room.approach, door, () => window.scene.getObjectByName('Spoed_Room'));
  await select('Weather', 'clear');
  await select('Street lighting', 'dusk');
  await select('Travel motion', 'reduced');
  await walk(room.at(0, -2.16));
  await aim(door, -0.385);
  await shot('dry');
  await settings('high');
  await tour('high');
  await phone(room.approach, door);
  await page.keyboard.press('h');
  await settings('mini');
  await tour('mini');
});
