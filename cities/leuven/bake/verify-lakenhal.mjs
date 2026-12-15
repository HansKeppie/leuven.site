import { streetWalk } from './streetWalk.mjs';
import { hallPoint } from '../../../shared/lakenhal.ts';
await streetWalk('university-hall', async ({ page, arrive, look, walk, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Lakenhal')?.count === 1;
  for (const [name, u, d, x, pitch] of [
    ['portal', 29.86, 8.52, 29.86, 0.23],
    ['detail', 29.86, 4.76, 29.86, 0.35],
    ['southern', -0.95, 7.77, 12, 0.37],
    ['north', 59, 6.52, 42, 0.35],
    ['beside', 24.3, 6.8, 29.7, 0.32],
    ['cornice', 29.86, 9.34, 29.86, 0.94],
  ]) {
    await arrive(hallPoint(u, d), hallPoint(x, 0), ready, name === 'north');
    await look(name, hallPoint(x, 0), pitch);
  }
  await page.evaluate(
    ({ eye, target }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(eye.x, 66, eye.z);
        o.lookAt(target.x, 46, target.z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    { eye: hallPoint(1, 37), target: hallPoint(29, -3) },
  );
  await page.waitForTimeout(720);
  await shot('roof');
  for (const small of [true, false]) {
    const pass = [0.15, 13.66, 29.86, 46.06, 59.42];
    if (small) pass.reverse();
    await arrive(hallPoint(pass[0], 1.86), hallPoint(pass[1], 1.86), ready, small);
    for (const u of pass.slice(1)) {
      await walk(hallPoint(u, 1.86));
      if (u === 29.86) await look(small ? 'mini' : 'threshold', hallPoint(u, 0), 0.21);
    }
  }
});
