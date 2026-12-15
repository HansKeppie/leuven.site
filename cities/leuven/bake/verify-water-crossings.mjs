import { playerViews } from './playerViews.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';

const floor = readStreetGround(tilesDir());
await playerViews('crossings', async ({ enter, out }) => {
  for (const [name, x, z, u, v, bank, target] of [
    ['sluisstraat', -37.36, -701.03, -34.8, -727.4, [-24, 19.65, -712], [-35, 19.6, -715]],
    ['celestijnenlaan', -1342, 2022, -1369, 1990, [-1344, 25.5, 1996], [-1354, 25.5, 2006]],
    ['onze-lieve-vrouwstraat', -354.3, 209, -355.4, 185, [-366, 22.2, 197], [-355, 21.5, 197]],
  ]) {
    const page = await enter([x, z, Math.atan2(x - u, z - v)].join(','));
    await page.setViewportSize({ width: 980, height: 570 });
    const views = await page.evaluate(
      async ({ bank, target, x, z, name }) => {
        const { post, canvas } = window.lb.e;
        const draw = post.render;
        const photos = [];
        // Inspect the bank, then release the camera for the whole crossing.
        // Also reproduce the angled Sluisstraat view in the issue.
        const cameras = [[bank, target]];
        if (name === 'sluisstraat') cameras.push(null);
        for (const camera of cameras) {
          await new Promise((resolve) => {
            post.render = function (scene, cam, ...args) {
              post.render = draw;
              const copy = cam.clone();
              if (camera) {
                copy.position.set(...bank);
                copy.lookAt(...target);
                copy.fov = 65;
                copy.updateProjectionMatrix();
              } else {
                const angle = -0.4 - cam.rotation.y;
                const axis = cam.position.clone().set(0, 1, 0),
                  pivot = cam.position.clone().set(x, 0, z);
                copy.position.sub(pivot).applyAxisAngle(axis, angle).add(pivot);
                copy.rotation.y = -0.4;
              }
              copy.updateMatrixWorld(true);
              const res = draw.call(this, scene, copy, ...args);
              photos.push(canvas.toDataURL('image/jpeg', 0.92));
              resolve();
              return res;
            };
          });
        }
        window.crossing = { log: [], progress: 0 };
        post.render = function (...args) {
          const p = window.lb.U.uTorch.value;
          window.crossing.log.push([p.x, p.z, p.y - 1.43]);
          window.crossing.progress = Math.hypot(p.x - x, p.z - z);
          return draw.apply(this, args);
        };
        return photos;
      },
      { bank, target, x, z, name },
    );
    for (const [i, image] of views.entries())
      await writeFile(join(out, name + (i ? '-angle' : '-bank') + '.jpg'), Buffer.from(image.split(',')[1], 'base64'));
    const length = Math.hypot(u - x, v - z);
    const shot = (label) => page.screenshot({ path: join(out, name + '-' + label + '.jpg') });
    await shot('approach');
    await page.keyboard.down('w');
    try {
      await page.waitForFunction((d) => window.crossing.progress > d, length * 0.44);
      await shot('deck');
      await page.waitForFunction((d) => window.crossing.progress > d, length - 0.4);
    } finally {
      await page.keyboard.up('w');
      await shot('landing');
      console.log(name, await page.evaluate(() => window.crossing.log.at(-1)));
    }
    const log = await page.evaluate(() => window.crossing.log);
    let largest = 0,
      error = 0,
      previous = log[0][2];
    for (const [a, b, y] of log) {
      largest = Math.max(largest, Math.abs(y - previous));
      error = Math.max(error, Math.abs(y - floor(a, b)));
      previous = y;
    }
    console.log(name, log.length, { largest, error });
    assert.ok(largest < 0.06 && error < 0.002);
    await page.close();
  }
});
