import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { playerViews } from './playerViews.mjs';
import { vaartstraatPoint as at } from '../../../shared/vaartstraatBridge.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

const floor = readStreetGround(tilesDir());
await playerViews('vaartstraat', async ({ enter, out }) => {
  const view = await enter('124.89,-792.13,-1.17');
  await view.setViewportSize({ width: 1150, height: 730 });
  await view.waitForFunction(() => window.trial.scene.getObjectByName('H_Artois'));
  await view.screenshot({ path: join(out, 'approach.jpg') });
  for (const [name, d, l, y, t, s, h] of [
    ['deck', 10, 3, 44, 7, 0, 19],
    ['bank', 6, 15, 18.75, 7, 2, 18.78],
    ['east', 19, 9, 20.23, 12, 5, 19.4],
    ['west', 7, 1, 20.3, 9, -6, 19.5],
    ['return', 24, 0, 21, 5, 0, 19.2],
  ]) {
    const data = await view.evaluate(
      ([pt, y, to, h]) =>
        new Promise((resolve) => {
          const { post, canvas } = window.lb.e,
            draw = post.render;
          post.render = function (scene, cam, ...args) {
            post.render = draw;
            const copy = cam.clone();
            copy.position.set(pt.x, y, pt.z);
            copy.lookAt(to.x, h, to.z);
            copy.fov = 65;
            copy.updateProjectionMatrix();
            copy.updateMatrixWorld(true);
            const res = draw.call(this, scene, copy, ...args);
            resolve(canvas.toDataURL('image/jpeg', 0.92));
            return res;
          };
        }),
      [at(d, l), y, at(t, s), h],
    );
    await writeFile(join(out, name + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
  }
  await view.close();
  for (const [label, key, side] of [
    ['walk', '', 4],
    ['skate', 'b', 0],
    ['cycle', 'c', 0],
  ])
    for (const dir of [1, -1]) {
      const o = at(dir === 1 ? -4 : 23, side * dir),
        to = at(dir === 1 ? 23 : -4, side * dir);
      const page = await enter([o.x, o.z, Math.atan2(o.x - to.x, o.z - to.z)].join(','));
      if (key) await page.keyboard.press(key);
      await page.waitForFunction((key) => {
        const { board, scene } = window.trial;
        const bike = scene.getObjectByName('Leuven · city bike');
        return key === 'b'
          ? board?.visible && board.getObjectByName('Wheel')
          : key === 'c'
            ? bike?.visible && bike.getObjectByName('Wiel')
            : true;
      }, key);
      await page.evaluate(
        ([key, o]) => {
          const { scene, board } = window.trial;
          const hubs =
            key === 'c'
              ? scene.getObjectByName('Leuven · city bike').getObjectsByProperty('name', 'Wiel')
              : key === 'b'
                ? board.getObjectsByProperty('name', 'Wheel')
                : [];
          const { post } = window.lb.e,
            draw = post.render;
          window.pass = { distance: 0, log: [] };
          post.render = function (...args) {
            const res = draw.call(this, ...args);
            const { x, y, z } = window.lb.U.uTorch.value;
            window.pass.distance = Math.hypot(x - o.x, z - o.z);
            window.pass.log.push([x, y - 1.43, z, hubs.map((w) => w.getWorldPosition(w.position.clone()).toArray())]);
            return res;
          };
        },
        [key, o],
      );
      await page.keyboard.down('w');
      const name = label + (dir === 1 ? '-north' : '-south');
      try {
        await page.waitForFunction(() => window.pass.distance > 11);
        await page.screenshot({ path: join(out, name + '.jpg') });
        await page.waitForFunction(() => window.pass.distance > 25);
      } finally {
        await page.keyboard.up('w');
        console.log(name, await page.evaluate(() => window.pass.log.at(-1)));
      }
      const log = await page.evaluate(() => window.pass.log);
      let tread = 0,
        error = 0,
        drift = 0;
      for (const [x, y, z, hubs] of log) {
        assert.equal(hubs.length, key === 'c' ? 2 : key === 'b' ? 4 : 0);
        error = Math.max(error, Math.abs(y - floor(x, z)));
        drift = Math.max(drift, Math.abs((x - o.x) * (to.z - o.z) - (z - o.z) * (to.x - o.x)) / 27);
        for (const [a, b, c] of hubs)
          tread = Math.max(tread, Math.abs(b - floor(a, c) - (key === 'c' ? 0.344 : 0.055)));
      }
      console.log(name, log.length, { tread, error, drift });
      assert.ok(error < 0.002 && drift < 0.1 && tread < 0.006);
      await page.close();
    }
});
