import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';

await playerViews('pigeons', async ({ enter, out }) => {
  const page = await enter('390.52,101.4,0');
  await page.setViewportSize({ width: 980, height: 675 });
  await page.waitForFunction(() => window.trial.scene.getObjectByName('Leuven activity bird')?.count);
  await page.evaluate(() => {
    const t = window.trial,
      engine = window.lb.e,
      draw = engine.post.render;
    const batch = (k) => t.scene.getObjectByName('Leuven activity ' + k);
    const birds = batch('bird'),
      wings = batch('wing'),
      feet = batch('pigeon foot');
    t.record = [];
    t.shots = {};
    const matrix = (o, i) => o.instanceMatrix.array.subarray(i * 16, i * 16 + 16);
    const nearby = [];
    for (let i = 0; i < birds.count; i++) {
      const m = matrix(birds, i);
      if (Math.hypot(m[12] - 390.52, m[14] - 95.06) < 1) nearby.push(i);
    }
    if (nearby.length !== 3)
      throw Error(
        'Missing pigeons on Ladeuzeplein ' +
          JSON.stringify(
            Array.from(birds.instanceMatrix.array.slice(0, birds.count * 16)).filter((v, i) => i % 16 > 11),
          ),
      );
    const ground = matrix(feet, 2 * nearby[0])[13];
    engine.post.render = function (scene, cam, ...args) {
      const samples = nearby.map((i) => {
        const m = matrix(birds, i),
          l = matrix(feet, i * 2),
          r = matrix(feet, i * 2 + 1),
          w = matrix(wings, i * 2 + 1);
        return {
          x: m[12],
          y: m[13],
          z: m[14],
          L: l[13],
          R: r[13],
          lift: w[1],
          span: Math.hypot(w[0], w[1], w[2]),
          forward: [-m[8], -m[10]],
        };
      });
      t.record.push(samples);
      const { x, y, z, span, lift } = samples[0],
        h = y - ground;
      let shot,
        view = cam;
      const take = (label, dx, dy, dz, fov = 42) => {
        if (shot || t.shots[label]) return;
        shot = label;
        view = cam.clone();
        view.position.set(x + dx, y + dy, z + dz);
        view.lookAt(x, y + 0.045, z);
        view.fov = fov;
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
      };
      if (t.record.length > 4) take('flock', -2.22, 1.12, -1.7, 47);
      if (t.record.length > 24) take('walk', 0.74, 0.049, 0.4, 36);
      if (h > 0.34) take('leap', 1.66, 0.25, -0.6);
      if (h > 0.81 && lift > 0.68) take('upstroke', 1.23, 0.1, -0.85);
      if (h > 1 && lift < -0.3) take('downstroke', 0.64, 0.52, -1.34);
      if (h > 1.91 && lift > 0.26 && lift < 0.32) take('glide', 1.04, 0.16, -1.5);
      if (t.shots.glide && h < 0.61) take('flare', 1.44, 0.14, -0.07);
      if (t.shots.flare && span < 0.63001) take('landing', 0.79, 0.019, -0.225, 33);
      if (t.shots.landing && samples.every((r) => r.span < 0.63001)) take('settled', 2.92, 1.12, -1.44);
      const result = draw.call(this, scene, view, ...args);
      if (shot) t.shots[shot] = engine.canvas.toDataURL('image/jpeg', 0.95);
      return result;
    };
  });
  await page.waitForFunction(() => window.trial.record.length > 60);
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.trial.player.position.z < 98.6, null, { timeout: 5000 });
  await page.keyboard.up('w');
  await page.waitForTimeout(5400);
  const { record, shots } = await page.evaluate(() => ({ record: window.trial.record, shots: window.trial.shots }));
  for (const [key, url] of Object.entries(shots))
    await writeFile(join(out, key + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(shots), record.length);
  const stats = [0, 1, 2].map((i) => {
    const rows = record.map((r) => r[i]),
      a = rows[0],
      b = rows.at(-1);
    const up = rows.findIndex((r) => r.span > 0.8),
      down = rows.findLastIndex((r) => r.span > 0.8);
    const rise = Math.max(...rows.map((r) => r.y - a.y)),
      run = Math.hypot(b.x - a.x, b.z - a.z);
    const toe = b.y - Math.min(b.L, b.R);
    const flying = rows.slice(up, down).filter((r) => r.span > 0.999);
    const back = flying
      .slice(1)
      .filter((r, j) => (r.x - flying[j].x) * r.forward[0] + (r.z - flying[j].z) * r.forward[1] < -0.001).length;
    return { up, down, rise, run, toe, back };
  });
  console.table(stats);
  assert.equal(Object.keys(shots).length, 9);
  assert.equal(new Set(stats.map((s) => s.up)).size, 3);
  for (const s of stats)
    assert.ok(s.rise > 1.8 && s.run > 10 && s.toe > 0.12 && s.toe < 0.15 && !s.back && s.down < record.length - 10);
});
