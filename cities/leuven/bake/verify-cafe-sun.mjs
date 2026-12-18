import assert from 'node:assert/strict';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = deWerf.point;
await verifyWalkIn({
  name: 'De Werf',
  small: true,
  site: werf,
  room: deWerf,
  mesh: 'Werf_Room',
  explore: 'knabbel',
  enter: 'Enter De Werf (E)',
  exit: 'Back to Hogeschoolplein (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(-1.96, -1.34),
  async tour({ page, walk, aim, shot, frames, inside, lighting }) {
    await walk(at(0, -2.62));
    await walk(at(-0.7, -2.68));
    assert.ok(await inside());
    await aim(at(-1.96, -1.34), -0.52);
    console.log(
      'Table',
      await page.evaluate(() => [window.cam.position.x, window.cam.position.z, window.cam.rotation.y]),
    );
    await page.evaluate(() => {
      const body = window.scene.getObjectByName('Werf_Room');
      const { e } = window.lb;
      window.ray = () => e.r.properties.get(body.material).uniforms.uCafeRay.value.toArray();
      window.compare = () =>
        new Promise((resolve) => {
          const post = e.post,
            draw = post.render;
          post.render = function (...args) {
            post.render = draw;
            const ray = e.r.properties.get(body.material).uniforms.uCafeRay.value;
            const gain = ray.z;
            const canvas = document.createElement('canvas');
            canvas.width = e.canvas.width;
            canvas.height = e.canvas.height;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            function frame() {
              draw.apply(post, args);
              context.drawImage(e.canvas, 0, 0);
              return context.getImageData(0, 0, canvas.width, canvas.height).data;
            }
            ray.z = 0;
            const shaded = frame();
            ray.z = gain;
            const lit = frame();
            let pixels = 0;
            for (let i = 0; i < lit.length; i += 4) if (lit[i] - shaded[i] > 12) pixels++;
            resolve({ pixels, ray: ray.toArray() });
          };
        });
    });
    assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
    const samples = [];
    for (const minute of [300, 336, 390]) {
      await page.clock.setFixedTime(new Date(Date.UTC(2026, 5, 21, 0, minute)));
      await lighting('live');
      await page.waitForTimeout(330);
      const photo = await page.evaluate(() => window.compare());
      assert.ok(photo.ray[2] > 0.5);
      samples.push(photo);
      console.log('UTC minutes', minute, photo);
      await shot('sun-' + minute);
    }
    assert.ok(samples[0].ray[1] < samples[1].ray[1] && samples[1].ray[1] < samples[2].ray[1]);
    await lighting('morning');
    await page.waitForTimeout(400);
    const morning = await page.evaluate(() => window.compare());
    console.log('Summer morning preset', morning);
    assert.ok(morning.pixels > 1000);
    await shot('table');
    await page.evaluate(() => {
      const room = window.scene.getObjectByName('Werf_Room'),
        before = room.onBeforeRender;
      window.roomCounts = new Map();
      room.onBeforeRender = function (...args) {
        before.apply(this, args);
        const t = window.lb.e.time;
        window.roomCounts.set(t, (window.roomCounts.get(t) ?? 0) + 1);
      };
      window.finishCount = () => {
        room.onBeforeRender = before;
        return [window.roomCounts.size, Math.max(...window.roomCounts.values())];
      };
    });
    await frames('Summer morning');
    const [count, max] = await page.evaluate(() => window.finishCount());
    console.log('Room frames and peak draws', count, max);
    assert.ok(count > 60);
    assert.equal(max, 1);
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.9);
    assert.equal(await page.evaluate(() => window.ray()[2]), 0);
    await shot('cloud');
    await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value < 0.05);
    for (const phase of ['day', 'night']) {
      await lighting(phase);
      await page.waitForTimeout(370);
      assert.equal(await page.evaluate(() => window.ray()[2]), 0);
      await shot(phase);
    }
    await lighting('morning');
    await walk(at(0, -2.55));
    await walk(deWerf.approach);
    assert.ok(!(await inside()));
  },
});
