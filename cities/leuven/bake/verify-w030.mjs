import assert from 'node:assert/strict';
import { leiDisplays } from '../../../shared/brusselsLei.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('brussels-030', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const pt = (x, z) => ({ x, z });
  const sites = [
    ['ashoka', -369.25, -83.66, -0.15723],
    ['gielis', -346.34, -80.22, -0.167],
    ['afghan', -331.19, -76.25, -0.35877],
    ['ox', -325.78, -74.28, -0.341],
    ['objects', -320.97, -72.5, -0.37484],
    ['hamza', -317.28, -70.94, -0.42795],
    ['yamy', -313.63, -69.28, -0.42285],
    ['multipharma', -290.41, -65.91, -0.675],
  ];
  const baseline = process.env.BASELINE === '1',
    traffic = process.env.TRAFFIC === '1',
    small = process.env.SMALL === '1';
  if (!traffic) await page.route('**/game/buses.json*', (r) => r.fulfill({ json: [] }));
  const ready = baseline ? undefined : () => window.scene?.getObjectByName('BrusselsLei_Frame')?.visible;
  const startView = async (...args) => {
    await arrive(...args);
    if (traffic) return;
    // Keep moving vehicles out of the matched photographs, without changing collision or movement.
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        const passing = scene.children.filter((o) => o.visible && (o.name === 'driving' || o.name === 'cycling'));
        for (const actor of passing) actor.visible = false;
        try {
          return draw.call(this, scene, ...args);
        } finally {
          for (const actor of passing) actor.visible = true;
        }
      };
    });
  };
  if (!traffic) {
    await startView(pt(-375, -77.54), pt(-369, -83.66), ready, small);
    for (const [k, [label, x, z, yaw]] of sites.entries()) {
      if (k === 7) await walk(pt(-305, -57.646));
      for (const [suffix, offset] of [
        ['-approach', -5.3],
        ['', 0],
        ['-return', 5.3],
      ]) {
        const u = offset + 0.45,
          d = k === 7 ? 8.387 : 7.483;
        const p = pt(x + u * Math.cos(yaw) + d * Math.sin(yaw), z + d * Math.cos(yaw) - u * Math.sin(yaw));
        await walk(p);
        await look(label + suffix, pt(x, z), 0.182);
        if (!offset) await look(label + '-upper', pt(x, z), 0.731);
      }
    }
  }
  if (baseline) return;
  const front = (i, u, d) => frontPoint(leiDisplays[i], u, d);
  for (const [i, u] of [
    [7, -0.14],
    [4, 0.01],
    [2, -0.4],
    [0, 0.081],
  ]) {
    const from = front(i, u, 2.01),
      end = front(i, u, i === 2 ? -1.27 : -0.733),
      label = sites[i][0];
    if (i === 7) await startView(front(8, 2.219, 1.947), end, ready, small);
    await walk(from);
    await look(label + '-entry', front(i, u, -1.5), 0.03);
    await walk(end);
    const at = await position();
    assert.ok(Math.hypot(at.x - end.x, at.z - end.z) < 0.35, label);
    await look(label + '-out', front(i, u + 0.33, 2), 0.052);
    await walk(from);
    if (i === 7) {
      await walk(pt(-300, -61.352));
      await walk(pt(-308, -64.149));
      await walk(front(6, 1.732, 1.944));
      await look('terrace', front(5, 0, 0.42), 0.223);
    }
    if (i === 4) await walk(front(3, -1.887, 1.994));
    if (i === 2) {
      await walk(pt(-340.25, -78.375));
      await walk(front(1, 0.43, 1.88));
      await look('bread', front(1, 0.21, 0), -0.117);
      await walk(pt(-353.96, -77.485));
      await walk(pt(-363, -79.374));
    }
  }
  await overhead({ x: -332, z: -72 }, 65, -0.364);
});
