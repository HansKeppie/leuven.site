import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { colpaert, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(colpaert, u, d);
const door = pt(colpaert.doorU, colpaert.doorD);

await streetWalk('w318', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Onze-Lieve-Vrouwplein · Fietsen Colpaert')
    : () => window.scene?.getObjectByName('Colpaert_Door');
  await arrive(pt(-11.547, 4.693), pt(1), ready, process.env.SMALL === '1');
  await look('south', pt(1), 0.165);
  await walk(pt(-6.919, 3.655));
  await look('approach', pt(0.211), 0.244);
  await walk(pt(-4.749, 2.163));
  await look('garage', pt(-4.916), 0.11);
  await walk(pt(-1.176, 2.054));
  await look('mark', pt(-1.224), -0.09);
  await walk(pt(2.339, 2.026));
  await look('cycles', pt(2.306), -0.122);
  await walk(pt(3.794, 1.985));
  await look('mail', pt(4.693, -0.207), -0.071);
  await walk(pt(6.293, 1.475));
  await look('door', door, -0.017);
  if (!baseline) {
    await walk(pt(5.771, 0.446));
    await look('detail', door, -0.056);
    await walk(pt(6.385, 1.467));
  }
  await walk(pt(8.013, 0.793));
  await look('sign', pt(4.112, 0.488), 0.632);
  await walk(pt(8.837, -2.479));
  await look('side', pt(6.442, -2.648), -0.086);
  await walk(pt(10.285, -10.433));
  await look('lane', pt(6.658, -3.213), 0.171);
  await walk(pt(9.928, -4.315));
  await walk(pt(9.473, 2.426));
  await look('entry', door, 0.179);
  await walk(pt(11.637, 5.183));
  await look('north', pt(2.22), 0.183);
  await walk(pt(6.739, 5.102));
  await look('angle', door, 0.317);
  await walk(pt(1.75, 7.598));
  await look('front', pt(0.374), 0.193);
  await look('upper', pt(0.374), 0.543);
  await walk({ x: -1893.11, z: -3042.06 });
  await look('link', pt(0), 0.035);
  await walk(pt(-0.648, 1.955));
  if (!baseline) await walk(pt(-6.393, 1.355));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Onze-Lieve-Vrouwplein · Fietsen Colpaert', 'Colpaert_Door', 'Colpaert_Letters', 'Colpaert_Cycles'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.5, -2.54), 57, -colpaert.yaw);
});
