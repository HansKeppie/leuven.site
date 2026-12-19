import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { stops } from '../../../shared/kruidtuin.ts';

const out = process.argv[3] ?? '/tmp/leuven-butterfly-motion';
await lightingWalk('butterfly-motion', async ({ page, arrive }) => {
  await page.setViewportSize({ width: 850, height: 626 });
  for (const [index, stop] of stops.entries()) {
    // A close wall can hide the avatar. Wait for the insect and its
    // action at each flower bed, independently of the player's backpack.
    const { x, z, yaw } = stop.at;
    await arrive(
      stop.at,
      { x: x - Math.sin(yaw), z: z - Math.cos(yaw) },
      undefined,
      process.env.LB_QUALITY === 'mini',
    );
    await page.keyboard.press('h');
    await page.waitForFunction((name) => window.scene.getObjectByName(name)?.visible, stop.nl);
    const observe = page.getByRole('button', { name: 'Spot butterfly (F)', exact: true });
    await observe.waitFor();
    await observe.click();
    const modal = page.locator('dialog[open]');
    assert.ok((await modal.innerText()).includes(stop.nl));
    await modal.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByRole('button', { name: 'View ' + stop.nl + ' (F)', exact: true }).waitFor();
    await page.keyboard.press('h');
    await page.evaluate(({ nl, bloom }) => {
      const t = (window.trial = { scene: window.scene }),
        engine = window.lb.e,
        draw = engine.post.render,
        bug = t.scene.getObjectByName(nl);
      const [left, right, body] = bug.children;
      if (body.name !== 'Vlinder') throw Error('Missing legs');
      body.geometry.computeBoundingBox();
      const foot = -body.geometry.boundingBox.min.y;
      const marks = [];
      for (const i of [0, 1, 2]) {
        const bed = t.scene.getObjectByName('Bloemen' + i);
        const { centres } = bed.userData,
          mat = bed.matrix.clone();
        for (let j = 0; j < bed.count; j++) {
          bed.getMatrixAt(j, mat);
          for (let k = 0; k < centres.length; k += 3) {
            const point = bed.localToWorld(bug.position.clone().fromArray(centres, k).applyMatrix4(mat));
            if (Math.hypot(point.x - bloom.x, point.z - bloom.z) < 0.65) marks.push(point);
          }
        }
      }
      const stats = (t.metrics = { frames: 0, rest: 0, wing: 0, roll: 0, altitude: 0, error: 0, miss: 0, motion: 0 });
      t.images = {};
      let anchor;
      engine.post.render = function (scene, cam, ...args) {
        const angle = left.rotation.y;
        const rest = Math.abs(angle - 0.46) < 1e-8 && Math.abs(bug.rotation.z) < 1e-7;
        stats.frames++;
        stats.roll = Math.max(stats.roll, Math.abs(bug.rotation.z));
        stats.wing = Math.max(stats.wing, Math.abs(angle));
        if (Math.abs(angle + right.rotation.y) > 0.0001) throw Error('Wing hinges separated');
        const pos = bug.position;
        let shot,
          view = cam;
        const take = (label, dx, dy, dz, fov = 41) => {
          if (shot || t.images[label]) return;
          shot = label;
          view = cam.clone();
          view.position.copy(pos);
          view.position.x += dx;
          view.position.y += dy;
          view.position.z += dz;
          view.lookAt(pos);
          view.fov = fov;
          view.updateProjectionMatrix();
          view.updateMatrixWorld(true);
        };
        if (rest) {
          stats.rest++;
          anchor ??= pos.clone();
          const q = pos.clone();
          q.y -= foot;
          const flower = marks.reduce((a, b) => (a.distanceTo(q) < b.distanceTo(q) ? a : b));
          stats.miss = Math.max(stats.miss, q.distanceTo(flower));
          stats.error = Math.max(stats.error, Math.abs(q.y - flower.y));
          stats.motion = Math.max(stats.motion, anchor.distanceTo(pos));
          take('pollen', 0.143, 0.223, 0.326);
          take('feet', -0.24, 0.051, 0.172, 36);
        } else if (anchor) {
          const h = pos.y - anchor.y;
          stats.altitude = Math.max(stats.altitude, h);
          if (h > 0.11 && h < 0.38 && angle > 0.78) take('rise', -0.36, 0.19, 0.3);
          if (h > 0.82 && angle < 0.1) take('pass', 0.053, 0.42, 0.26);
          if (h > 0.74 && Math.abs(bug.rotation.z) > 0.1) take('bank', 0.285, 0.168, -0.353);
        }
        const result = draw.call(this, scene, view, ...args);
        if (shot) t.images[shot] = engine.canvas.toDataURL('image/jpeg', 0.965);
        return result;
      };
    }, stop);
    await page
      .waitForFunction(
        () =>
          window.trial.metrics.rest > 38 &&
          window.trial.metrics.altitude > 0.9 &&
          Object.keys(window.trial.images).length === 5,
        null,
        { timeout: 23000 },
      )
      .catch(() => {});
    const { stats, images } = await page.evaluate(() => ({
      stats: window.trial.metrics,
      images: window.trial.images,
    }));
    console.log(stop.nl, stats, Object.keys(images));
    for (const [key, url] of Object.entries(images))
      await writeFile(join(out, index + '-' + key + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    assert.ok(stats.miss < 0.023 && stats.error < 0.001 && stats.motion > 0.0001 && stats.rest > 38);
    assert.ok(stats.wing > 1.16 && stats.roll > 0.1 && stats.altitude > 0.9);
    assert.equal(Object.keys(images).length, 5);
  }
});
