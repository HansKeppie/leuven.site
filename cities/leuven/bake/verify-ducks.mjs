import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { water } from '../../../shared/stadspark.ts';

await playerViews('ducks', async ({ enter, out }) => {
  const page = await enter('176.66,520.48,1.377');
  await page.setViewportSize({ width: 980, height: 675 });
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Stadspark · Woerd'));
  await page.evaluate((water) => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    const pond = t.scene.getObjectByName('Sint-Donatuspark');
    const birds = pond.children.filter((o) => /Woerd|Eend|Kuiken/.test(o.name));
    const trail = pond.getObjectByName('Kielzog').geometry.attributes.position;
    const rows = trail.count / birds.length;
    const stats = (t.stats = {
      frames: 0,
      back: 0,
      ahead: -10,
      waterline: 0,
      strokes: birds.map(() => 0),
      lengths: birds.map(() => 0),
      returns: birds.map(() => false),
      feet: 0,
    });
    t.shots = {};
    const origins = birds.map((o) => o.position.clone());
    const last = origins.map((o) => o.clone());
    const phase = birds.map(() => 0);
    engine.post.render = function (scene, cam, ...args) {
      stats.frames++;
      for (const [i, b] of birds.entries()) {
        const { x, y, z } = b.position,
          s = Math.sin(b.rotation.y),
          c = Math.cos(b.rotation.y);
        if ((x - last[i].x) * s + (z - last[i].z) * c < -0.00001) stats.back++;
        stats.lengths[i] += last[i].distanceTo(b.position);
        if (stats.lengths[i] > 55 && origins[i].distanceTo(b.position) < 0.055) stats.returns[i] = true;
        last[i].copy(b.position);
        stats.waterline = Math.max(stats.waterline, Math.abs(y - water));
        const [head, left, right] = b.children;
        if (!head.name.endsWith('kop')) throw Error(head.name);
        stats.feet = Math.max(stats.feet, Math.abs(left.rotation.x + right.rotation.x - 0.44));
        if (phase[i] < 0 && left.rotation.x >= 0.22) stats.strokes[i]++;
        phase[i] = left.rotation.x - 0.22;
        for (let j = i * rows; j < (i + 1) * rows; j++) {
          stats.ahead = Math.max(stats.ahead, (trail.getX(j) - x) * s + (trail.getZ(j) - z) * c);
        }
      }
      let shot,
        view = cam;
      const take = (label, i, from, to, fov = 42) => {
        if (shot || t.shots[label]) return;
        shot = label;
        view = cam.clone();
        const point = (v) => birds[i].localToWorld(cam.position.clone().fromArray(v));
        view.position.copy(point(from));
        view.lookAt(point(to));
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      const length = stats.lengths[0];
      if (stats.frames > 10) take('drake', 0, [1.26, 0.39, 0.33], [0, 0.12, -0.12], 36);
      if (length > 1) take('duckling', 2, [-1.54, 0.48, 0.28], [0, 0.14, -0.12]);
      if (length > 6) take('trail', 0, [-1.42, 2.38, -1.62], [0, 0, -0.8]);
      if (length > 11) take('family', 2, [5, 3.8, 1], [0, 0.1, 0], 62);
      if (length > 18) take('paddling', 1, [-1.13, 0.185, -0.84], [0, 0.12, 0], 35);
      if (birds[1].position.x < 148) take('bend', 1, [0.1, 3.54, 0.73], [0, 0, -0.26], 50);
      if (length > 52) take('return', 4, [-1.93, 0.84, 1.89], [0, 0.19, -0.25], 39);
      const result = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.95);
      return result;
    };
  }, water);
  await page.waitForFunction(
    () => window.trial.stats.returns.every(Boolean) || window.trial.stats.lengths[0] > 75,
    null,
    { timeout: 210000 },
  );
  const { stats, shots } = await page.evaluate(() => ({ stats: window.trial.stats, shots: window.trial.shots }));
  console.log(stats, Object.keys(shots));
  for (const [key, url] of Object.entries(shots))
    await writeFile(join(out, key + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  assert.ok(stats.returns.length === 6 && stats.returns.every(Boolean));
  assert.ok(stats.frames > 1100 && stats.waterline < 0.011 && stats.ahead < 0 && !stats.back && stats.feet < 0.0001);
  assert.ok(new Set(stats.strokes).size === 6 && Math.min(...stats.strokes) > 80);
  assert.equal(Object.keys(shots).length, 7);
});
