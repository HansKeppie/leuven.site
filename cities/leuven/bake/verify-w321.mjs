import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { celis, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(celis, u, d);
const { door } = celis;

await streetWalk('w321', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Pastoor Legrandstraat · Fietsen Celis')
    : () => window.scene?.getObjectByName('Celis_Door');
  await arrive(pt(-13.268, 9.219), pt(0), ready, process.env.SMALL === '1');
  await look('east', pt(0), 0.113);
  await walk(pt(-6.416, 8.682));
  await look('approach', pt(0), 0.187);
  await walk(pt(-2.853, 6.491));
  await look('bikes', pt(-0.327, 4.702), -0.293);
  await walk(pt(1.283, 7.409));
  await look('court', pt(0), 0.133);
  await walk(pt(1.631, 4.387));
  await look('arch', pt(4.741, 2.237), 0.108);
  await walk({ x: 191.72, z: -1861.89 });
  await look('link', pt(0), 0.073);
  await walk(pt(1.802, 2.304));
  await look('door', pt(door), -0.025);
  if (!baseline) {
    await walk(pt(door, 0.768));
    await look('hours', pt(door), -0.126);
    await walk(pt(door, 1.624));
  }
  await walk(pt(-1.175, 1.899));
  await look('sign', pt(-1.149), 0.037);
  await walk(pt(-2.363, 1.733));
  await look('window', pt(-2.363), -0.065);
  await walk(pt(-3.946, 3.725));
  await look('return', pt(2.312, 2.1), 0.132);
  await walk(pt(-3.752, 6.972));
  await walk(pt(0.137, 13.613));
  await look('front', pt(0), 0.117);
  await look('upper', pt(0), 0.343);
  await walk(pt(6.281, 9.272));
  await look('bed', pt(0), 0.076);
  await walk(pt(11.826, 11.69));
  await look('west', pt(0), 0.134);
  await page.waitForTimeout(1100);
  await look('westward', pt(0), 0.134);
  await walk(pt(7.409, 10.232));
  if (!baseline) {
    await walk(pt(8.412, 7.794));
    await look('kerb', pt(0), 0.152);
  }
  await walk(pt(3.819, 8.057));
  await look('wing', pt(0), 0.187);
  await walk(pt(1.368, 7.583));
  await walk(pt(1.685, 2.087));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Pastoor Legrandstraat · Fietsen Celis', 'Celis_Door', 'Celis_Letters', 'Celis_Cycles'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.12, 3.23), 48, -celis.yaw);
});
