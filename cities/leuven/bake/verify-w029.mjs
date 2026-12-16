import assert from 'node:assert/strict';
import { hertogenDisplays } from '../../../shared/brusselsHertogen.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('brussels-029', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1',
    small = process.env.SMALL === '1',
    traffic = process.env.TRAFFIC === '1';
  // The starting bus repeatedly stops between the camera and the corner office.
  // Omit its route only in the comparison photographs. Use TRAFFIC=1 for the street walk.
  if (!traffic) await page.route('**/game/buses.json*', (r) => r.fulfill({ json: [] }));
  const ready = baseline ? undefined : () => window.scene?.getObjectByName('BrusselsHertogen_Frame')?.visible;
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
  const pt = (x, z) => ({ x, z }),
    along = (x, d) => pt(x, Math.round((x * 0.16 - 24 + d) * 100) / 100);
  if (!traffic) await startView(pt(-489.47, -98.85), pt(-482.71, -101.5), ready, small);
  const sites = [
    ['corner', -482.71, -101.5],
    ['sandwich', -475.69, -101.4],
    ['pharmacy', -470.31, -101.12],
    ['elisa', -461.46, -98.6],
    ['butcher', -460.47, -88.47],
    ['brico', -446.62, -96.41],
    ['everest', -431.16, -94.78],
    ['fish', -418.84, -91.63],
    ['aroma', -374.21, -84.48],
  ];
  // The comparison positions include the bus lane. With traffic, stick to the pavements and entrances.
  if (!traffic)
    for (const [k, name] of sites.entries()) {
      if (k === 8) {
        if (baseline) await startView(along(-397, 6.32), pt(-374.21, -84.48), ready, small);
        else {
          await walk(pt(-410, -85.4));
          await look('crossing', pt(-419, -90.91), 0.089);
          await walk(along(-397, 6.32));
        }
      }
      const [label, x, z] = name,
        center = x + (k === 4 ? -0.5 : 1.04);
      const d = k === 4 ? 2.54 : k < 3 ? 7.585 : 6.32;
      for (const [suffix, offset] of [
        ['-approach', -5.3],
        ['', 0],
        ['-return', k === 7 ? 1.12 : 5.3],
      ]) {
        const p =
          k === 0 && offset < 0
            ? pt(-487.91, -97.19)
            : k === 7 && offset > 0
              ? pt(-416.23, -87.56)
              : along(center + offset, d);
        await walk(p);
        await look(label + suffix, pt(x, z), 0.183);
        if (!offset) await look(label + '-upper', pt(x, z), k < 3 ? 0.69 : 0.826);
      }
    }

  if (baseline) return;
  const front = (i, u, d) => frontPoint(hertogenDisplays[i], u, d);
  for (const [i, u] of [
    [7, -0.887],
    [6, 2.58],
    [5, 0],
    [4, 0.227],
    [3, 0.22],
    [2, -1.07],
    [1, -1.429],
  ]) {
    const start = front(i, u, 1.862),
      end = front(i, u, i === 7 || i === 3 ? -1.29 : i === 6 ? -0.68 : -0.79),
      label = sites[i][0];
    if (i === 7) await startView(front(7, 3.8, 1.78), end, ready, small);
    await walk(start);
    await look(label + '-entry', front(i, u, -1.5), 0.02);
    await walk(end);
    const at = await position();
    assert.ok(Math.hypot(at.x - end.x, at.z - end.z) < 0.35, label);
    await look(label + '-out', front(i, u + 0.33, 2), 0.056);
    await walk(start);
    if (i === 7) await walk(pt(-426.75, -90.59));
    if (i === 6) await walk(pt(-436.77, -92.79));
    if (i === 5 || i === 4) await walk(pt(-453.31, -92.87));
    if (i === 3) await walk(pt(-466.54, -97.39));
  }
  await walk(front(0, -2.16, 2.114));
  await look('side', front(9, 4.52, 0.68), 0.221);
  await overhead({ x: -474, z: -97 }, 55, -0.15);
});
