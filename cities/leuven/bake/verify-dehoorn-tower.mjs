import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint as at } from '../../../shared/deHoorn.ts';

await streetWalk('dehoorn-tower', async ({ page, arrive, walk, shot, look }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('De Hoorn')?.getObjectByName('Torenramen')?.visible;
  const start = { x: -21.46, z: -839.3 };
  const bearing = { x: start.x - 8 * Math.sin(1.97), z: start.z - 8 * Math.cos(1.97) };
  await arrive(start, bearing, ready);
  await look('north', bearing, 0.437);
  await walk(at(4, 38.04));
  await walk(at(-31, 38.04));
  await look('stair', at(-37.1, 33.8), 0.617);
  await walk(at(-44.15, 38.18));
  await look('name', at(-43.98, 34), 1.024);
  await walk(at(-53.11, 38.04));
  await look('offices', at(-49, 31), 0.526);
  await walk(at(-53.11, 2.1));
  await look('west', at(-48, 10), 0.654);
  await walk(at(-52.3, -4.8));
  await look('tower', at(-46, 0), 0.97);
  await walk(at(-26.1, -4.8));
  await look('junction', at(-34, 0), 0.624);
  // Compare reflections and the 42 m silhouette at a fixed angle above the trees.
  await page.evaluate(
    ({ camera, target }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(camera.x, 31, camera.z);
        o.lookAt(target.x, 40, target.z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    { camera: at(-19.1, -46), target: at(-24, 0) },
  );
  await page.waitForTimeout(600);
  await shot('park');
  await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.8);
  await page.waitForTimeout(650);
  await shot('dusk');
  assert.equal(await page.evaluate(() => window.scene.getObjectByName('De Hoorn').visible), true);
});
