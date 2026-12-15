import assert from 'node:assert/strict';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { roadMesh } from './roadMesh.ts';
import { streetWalk } from './streetWalk.mjs';
import { brusselsestraat as gallery, storefrontPoint as at } from '../../../shared/streetDetails.ts';
await streetWalk('market-arcade', async ({ page, arrive, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const paving = roadMesh([-500], [500], false, drapeOverlay);
  const corner = { x: -16.342, z: 56.658 };
  await arrive({ x: -5, z: 62 }, corner, () =>
    ['Grote Markt 16 · display', 'Grote Markt 16 · corner door', 'Brusselsestraat · gallery'].every((name) =>
      window.scene.getObjectByName(name),
    ),
  );
  await look('front', corner, 0.496);
  await walk({ x: -14.82, z: 62.4 });
  await look('market', { x: -15.7, z: 58.3 }, 0.17);
  await walk({ x: -14.1, z: 58.87 });
  await walk({ x: -14.22, z: 57.12 });
  await look('door', corner, 0.29);
  await walk({ x: -15.45, z: 54.71 });
  const east = at(gallery, -5.35, 1.62), west = at(gallery, 5.35, 1.62);
  await walk(east);
  const { feet, roof } = await page.evaluate(() => {
    const group = window.scene.getObjectByName('Brusselsestraat · gallery');
    const corner = group.position.clone();
    const feet = new Map();
    let roof = -Infinity;
    group.updateWorldMatrix(true, true);
    group.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const v = mesh.geometry.attributes.position;
      for (let i = 0; i < v.count; i++) {
        corner.fromBufferAttribute(v, i).applyMatrix4(mesh.matrixWorld);
        roof = Math.max(roof, corner.y);
        if (mesh.parent === group && v.getY(i) < 0 && v.getZ(i) > 2)
          feet.set(corner.x + ',' + corner.z, corner.toArray());
      }
    });
    const post = window.lb.e.post, render = post.render;
    window.steps = [];
    post.render = function (scene, cam, ...args) {
      window.steps.push(cam.position.toArray());
      return render.call(this, scene, cam, ...args);
    };
    return { feet: [...feet.values()], roof };
  });
  assert.equal(feet.length, 16);
  assert.ok(Math.abs(roof - 44.75) < 0.0001);
  const baseError = Math.max(...feet.map(([x, y, z]) => Math.abs(y - paving.elevation(x, z))));
  assert.ok(baseError < 0.0001);
  console.log('Roof', roof, 'largest base error in mm', baseError * 1000);

  for (const [view, target, pitch] of [['footway', west, 0.146], ['square', east, 0.12]]) {
    await look(view, target, pitch);
    await page.evaluate(() => { window.steps.length = 0; });
    await walk(target);
    const rows = await page.evaluate(() => window.steps);
    let error = 0, distance = 0;
    for (const [i, [x, y, z]] of rows.entries()) {
      error = Math.max(error, Math.abs(y - STREET_EYE_HEIGHT - paving.elevation(x, z)));
      if (!i) continue;
      const [u, v, w] = rows[i - 1];
      const step = Math.hypot(x - u, z - w);
      distance += step;
      assert.ok(step < 0.45 && Math.abs(y - v) < step * 0.05 + 0.0001, 'Uneven step at ' + [x, z]);
    }
    assert.ok(distance > gallery.width && error < 0.0001);
    console.log(view, rows.length, 'frames over', distance.toFixed(2), 'm, largest step error in mm', error * 1000);
  }
  await walk(at(gallery, 3.04, 1.62));
  await walk(at(gallery, 3.04, 5.1));
  await walk({ x: -21, z: 43 });
  await look('west', gallery, 0.37);
  await walk({ x: -6, z: 52 });
  await look('corner', corner, 0.437);
  await overhead({ x: -17, z: 56 }, 56);
});
