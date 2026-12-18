import assert from 'node:assert/strict';
import { domusDoor, taproom } from '../../../shared/domus.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = taproom.at;
await verifyWalkIn({
  name: 'Domus',
  site: domusDoor,
  room: taproom,
  mesh: 'Domus_Room',
  explore: 'taproom',
  enter: 'Enter Domus (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(0.38, -10.71),
  small: true,
  async tour({ page, walk, aim, shot, frames, inside, lighting }) {
    await walk(taproom.point(0, -2));
    await walk(at(0, -5.24));
    await walk(at(0.08, -9.83));
    assert.ok(await inside());
    assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
    await aim(at(0.08, -11.71), 0.19);
    await page.evaluate(() => {
      const rack = window.scene.getObjectByName('Domus_Goblets');
      const { e } = window.lb;
      const material = rack.material;
      const matte = material.clone();
      matte.customProgramCacheKey = () => 'Rack without highlights';
      matte.onBeforeCompile = function (shader, renderer) {
        material.onBeforeCompile.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace('float highlight=glint*', 'float highlight=0.*');
      };
      // Render both versions without advancing the simulation or moving the eye.
      window.highlights = () =>
        new Promise((resolve) => {
          const draw = e.post.render;
          e.post.render = function (...args) {
            e.post.render = draw;
            const canvas = document.createElement('canvas');
            canvas.width = e.canvas.width;
            canvas.height = e.canvas.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            function frame(surface) {
              rack.material = surface;
              draw.apply(e.post, args);
              ctx.drawImage(e.canvas, 0, 0);
              return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            }
            const flat = frame(matte),
              lit = frame(material);
            let pixels = 0,
              peak = 0;
            for (let i = 0; i < lit.length; i += 4) {
              const gain = lit[i] - flat[i];
              if (gain > 16) pixels++;
              peak = Math.max(peak, gain);
            }
            resolve({ pixels, peak });
          };
        });
      window.recordRack = () => {
        const draws = new Map(),
          render = rack.onBeforeRender;
        rack.onBeforeRender = function (...args) {
          render.apply(this, args);
          draws.set(e.time, (draws.get(e.time) ?? 0) + 1);
        };
        window.finishRack = () => {
          rack.onBeforeRender = render;
          matte.dispose();
          return [draws.size, Math.max(...draws.values())];
        };
      };
    });
    for (const light of ['day', 'dusk']) {
      await lighting(light);
      for (const x of [-0.69, 0.74]) {
        await walk(at(x, -9.66));
        await aim(at(0, -10.9), 0.29);
        await page.waitForTimeout(360);
        const gleam = await page.evaluate(() => window.highlights());
        console.log(light, x, gleam);
        await shot(light + (x < 0 ? '-left' : '-right'));
        assert.ok(gleam.pixels > 100 && gleam.peak > 35);
      }
    }
    await walk(at(-0.14, -9.61));
    await aim(at(0.08, -11.71), 0.19);
    await shot('taps');
    await page.evaluate(() => window.recordRack());
    await frames('Hanging glasses');
    const [count, max] = await page.evaluate(() => window.finishRack());
    console.log('Rack frames and peak draws', count, max);
    assert.ok(count >= 60);
    assert.equal(max, 1);
    await walk(taproom.point(0, -4));
    await walk(taproom.approach);
    assert.ok(!(await inside()));
  },
  async revisit({ page, origin, shot, button }) {
    await page.goto(origin + '/?roam=175.05796,133.99478,2.36841&camera=first&pitch=0.19&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.waitForTimeout(600);
    await shot('phone-rack');
  },
});
