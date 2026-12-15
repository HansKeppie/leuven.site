import assert from 'node:assert/strict';
import { officeSpot as at } from '../../../shared/vismarkt.ts';
import { streetWalk } from './streetWalk.mjs';

// The Street View positions have the cameras in the carriageway. Walk both
// directions at pavement level and reserve the last camera for the roof.
await streetWalk('dataminded', async ({ page, arrive, walk, look, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Vismarkt')?.visible && !!window.scene.getObjectByName('OfficeStone');
  const start = { x: -35.88, z: -218.86 };
  const across = { x: start.x - 5 * Math.sin(0.708), z: start.z - 5 * Math.cos(0.708) };
  await arrive(start, across, ready);
  await look('front', across, 0.235);
  await walk(at(0.3, 3.2));
  await look('recess', at(-0.5, 0), 0.098);
  await walk(at(-5.3, 4));
  await look('southwest', at(2.6, 0), 0.317);
  await walk(at(14.8, 4));
  await look('northeast', at(6.7, 0), 0.296);
  await walk(at(24.8, 2.2));
  await look('corner', at(19, 0), 0.236);
  await walk(at(18, 5));
  // Look back at the eaves and the setback from above the tree canopy.
  await page.evaluate(
    ({ camera, target }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(camera.x, 46, camera.z);
        o.lookAt(target.x, 28, target.z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    { camera: at(14, 30), target: at(7.7, 0) },
  );
  await page.waitForTimeout(600);
  await shot('roofline');
  assert.equal(await page.evaluate(() => window.scene.getObjectByName('OfficeGlass').visible), true);
});
