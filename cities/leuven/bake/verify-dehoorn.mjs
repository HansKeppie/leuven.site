import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint as at } from '../../../shared/deHoorn.ts';

await streetWalk('dehoorn', async ({ page, arrive, walk, shot, look }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('De Hoorn')?.visible;
  const start = { x: -24.21, z: -815.79 };
  await arrive(start, at(0, 10.17), ready);
  assert.equal(await page.evaluate(() => !!window.scene.getObjectByName('Sluisstraat · Grand Café De Hoorn')), false);
  await look('street', at(0, 10.17), 0.412);
  await look('arches', at(0, 25.9), 0.438);
  await walk(at(6.11, 26.895));
  await look('centre', at(0, 26.895), 0.657);
  await walk(at(2.8, 26.895));
  await look('door', at(0, 26.895), 0.092);
  await walk(at(5.5, 37.88));
  await look('corner', at(0, 32.2), 0.462);
  await walk(at(5.5, -5));
  await look('cafe', at(-6, 2), 0.44);
  await walk(at(4.7, -18.5));
  await look('park', at(-16, 0), 0.467);
  assert.equal(
    await page.evaluate(() => window.scene.getObjectByName('De Hoorn').getObjectByName('Dak').visible),
    true,
  );
  // Only the final roof survey uses a camera outside normal walk controls.
  await page.evaluate(
    ({ camera, target }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(camera.x, 71, camera.z);
        o.lookAt(target.x, 34, target.z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    { camera: at(16, -32), target: at(-19.1, 14.05) },
  );
  await page.waitForTimeout(600);
  await shot('roofline');
});
