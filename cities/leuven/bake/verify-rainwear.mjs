import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Walk on one continuous clock. Compare the same walkers and the same
// animated ankles immediately before and after each change of clothing.
await streetWalk('rainwear', async ({ page, arrive, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await arrive(
    { x: 974, z: -141.75 },
    { x: 957, z: -134 },
    () => window.scene.children.filter((o) => o.name === 'walking' && o.getObjectByName('Rain hood')).length >= 4,
    true,
  );
  const start = await position();
  await page.evaluate(() => {
    const e = window.lb.e,
      post = e.post,
      render = post.render;
    e.manual = true;
    const nearby = window.scene.children
      .filter(
        (o) =>
          o.name === 'walking' && o.getObjectByName('Rain hood') && o.position.distanceTo(window.cam.position) < 38,
      )
      .sort((a, b) => a.position.distanceTo(window.cam.position) - b.position.distanceTo(window.cam.position));
    window.wearers = nearby.map((o) => ({
      o,
      shirt: o.getObjectByName('shirt'),
      coat: o.getObjectByName('shirt').material,
      hood: o.getObjectByName('Rain hood'),
      hair: o.getObjectByName('cap') ?? o.getObjectByName('hair'),
      feet: ['L', 'R'].map((s) => o.getObjectByName('ikfoot' + s)),
      switched: 0,
      walked: 0,
      maxStep: 0,
      maxFoot: 0,
      errors: [],
    }));
    let clock = performance.now(),
      capture = false;
    post.render = function (scene, camera, ...args) {
      if (!capture) return;
      if (capture === 'fit') {
        const o = nearby.find((o) => o.visible && o.getObjectByName('Rain hood').visible);
        const view = camera.clone(),
          t = o.position.clone(),
          a = o.rotation.y + 0.37;
        t.y += 1.36;
        view.position.copy(t);
        view.position.x += Math.sin(a) * 1.69;
        view.position.z += Math.cos(a) * 1.69;
        view.fov = 43;
        view.lookAt(t);
        view.updateProjectionMatrix();
        view.updateMatrixWorld(true);
        return render.call(this, scene, view, ...args);
      }
      return render.call(this, scene, camera, ...args);
    };
    window.advance = (n, name) => {
      for (let i = 0; i < n; i++) {
        capture = i === n - 1 && name;
        e.frame(1 / 60, (clock += 1000 / 60));
        for (const row of window.wearers) {
          const { o, hood, feet, shirt, hair, coat, errors } = row;
          if (!o.parent) {
            row.retired = true;
            continue;
          }
          const wet = hood.visible;
          if (
            (shirt.material.name === 'Raincoat') !== wet ||
            (!wet && shirt.material !== coat) ||
            (hair && hair.visible === wet) ||
            shirt !== o.getObjectByName('shirt') ||
            hood.parent.name !== 'head'
          )
            errors.push('fit');
          const step = feet.map((f) => f.getWorldPosition(o.position.clone()));
          if (row.previous) {
            const d = o.position.distanceTo(row.previous);
            row.walked += d;
            if (row.wet !== wet) {
              row.switched++;
              row.maxStep = Math.max(row.maxStep, d);
              row.maxFoot = Math.max(row.maxFoot, ...step.map((f, k) => f.distanceTo(row.step[k])));
            }
          }
          row.wet = wet;
          row.step = step;
          row.previous = o.position.clone();
        }
      }
    };
  });
  const advance = async (n, name) => {
    await page.evaluate(({ n, name }) => window.advance(n, name), { n, name });
    await shot(name);
  };
  await page.keyboard.down('w');
  await advance(20, 'clear');
  await page.keyboard.press('r');
  await page.keyboard.press('r');
  await advance(45, 'rain');
  await advance(2, 'fit');
  await page.keyboard.press('r');
  await page.keyboard.press('r');
  await advance(72, 'dry');
  await page.keyboard.up('w');
  const end = await position();
  const rows = await page.evaluate(() =>
    window.wearers.map(({ switched, retired, walked, maxStep, maxFoot, errors }) => ({
      switched,
      retired,
      walked,
      maxStep,
      maxFoot,
      errors: errors.length,
    })),
  );
  console.table(rows);
  const retained = rows.filter((r) => !r.retired && r.walked > 1);
  assert.ok(Math.hypot(start.x - end.x, start.z - end.z) > 4);
  assert.ok(retained.length >= 3);
  for (const r of retained) {
    assert.equal(r.switched, 2);
    assert.equal(r.errors, 0);
    assert.ok(r.maxStep < 0.051 && r.maxFoot < 0.13);
  }
});
