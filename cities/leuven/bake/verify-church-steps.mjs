import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { church, churchPoint, churchLocal } from '../../../shared/sintMichiel.ts';

await streetWalk('church-steps', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const button = (name) => page.getByRole('button', { name, exact: true });
  await arrive(
    churchPoint(0, 7.2),
    church,
    () => window.scene?.getObjectByName('Sint-Michielskerk')?.getObjectByName('Zuil')?.count === 8,
    true,
  );
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.waitForFunction(
    () =>
      window.scene.getObjectByName('Local player')?.visible &&
      !!window.scene.getObjectByName('Local player')?.getObjectByName('CanvasCourtShoes'),
  );
  await page.evaluate((church) => {
    const player = window.scene.getObjectByName('Local player');
    const shoes = player.getObjectByName('CanvasCourtShoes');
    const post = window.lb.e.post,
      render = post.render;
    const vertex = player.position.clone();
    const s = Math.sin(church.yaw),
      c = Math.cos(church.yaw);
    const depth = (p) => s * (p.x - church.x) + c * (p.z - church.z);
    const height = (d, floor) =>
      d <= 2.2095
        ? church.y + 0.001
        : Math.max(floor, church.y - 0.001 - 0.176 * (1 + Math.ceil((d - 2.6815) / 0.437)));
    window.steps = [];
    post.render = function (scene, cam, ...args) {
      const result = render.call(this, scene, cam, ...args);
      const d = depth(window.lb.U.uTorch.value);
      let gap = [1, 1];
      if (player.visible && d < 5.85 && d > 1.82) {
        const a = player.getObjectByName('ikfootL').getWorldPosition(vertex.clone());
        const b = player.getObjectByName('ikfootR').getWorldPosition(vertex.clone());
        for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
          shoes.getVertexPosition(i, vertex).applyMatrix4(shoes.matrixWorld);
          const j = vertex.distanceToSquared(a) < vertex.distanceToSquared(b) ? 0 : 1;
          // The street crosses the last tread on a slope. Measure the actual
          // surface under the sole even when both feet are on the pavement.
          const floor = window.lb.e.city.height(vertex.x, vertex.z);
          gap[j] = Math.min(gap[j], vertex.y - height(depth(vertex), floor));
        }
      }
      window.steps.push({ d, y: cam.position.y, gap, visible: player.visible, time: performance.now() });
      return result;
    };
  }, church);
  async function move(to, sprint = false) {
    const from = await page.evaluate(() => window.steps.at(-1).d);
    const key = from > to ? 'w' : 's';
    if (sprint) await page.keyboard.down('Shift');
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(
        ({ to, from }) => (window.steps.at(-1).d - to) * (from - to) < 0,
        { to, from },
        { timeout: 10000 },
      );
    } finally {
      await page.keyboard.up(key);
      if (sprint) await page.keyboard.up('Shift');
    }
    await page.waitForTimeout(430);
  }
  await page.waitForFunction(() => window.steps.length >= 3);
  await move(3.96);
  await page.keyboard.press('h');
  await shot('paused');
  const pause = await page.evaluate(() => window.steps.slice(-4));
  await move(6.88);
  await move(2.42, true);
  await shot('top');
  await page.keyboard.press('h');
  const rows = await page.evaluate(() => window.steps);
  await page.keyboard.press('v');
  await page.waitForTimeout(450);
  await page.evaluate(() => {
    window.steps = window.steps.slice(-1);
  });
  await move(4.01, true);
  await move(2.56);
  const eyes = await page.evaluate(() => window.steps);
  await button('Enter church (E)').waitFor();
  await page.keyboard.press('e');
  await button('Exit church (Z)').waitFor();
  const inside = await page.evaluate(() => {
    const { x, z } = window.lb.U.uTorch.value;
    return { x, z };
  });
  assert.ok(churchLocal(inside).d < 0);
  const active = rows.filter((r) => r.visible && r.d < 5.8 && r.d > 1.9);
  const metrics = {
    visible: active.length,
    worst: active.reduce((a, b) => (Math.min(...a.gap) < Math.min(...b.gap) ? a : b)),
    contact: Math.max(...active.map((r) => Math.min(...r.gap))),
    pause: pause.at(-1),
    camera: Math.max(...eyes.slice(1).map((r, i) => Math.abs(r.y - eyes[i].y))),
  };
  console.log(metrics);
  assert.ok(active.length > 25);
  assert.ok(Math.min(...metrics.worst.gap) > -0.003);
  assert.ok(metrics.contact < 0.013);
  assert.ok(Math.max(...metrics.pause.gap) < 0.01);
  assert.ok(Math.abs(pause[0].y - metrics.pause.y) < 0.004);
  assert.ok(metrics.camera < 0.09);
});
